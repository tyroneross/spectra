// src/native/compiler.ts
import { execFileSync, execSync, spawnSync } from 'node:child_process';
import { accessSync, closeSync, constants as fsConstants, existsSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { identifierFor, markDevidUnavailable, recordSigningManifest, resolveSigningIdentity, SIGNING_BIN_DIR, } from './signing.js';
// Shared with signing.ts so the compiler, the signer, and the staleness
// detector all resolve the same ~/.spectra/bin (and honor SPECTRA_HOME in tests).
const BIN_DIR = SIGNING_BIN_DIR;
const BINARY_PATH = join(BIN_DIR, 'spectra-native');
const HASH_PATH = join(BIN_DIR, '.source-hash');
const COMPOSITE_BINARY_PATH = join(BIN_DIR, 'spectra-composite-capture');
const COMPOSITE_HASH_PATH = join(BIN_DIR, '.composite-source-hash');
const SCREEN_RECORDING_PREFLIGHT_PATH = join(BIN_DIR, 'spectra-screen-recording-preflight');
const SCREEN_RECORDING_PREFLIGHT_HASH_PATH = join(BIN_DIR, '.screen-recording-preflight-source-hash');
const CURSOR_SAMPLER_BINARY_PATH = join(BIN_DIR, 'spectra-cursor-sampler');
const CURSOR_SAMPLER_HASH_PATH = join(BIN_DIR, '.cursor-sampler-source-hash');
const TEXT_RENDER_BINARY_PATH = join(BIN_DIR, 'spectra-text-render');
const TEXT_RENDER_HASH_PATH = join(BIN_DIR, '.text-render-source-hash');
const DAEMON_LAUNCHER_PATH = join(BIN_DIR, 'spectra-daemon-launcher');
const TEST_APP_PATH = join(BIN_DIR, 'spectra-test-app');
// SIGNING: identity resolution + stable identifier live in ./signing.ts.
// Default is grant-durable stable signing (Developer ID identity + a stable
// `-i dev.spectra.<slug>` identifier) when a Developer ID identity is present,
// so TCC grants survive rebuilds; otherwise ad-hoc with the SAME stable
// identifier. SPECTRA_STABLE_SIGNING=0 forces ad-hoc; SPECTRA_CODESIGN=0 skips
// signing; SPECTRA_CODESIGN_IDENTITY=<id> pins an explicit identity.
const COMPILE_LOCK_STALE_MS = 60_000;
const COMPILE_LOCK_WAIT_MS = 30_000;
const SWIFT_MACOS_TARGET = `${process.arch === 'x64' ? 'x86_64' : process.arch}-apple-macos14.0`;
// Find project root by looking for native/swift/ directory
function findSwiftSource() {
    // Walk up from this file's location to find the project root
    let dir = resolve(import.meta.dirname, '..', '..');
    const swiftDir = join(dir, 'native', 'swift');
    if (!existsSync(swiftDir)) {
        throw new Error(`Swift source not found at ${swiftDir}`);
    }
    return swiftDir;
}
function findCompositeSwiftSource() {
    const swiftDir = join(findSwiftSource(), 'composite-capture');
    if (!existsSync(swiftDir)) {
        throw new Error(`Composite Swift source not found at ${swiftDir}`);
    }
    return swiftDir;
}
function getCompositeSwiftFiles() {
    return [
        ...getSwiftFiles(findCompositeSwiftSource()),
        join(findSwiftSource(), 'RecordingNotice.swift'),
    ].sort();
}
function findScreenRecordingPreflightSource() {
    const swiftDir = join(findSwiftSource(), 'screen-recording-preflight');
    if (!existsSync(swiftDir)) {
        throw new Error(`Screen Recording preflight Swift source not found at ${swiftDir}`);
    }
    return swiftDir;
}
function findDaemonLauncherSource() {
    const swiftDir = join(findSwiftSource(), 'daemon-launcher');
    if (!existsSync(swiftDir)) {
        throw new Error(`Daemon launcher Swift source not found at ${swiftDir}`);
    }
    return swiftDir;
}
function findCursorSamplerSource() {
    const swiftDir = join(findSwiftSource(), 'cursor-sampler');
    if (!existsSync(swiftDir)) {
        throw new Error(`Cursor sampler Swift source not found at ${swiftDir}`);
    }
    return swiftDir;
}
function findTextRenderSource() {
    const swiftDir = join(findSwiftSource(), 'text-render');
    if (!existsSync(swiftDir)) {
        throw new Error(`Text render Swift source not found at ${swiftDir}`);
    }
    return swiftDir;
}
function getSwiftFiles(swiftDir) {
    return readdirSync(swiftDir)
        .filter(f => f.endsWith('.swift'))
        .map(f => join(swiftDir, f))
        .sort();
}
function computeSourceHash(files) {
    const hash = createHash('sha256');
    for (const file of files) {
        hash.update(readFileSync(file));
    }
    return hash.digest('hex');
}
function hasExpectedSignature(binaryPath) {
    const { identity, mode } = resolveSigningIdentity();
    if (mode === 'skip')
        return true;
    if (!existsSync(binaryPath))
        return false;
    try {
        const result = spawnSync('codesign', ['-dvv', binaryPath], {
            encoding: 'utf8',
        });
        if (result.status !== 0)
            return false;
        const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
        // A binary carrying the OLD swiftc-linker identifier (or a stale identity)
        // is "stale" so the next build re-signs it with the stable identity — this
        // is what pulls existing installs onto the grant-durable identifier.
        const expectedIdentifier = identifierFor(binaryPath);
        if (!output.includes(`Identifier=${expectedIdentifier}`))
            return false;
        if (mode === 'adhoc') {
            // Accept ad-hoc OR a grant-durable (Team ID) signature: when identity
            // detection degraded to ad-hoc in THIS process (e.g. keychain lookup
            // timeout), an already Developer-ID-signed binary must NOT be declared
            // stale and downgraded — that would reintroduce the cdhash-pinned grant
            // breakage this module exists to fix.
            return output.includes('Signature=adhoc')
                || /TeamIdentifier=(?!not set)/.test(output);
        }
        // devid / explicit: a real signing authority + a Team ID.
        return output.includes(`Authority=${identity}`)
            && /TeamIdentifier=(?!not set)/.test(output);
    }
    catch {
        return false;
    }
}
function runCodesign(binaryPath, identity) {
    execFileSync('codesign', [
        '--force',
        '--timestamp=none',
        '--options', 'runtime',
        // STABLE IDENTIFIER — without this, codesign keeps swiftc's linker
        // identifier (`spectra-<name>-<contenthash>`) and TCC grants break on
        // every rebuild. See src/native/signing.ts for the full rationale.
        '-i', identifierFor(binaryPath),
        '--sign', identity,
        ...(basename(binaryPath) === 'spectra-native'
            ? ['--entitlements', join(findSwiftSource(), 'SpectraNative.entitlements')]
            : []),
        binaryPath,
    ], { stdio: 'pipe' });
}
function signNativeBinary(binaryPath) {
    const { identity, mode } = resolveSigningIdentity();
    if (mode === 'skip' || !identity)
        return;
    try {
        runCodesign(binaryPath, identity);
    }
    catch (err) {
        if (mode === 'devid') {
            // Graceful degradation (never auto-touch/hard-fail on the keychain): a
            // host whose key ACL isn't pre-authorized — or a denied prompt — must not
            // break the build. Fall back to ad-hoc with the SAME stable identifier
            // (identical to pre-Developer-ID behavior) and latch it so the rest of
            // this process resolves ad-hoc too (no recompile ping-pong).
            process.stderr.write(`spectra: Developer ID signing unavailable for ${basename(binaryPath)}; `
                + `signed ad-hoc with stable identifier instead. TCC grants will be `
                + `cdhash-pinned (do not survive rebuilds) until a signing identity is wired.\n`);
            markDevidUnavailable();
            try {
                runCodesign(binaryPath, '-');
            }
            catch (fallbackErr) {
                const msg = fallbackErr instanceof Error ? fallbackErr.stderr?.toString() ?? fallbackErr.message : String(fallbackErr);
                throw new Error(`codesign failed for ${binaryPath}:\n${msg}`);
            }
        }
        else {
            const msg = err instanceof Error ? err.stderr?.toString() ?? err.message : String(err);
            throw new Error(`codesign failed for ${binaryPath}:\n${msg}`);
        }
    }
    // Record what we actually signed (identifier + cdhash + Team ID) so the
    // daemon's staleness detector can compare a grant's cdhash to the live one.
    recordSigningManifest(binaryPath);
}
// ─── Bundle-first helper resolution (native-Swift migration M1, additive) ──
//
// Once a signed Spectra.app bundle exists with the M1 postBuildScripts embed
// phase (macos/project.yml + macos/Makefile's `embed-helpers`), it carries
// its own copies of these helpers under Contents/Helpers/, ideally signed
// with the SAME identity as the running app -- which is what lets a helper
// inherit the app's Screen-Recording/Accessibility TCC grant on macOS 26.1
// instead of needing its own bare-exec grant. When a bundle is found on
// disk, PREFER its embedded copy. When it is not (the plugin/dev/CI path --
// the default everywhere today, including this environment), resolution is
// unchanged: compile-if-stale into ~/.spectra/bin and return that path. This
// is purely additive -- no existing call site's behavior changes unless a
// bundle actually exists on disk.
const BUNDLE_HELPERS_DIR_ENV = 'SPECTRA_APP_BUNDLE_HELPERS_DIR';
const BUNDLE_PATH_ENV = 'SPECTRA_APP_BUNDLE_PATH';
const DEFAULT_BUNDLE_CANDIDATES = [
    '/Applications/Spectra.app',
    join(homedir(), 'Applications', 'Spectra.app'),
];
function isExecutableFile(path) {
    if (!existsSync(path))
        return false;
    try {
        accessSync(path, fsConstants.X_OK);
        return statSync(path).isFile();
    }
    catch {
        return false;
    }
}
/**
 * Locate `Contents/Helpers/` of an installed Spectra.app bundle, if any.
 * Override with `SPECTRA_APP_BUNDLE_HELPERS_DIR` (points straight at the
 * Helpers dir) or `SPECTRA_APP_BUNDLE_PATH` (points at the .app) -- useful
 * for tests/dev without a real install. Falls back to the standard
 * `/Applications` locations. Returns null when nothing is found, which is
 * the case in every environment today (nothing has shipped the bundle yet).
 */
export function resolveBundleHelpersDir() {
    const explicitDir = process.env[BUNDLE_HELPERS_DIR_ENV]?.trim();
    if (explicitDir && existsSync(explicitDir))
        return explicitDir;
    const explicitBundle = process.env[BUNDLE_PATH_ENV]?.trim();
    const candidates = explicitBundle
        ? [explicitBundle, ...DEFAULT_BUNDLE_CANDIDATES]
        : DEFAULT_BUNDLE_CANDIDATES;
    for (const bundlePath of candidates) {
        const helpersDir = join(bundlePath, 'Contents', 'Helpers');
        if (existsSync(helpersDir))
            return helpersDir;
    }
    return null;
}
/** Bundle-embedded copy of `helperName`, only if a bundle carries it. */
function resolveEmbeddedHelper(helperName) {
    const helpersDir = resolveBundleHelpersDir();
    if (!helpersDir)
        return null;
    const candidate = join(helpersDir, helperName);
    return isExecutableFile(candidate) ? candidate : null;
}
export function isStale() {
    if (!existsSync(BINARY_PATH))
        return true;
    if (!existsSync(HASH_PATH))
        return true;
    if (!hasExpectedSignature(BINARY_PATH))
        return true;
    const swiftDir = findSwiftSource();
    const files = getSwiftFiles(swiftDir);
    const currentHash = computeSourceHash([...files, join(swiftDir, 'SpectraNative-Info.plist'), join(swiftDir, 'SpectraNative.entitlements')]);
    const storedHash = readFileSync(HASH_PATH, 'utf-8').trim();
    return currentHash !== storedHash;
}
export function isCompositeStale() {
    if (!existsSync(COMPOSITE_BINARY_PATH))
        return true;
    if (!existsSync(COMPOSITE_HASH_PATH))
        return true;
    if (!existsSync(SCREEN_RECORDING_PREFLIGHT_PATH))
        return true;
    if (!existsSync(SCREEN_RECORDING_PREFLIGHT_HASH_PATH))
        return true;
    if (!hasExpectedSignature(COMPOSITE_BINARY_PATH))
        return true;
    if (!hasExpectedSignature(SCREEN_RECORDING_PREFLIGHT_PATH))
        return true;
    const files = getCompositeSwiftFiles();
    const currentHash = computeSourceHash(files);
    const storedHash = readFileSync(COMPOSITE_HASH_PATH, 'utf-8').trim();
    if (currentHash !== storedHash)
        return true;
    const preflightDir = findScreenRecordingPreflightSource();
    const preflightFiles = getSwiftFiles(preflightDir);
    const preflightHash = computeSourceHash(preflightFiles);
    const storedPreflightHash = readFileSync(SCREEN_RECORDING_PREFLIGHT_HASH_PATH, 'utf-8').trim();
    return preflightHash !== storedPreflightHash;
}
export function isScreenRecordingPreflightStale() {
    if (!existsSync(SCREEN_RECORDING_PREFLIGHT_PATH))
        return true;
    if (!existsSync(SCREEN_RECORDING_PREFLIGHT_HASH_PATH))
        return true;
    if (!hasExpectedSignature(SCREEN_RECORDING_PREFLIGHT_PATH))
        return true;
    const swiftDir = findScreenRecordingPreflightSource();
    const files = getSwiftFiles(swiftDir);
    const currentHash = computeSourceHash(files);
    const storedHash = readFileSync(SCREEN_RECORDING_PREFLIGHT_HASH_PATH, 'utf-8').trim();
    return currentHash !== storedHash;
}
export function isCursorSamplerStale() {
    if (!existsSync(CURSOR_SAMPLER_BINARY_PATH))
        return true;
    if (!existsSync(CURSOR_SAMPLER_HASH_PATH))
        return true;
    if (!hasExpectedSignature(CURSOR_SAMPLER_BINARY_PATH))
        return true;
    const swiftDir = findCursorSamplerSource();
    const files = getSwiftFiles(swiftDir);
    const currentHash = computeSourceHash(files);
    const storedHash = readFileSync(CURSOR_SAMPLER_HASH_PATH, 'utf-8').trim();
    return currentHash !== storedHash;
}
export function isTextRenderStale() {
    if (!existsSync(TEXT_RENDER_BINARY_PATH))
        return true;
    if (!existsSync(TEXT_RENDER_HASH_PATH))
        return true;
    if (!hasExpectedSignature(TEXT_RENDER_BINARY_PATH))
        return true;
    const swiftDir = findTextRenderSource();
    const files = getSwiftFiles(swiftDir);
    const currentHash = computeSourceHash(files);
    const storedHash = readFileSync(TEXT_RENDER_HASH_PATH, 'utf-8').trim();
    return currentHash !== storedHash;
}
export function compile() {
    const swiftDir = findSwiftSource();
    const files = getSwiftFiles(swiftDir);
    // Ensure bin directory exists
    mkdirSync(BIN_DIR, { recursive: true });
    // Check for swiftc
    try {
        execSync('which swiftc', { stdio: 'pipe' });
    }
    catch {
        throw new Error('swiftc not found. Install Xcode Command Line Tools:\n'
            + '  xcode-select --install');
    }
    const frameworks = [
        '-framework', 'Foundation',
        '-framework', 'ApplicationServices',
        '-framework', 'AppKit',
        '-framework', 'CoreGraphics',
        '-framework', 'Vision',
        '-framework', 'ScreenCaptureKit',
        '-framework', 'AVFoundation',
        '-framework', 'CoreMedia',
        '-framework', 'CoreVideo',
    ];
    const args = ['-target', SWIFT_MACOS_TARGET, ...files, ...frameworks,
        '-Xlinker', '-sectcreate', '-Xlinker', '__TEXT', '-Xlinker', '__info_plist',
        '-Xlinker', join(swiftDir, 'SpectraNative-Info.plist'), '-o', BINARY_PATH];
    try {
        execFileSync('swiftc', args, {
            stdio: 'pipe',
            env: { ...process.env, MACOSX_DEPLOYMENT_TARGET: '14.0' },
        });
    }
    catch (err) {
        const msg = err instanceof Error ? err.stderr?.toString() ?? err.message : String(err);
        throw new Error(`Swift compilation failed:\n${msg}`);
    }
    signNativeBinary(BINARY_PATH);
    // Write source hash
    const hash = computeSourceHash([...files, join(swiftDir, 'SpectraNative-Info.plist'), join(swiftDir, 'SpectraNative.entitlements')]);
    writeFileSync(HASH_PATH, hash);
}
export function compileComposite() {
    const files = getCompositeSwiftFiles();
    mkdirSync(BIN_DIR, { recursive: true });
    try {
        execSync('which swiftc', { stdio: 'pipe' });
    }
    catch {
        throw new Error('swiftc not found. Install Xcode Command Line Tools:\n'
            + '  xcode-select --install');
    }
    const frameworks = [
        '-framework', 'Foundation',
        '-framework', 'ScreenCaptureKit',
        '-framework', 'AVFoundation',
        '-framework', 'CoreMedia',
        '-framework', 'CoreVideo',
        '-framework', 'CoreGraphics',
        '-framework', 'AppKit',
    ];
    const cmd = [
        'swiftc', '-target', SWIFT_MACOS_TARGET, '-parse-as-library',
        ...files, ...frameworks, '-o', COMPOSITE_BINARY_PATH,
    ].join(' ');
    try {
        execSync(cmd, {
            stdio: 'pipe',
            env: { ...process.env, MACOSX_DEPLOYMENT_TARGET: '14.0' },
        });
    }
    catch (err) {
        const msg = err instanceof Error ? err.stderr?.toString() ?? err.message : String(err);
        throw new Error(`Composite Swift compilation failed:\n${msg}`);
    }
    signNativeBinary(COMPOSITE_BINARY_PATH);
    const hash = computeSourceHash(files);
    writeFileSync(COMPOSITE_HASH_PATH, hash);
    compileScreenRecordingPreflight();
}
export function compileScreenRecordingPreflight() {
    const swiftDir = findScreenRecordingPreflightSource();
    const files = getSwiftFiles(swiftDir);
    mkdirSync(BIN_DIR, { recursive: true });
    try {
        execSync('which swiftc', { stdio: 'pipe' });
    }
    catch {
        throw new Error('swiftc not found. Install Xcode Command Line Tools:\n'
            + '  xcode-select --install');
    }
    const cmd = [
        'swiftc', ...files,
        '-framework', 'Foundation',
        '-framework', 'CoreGraphics',
        '-o', SCREEN_RECORDING_PREFLIGHT_PATH,
    ].join(' ');
    try {
        execSync(cmd, { stdio: 'pipe' });
    }
    catch (err) {
        const msg = err instanceof Error ? err.stderr?.toString() ?? err.message : String(err);
        throw new Error(`Screen Recording preflight Swift compilation failed:\n${msg}`);
    }
    signNativeBinary(SCREEN_RECORDING_PREFLIGHT_PATH);
    const hash = computeSourceHash(files);
    writeFileSync(SCREEN_RECORDING_PREFLIGHT_HASH_PATH, hash);
}
export function compileDaemonLauncher() {
    const swiftDir = findDaemonLauncherSource();
    const files = getSwiftFiles(swiftDir);
    mkdirSync(BIN_DIR, { recursive: true });
    const cmd = [
        'swiftc', ...files,
        '-framework', 'Foundation',
        '-o', DAEMON_LAUNCHER_PATH,
    ].join(' ');
    try {
        execSync(cmd, { stdio: 'pipe' });
    }
    catch (err) {
        const msg = err instanceof Error ? err.stderr?.toString() ?? err.message : String(err);
        throw new Error(`Daemon launcher Swift compilation failed:\n${msg}`);
    }
    signNativeBinary(DAEMON_LAUNCHER_PATH);
    return DAEMON_LAUNCHER_PATH;
}
export function compileCursorSampler() {
    const swiftDir = findCursorSamplerSource();
    const files = getSwiftFiles(swiftDir);
    mkdirSync(BIN_DIR, { recursive: true });
    const cmd = [
        'swiftc', ...files,
        '-framework', 'Foundation',
        '-framework', 'ApplicationServices',
        '-framework', 'AppKit',
        '-framework', 'CoreGraphics',
        '-o', CURSOR_SAMPLER_BINARY_PATH,
    ].join(' ');
    try {
        execSync(cmd, { stdio: 'pipe' });
    }
    catch (err) {
        const msg = err instanceof Error ? err.stderr?.toString() ?? err.message : String(err);
        throw new Error(`Cursor sampler Swift compilation failed:\n${msg}`);
    }
    signNativeBinary(CURSOR_SAMPLER_BINARY_PATH);
    const hash = computeSourceHash(files);
    writeFileSync(CURSOR_SAMPLER_HASH_PATH, hash);
    return CURSOR_SAMPLER_BINARY_PATH;
}
export function compileTextRender() {
    const swiftDir = findTextRenderSource();
    const files = getSwiftFiles(swiftDir);
    mkdirSync(BIN_DIR, { recursive: true });
    try {
        execSync('which swiftc', { stdio: 'pipe' });
    }
    catch {
        throw new Error('swiftc not found. Install Xcode Command Line Tools:\n'
            + '  xcode-select --install');
    }
    const cmd = [
        'swiftc', ...files,
        '-framework', 'Foundation',
        '-framework', 'CoreGraphics',
        '-framework', 'CoreText',
        '-framework', 'CoreImage',
        '-framework', 'ImageIO',
        '-framework', 'UniformTypeIdentifiers',
        '-o', TEXT_RENDER_BINARY_PATH,
    ].join(' ');
    try {
        execSync(cmd, { stdio: 'pipe' });
    }
    catch (err) {
        const msg = err instanceof Error ? err.stderr?.toString() ?? err.message : String(err);
        throw new Error(`Text render Swift compilation failed:\n${msg}`);
    }
    signNativeBinary(TEXT_RENDER_BINARY_PATH);
    const hash = computeSourceHash(files);
    writeFileSync(TEXT_RENDER_HASH_PATH, hash);
}
export function ensureBinary() {
    const embedded = resolveEmbeddedHelper('spectra-native');
    if (embedded)
        return embedded;
    if (isStale()) {
        withCompileLock('native', () => {
            if (isStale())
                compile();
        });
    }
    return BINARY_PATH;
}
export function ensureCompositeBinary() {
    const embedded = resolveEmbeddedHelper('spectra-composite-capture');
    if (embedded)
        return embedded;
    if (isCompositeStale()) {
        withCompileLock('composite', () => {
            if (isCompositeStale())
                compileComposite();
        });
    }
    return COMPOSITE_BINARY_PATH;
}
export function ensureScreenRecordingPreflightBinary() {
    const embedded = resolveEmbeddedHelper('spectra-screen-recording-preflight');
    if (embedded)
        return embedded;
    if (isScreenRecordingPreflightStale()) {
        withCompileLock('screen-recording-preflight', () => {
            if (isScreenRecordingPreflightStale())
                compileScreenRecordingPreflight();
        });
    }
    return SCREEN_RECORDING_PREFLIGHT_PATH;
}
export function ensureCursorSamplerBinary() {
    const embedded = resolveEmbeddedHelper('spectra-cursor-sampler');
    if (embedded)
        return embedded;
    if (isCursorSamplerStale()) {
        withCompileLock('cursor-sampler', () => {
            if (isCursorSamplerStale())
                compileCursorSampler();
        });
    }
    return CURSOR_SAMPLER_BINARY_PATH;
}
/**
 * `skipEmbedded` bypasses the app-bundle-embedded helper and forces the
 * source-compiled binary. An installed bundle's helper can lag this source
 * tree (e.g. a render kind added here before the bundle is rebuilt);
 * text-render.ts retries with this flag when the embedded helper rejects a
 * request with "unknown render kind".
 */
export function ensureTextRenderBinary(opts = {}) {
    if (!opts.skipEmbedded) {
        const embedded = resolveEmbeddedHelper('spectra-text-render');
        if (embedded)
            return embedded;
    }
    if (isTextRenderStale()) {
        withCompileLock('text-render', () => {
            if (isTextRenderStale())
                compileTextRender();
        });
    }
    return TEXT_RENDER_BINARY_PATH;
}
function withCompileLock(name, fn) {
    mkdirSync(BIN_DIR, { recursive: true });
    const lockPath = join(BIN_DIR, `.${name}.compile.lock`);
    const deadline = Date.now() + COMPILE_LOCK_WAIT_MS;
    while (true) {
        let fd;
        try {
            fd = openSync(lockPath, 'wx');
            try {
                fn();
            }
            finally {
                if (fd !== undefined)
                    closeSync(fd);
                rmSync(lockPath, { force: true });
            }
            return;
        }
        catch (error) {
            if (fd !== undefined) {
                try {
                    closeSync(fd);
                }
                catch { }
            }
            if (!isExistingLockError(error))
                throw error;
            removeStaleCompileLock(lockPath);
            if (Date.now() >= deadline) {
                throw new Error(`Timed out waiting for ${name} compile lock: ${lockPath}`);
            }
            sleepSync(100);
        }
    }
}
function isExistingLockError(error) {
    return typeof error === 'object'
        && error !== null
        && 'code' in error
        && error.code === 'EEXIST';
}
function removeStaleCompileLock(lockPath) {
    try {
        const ageMs = Date.now() - statSync(lockPath).mtimeMs;
        if (ageMs > COMPILE_LOCK_STALE_MS)
            rmSync(lockPath, { force: true });
    }
    catch {
        // Missing lock means the other compiler finished between open attempts.
    }
}
function sleepSync(ms) {
    const buffer = new SharedArrayBuffer(4);
    Atomics.wait(new Int32Array(buffer), 0, 0, ms);
}
export function compileTestApp() {
    const swiftDir = findSwiftSource();
    const testAppDir = join(swiftDir, 'TestApp');
    if (!existsSync(testAppDir)) {
        throw new Error(`Test app source not found at ${testAppDir}`);
    }
    mkdirSync(BIN_DIR, { recursive: true });
    const files = readdirSync(testAppDir)
        .filter(f => f.endsWith('.swift'))
        .map(f => join(testAppDir, f));
    const cmd = [
        'swiftc', ...files,
        '-framework', 'SwiftUI',
        '-framework', 'AppKit',
        '-o', TEST_APP_PATH,
    ].join(' ');
    execSync(cmd, { stdio: 'pipe' });
    return TEST_APP_PATH;
}
export { BINARY_PATH, BIN_DIR, COMPOSITE_BINARY_PATH, CURSOR_SAMPLER_BINARY_PATH, DAEMON_LAUNCHER_PATH, SCREEN_RECORDING_PREFLIGHT_PATH, TEST_APP_PATH, TEXT_RENDER_BINARY_PATH, };
/**
 * Ported from the marketing-content-loop branch, which reworked helper
 * resolution around bundle-owned helpers so macOS attributes TCC permission
 * grants to Spectra.app rather than to a bare compiled binary.
 *
 * Only this selector came across. That branch's wider rewrite replaced
 * `resolveEmbeddedHelper` + the `skipEmbedded` fallback, which main since built
 * its signing-manifest work on top of (7 call sites), so main's resolution
 * design stands and the enforcement half is tracked separately.
 */
export const HELPER_MODE_ENV = 'SPECTRA_HELPER_MODE';
export function resolveHelperMode() {
    const raw = process.env[HELPER_MODE_ENV]?.trim();
    if (!raw)
        return undefined;
    if (raw === 'bundle' || raw === 'development')
        return raw;
    throw new Error(`${HELPER_MODE_ENV} must be "bundle" or "development"; received ${JSON.stringify(raw)}`);
}
//# sourceMappingURL=compiler.js.map