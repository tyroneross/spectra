// src/native/signing.ts
//
// Stable code-signing identity + TCC-grant durability for Spectra's local
// native helpers (~/.spectra/bin).
//
// THE BUG THIS FIXES: every helper was ad-hoc signed WITHOUT an explicit
// `-i <identifier>`, so codesign kept swiftc's linker-generated identifier
// (`spectra-daemon-core-<contenthash>`) and set no Team ID. macOS TCC derives
// the *designated requirement* of an ad-hoc binary from its cdhash, which
// changes on every rebuild — so a Screen-Recording / Accessibility grant made
// against one build silently stops matching the next one. The System Settings
// pane still shows an enabled toggle (pinned to the OLD build), while the newly
// built binary reports `state: denied`.
//
// THE FIX, in layers:
//   1. STABLE IDENTIFIER — always pass `-i dev.spectra.<slug>`. This alone makes
//      the identifier reproducible across rebuilds (no content-hash suffix).
//   2. STABLE TEAM IDENTITY — when a real "Developer ID Application" identity is
//      present in the keychain, sign with it. TCC then keys the grant on
//      (identifier, Team ID leaf), which is STABLE across rebuilds regardless of
//      cdhash — so the grant survives. Signing never MODIFIES the keychain, and
//      it is non-prompting when the key ACL already authorizes codesign (as on
//      this repo's host). On a machine whose ACL is not pre-authorized, signing
//      could prompt or fail — so the caller degrades gracefully to ad-hoc with
//      the same stable identifier (see markDevidUnavailable / compiler.ts).
//   3. STALENESS RECORD — record each helper's cdhash at sign time and the
//      cdhash a permission was last granted against, so the daemon can tell
//      "denied because rebuilt since grant" from a plain "denied".
//
// GUARDRAIL: `SPECTRA_CODESIGN=0` skips signing entirely; `SPECTRA_STABLE_SIGNING=0`
// forces ad-hoc (CI / headless / no-identity hosts) while KEEPING the stable
// identifier. An explicit `SPECTRA_CODESIGN_IDENTITY` always wins.
//
// SPDX-License-Identifier: Apache-2.0
// (c) 2026 Tyrone Ross, Jr <46267523+tyroneross@users.noreply.github.com>

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { homedir } from 'node:os'

// `SPECTRA_HOME` overrides the state dir. Production never sets it (→ ~/.spectra);
// tests point it at a temp dir for hermetic isolation, since os.homedir() is not
// reliably redirectable under the test runner.
const SPECTRA_HOME = process.env.SPECTRA_HOME?.trim() || join(homedir(), '.spectra')
const BIN_DIR = join(SPECTRA_HOME, 'bin')
const SIGNING_MANIFEST_PATH = join(BIN_DIR, '.signing-manifest.json')
const PERMISSION_GRANTS_PATH = join(SPECTRA_HOME, 'permission-grants.json')
const REGRANT_MARKER_PATH = join(BIN_DIR, '.regrant-needed.json')

export const ADHOC_IDENTITY = '-'

/**
 * Stable identifier slug for a helper: strip the leading `spectra-` so the
 * identifier reads `dev.spectra.daemon-core` rather than the doubled-up
 * `dev.spectra.spectra-daemon-core`. This mapping is FROZEN — the shell signer
 * (scripts/codesign-native.sh) derives the identical value in bash, and the
 * daemon's staleness detector keys grants by helper basename, so all three
 * surfaces MUST agree.
 */
export function slugFor(binaryPathOrName: string): string {
  const name = basename(binaryPathOrName)
  return name.startsWith('spectra-') ? name.slice('spectra-'.length) : name
}

/** Stable code-signing identifier for a helper: `dev.spectra.<slug>`. */
export function identifierFor(binaryPathOrName: string): string {
  return `dev.spectra.${slugFor(binaryPathOrName)}`
}

export type SigningMode = 'skip' | 'adhoc' | 'explicit' | 'devid'

export interface ResolvedSigningIdentity {
  /** The `--sign` argument, or null when signing is skipped entirely. */
  identity: string | null
  mode: SigningMode
}

let cachedDeveloperId: string | null | undefined
// Set once Developer ID signing has failed in this process (denied prompt,
// unauthorized ACL, restricted keychain). Keeps identity resolution — and thus
// hasExpectedSignature — consistent with the ad-hoc binary we fell back to
// signing, so a devid-incapable host does not ping-pong recompile→re-sign.
let devidUnavailable = false

/** Record that Developer ID signing is not usable in this process → resolve ad-hoc. */
export function markDevidUnavailable(): void {
  devidUnavailable = true
}

/**
 * First "Developer ID Application: …" identity in the login keychain, or null.
 * READ-ONLY: `security find-identity` enumerates identities; it never unlocks,
 * modifies, or prompts. Cached for the process.
 */
export function detectDeveloperIdIdentity(): string | null {
  if (cachedDeveloperId !== undefined) return cachedDeveloperId
  if (process.platform !== 'darwin') {
    cachedDeveloperId = null
    return null
  }
  try {
    const result = spawnSync('security', ['find-identity', '-v', '-p', 'codesigning'], {
      encoding: 'utf8',
      timeout: 5_000,
    })
    const out = `${result.stdout ?? ''}`
    // Line shape: `  1) <40-hex> "Developer ID Application: Name (TEAMID)"`
    const match = out.match(/"(Developer ID Application:[^"]+)"/)
    cachedDeveloperId = match ? match[1] : null
  } catch {
    cachedDeveloperId = null
  }
  return cachedDeveloperId
}

/** Test seam — reset the cached Developer ID lookup + fallback latch. */
export function resetSigningIdentityCache(): void {
  cachedDeveloperId = undefined
  devidUnavailable = false
}

/**
 * Resolve which identity to sign with, honoring the guardrail env vars:
 *   - SPECTRA_CODESIGN=0                → skip (no signature touched)
 *   - SPECTRA_CODESIGN_IDENTITY=<id>    → explicit (release/notarize; 'skip' → skip)
 *   - Default                           → ad-hoc, no Keychain probe
 *   - SPECTRA_STABLE_SIGNING=1          → explicitly opt into identity discovery
 *   - else, if a Developer ID identity  → devid  (grant-durable default)
 *   - else                              → ad-hoc (stable identifier, cdhash-pinned grant)
 */
export function resolveSigningIdentity(): ResolvedSigningIdentity {
  if (process.env.SPECTRA_CODESIGN === '0') return { identity: null, mode: 'skip' }

  const explicit = process.env.SPECTRA_CODESIGN_IDENTITY?.trim()
  if (explicit) {
    if (explicit === 'skip') return { identity: null, mode: 'skip' }
    if (explicit === ADHOC_IDENTITY) return { identity: ADHOC_IDENTITY, mode: 'adhoc' }
    return { identity: explicit, mode: 'explicit' }
  }

  if (process.env.SPECTRA_STABLE_SIGNING === '1' && !devidUnavailable) {
    const devId = detectDeveloperIdIdentity()
    if (devId) return { identity: devId, mode: 'devid' }
  }

  return { identity: ADHOC_IDENTITY, mode: 'adhoc' }
}

export interface SignatureInfo {
  identifier: string | null
  cdhash: string | null
  teamId: string | null
  adhoc: boolean
}

/** Parse `codesign -dvvv` for the fields that identify a signature. */
export function readSignatureInfo(binaryPath: string): SignatureInfo {
  const empty: SignatureInfo = { identifier: null, cdhash: null, teamId: null, adhoc: false }
  if (!existsSync(binaryPath)) return empty
  try {
    const result = spawnSync('codesign', ['-dvvv', binaryPath], { encoding: 'utf8', timeout: 5_000 })
    const out = `${result.stdout ?? ''}\n${result.stderr ?? ''}`
    const identifier = out.match(/^Identifier=(.+)$/m)?.[1]?.trim() ?? null
    const cdhash = out.match(/^CDHash=([0-9a-f]+)/m)?.[1]?.trim() ?? null
    const teamRaw = out.match(/^TeamIdentifier=(.+)$/m)?.[1]?.trim() ?? null
    const teamId = teamRaw && teamRaw !== 'not set' ? teamRaw : null
    const adhoc = /^Signature=adhoc/m.test(out)
    return { identifier, cdhash, teamId, adhoc }
  } catch {
    return empty
  }
}

/** Just the cdhash of a signed binary, or null. */
export function readCdhash(binaryPath: string): string | null {
  return readSignatureInfo(binaryPath).cdhash
}

// ─── Signing manifest: what each helper was signed as, at install time ───────

export interface SigningManifestEntry {
  identifier: string | null
  cdhash: string | null
  teamId: string | null
  adhoc: boolean
  signedAt: string
}

type SigningManifest = Record<string, SigningManifestEntry>

function readJsonFile<T>(path: string, fallback: T): T {
  try {
    if (!existsSync(path)) return fallback
    return JSON.parse(readFileSync(path, 'utf8')) as T
  } catch {
    return fallback
  }
}

function writeJsonFile(path: string, value: unknown): void {
  mkdirSync(join(path, '..'), { recursive: true })
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
}

export function readSigningManifest(): SigningManifest {
  return readJsonFile<SigningManifest>(SIGNING_MANIFEST_PATH, {})
}

export function readSigningManifestEntry(binaryPathOrName: string): SigningManifestEntry | undefined {
  return readSigningManifest()[basename(binaryPathOrName)]
}

/**
 * Record a helper's signature into the manifest, keyed by basename. Called
 * right after a successful sign. Reads the on-disk signature so the manifest
 * reflects reality (not what we intended to sign). Best-effort; never throws
 * into a build.
 */
export function recordSigningManifest(binaryPath: string): SigningManifestEntry {
  const info = readSignatureInfo(binaryPath)
  const entry: SigningManifestEntry = {
    identifier: info.identifier,
    cdhash: info.cdhash,
    teamId: info.teamId,
    adhoc: info.adhoc,
    signedAt: new Date().toISOString(),
  }
  try {
    const manifest = readSigningManifest()
    manifest[basename(binaryPath)] = entry
    writeJsonFile(SIGNING_MANIFEST_PATH, manifest)
  } catch {
    // Non-fatal — the manifest is a diagnostic aid, not a build gate.
  }
  return entry
}

// ─── Permission-grant tracking: cdhash a permission was last granted against ─

export interface GrantRecord {
  helper: string
  grantedCdhash: string
  grantedAt: string
}

type PermissionGrants = Record<string, GrantRecord>

export function readPermissionGrants(): PermissionGrants {
  return readJsonFile<PermissionGrants>(PERMISSION_GRANTS_PATH, {})
}

/**
 * Remember that `permission` is currently granted, pinned to `helperBinary`'s
 * cdhash. Called from getPermissions whenever a probe returns `granted`, so the
 * "last known granted" cdhash tracks the live binary. No-op if the cdhash can't
 * be read.
 */
export function recordGrant(permission: string, helperBinary: string): void {
  const cdhash = readCdhash(helperBinary)
  if (!cdhash) return
  try {
    const grants = readPermissionGrants()
    grants[permission] = {
      helper: basename(helperBinary),
      grantedCdhash: cdhash,
      grantedAt: new Date().toISOString(),
    }
    writeJsonFile(PERMISSION_GRANTS_PATH, grants)
  } catch {
    // Non-fatal.
  }
}

export type StalenessVerdict =
  | { stale: false }
  | { stale: true; grantedCdhash: string; currentCdhash: string | null }

/**
 * Decide whether a currently-DENIED permission is denied *because the helper
 * was rebuilt since the grant*. True iff we recorded a granted cdhash for this
 * permission and the helper's current cdhash differs (or the binary is gone).
 */
export function assessGrantStaleness(permission: string, helperBinary: string): StalenessVerdict {
  const grant = readPermissionGrants()[permission]
  if (!grant) return { stale: false }
  const currentCdhash = readCdhash(helperBinary)
  if (currentCdhash && currentCdhash === grant.grantedCdhash) return { stale: false }
  return { stale: true, grantedCdhash: grant.grantedCdhash, currentCdhash }
}

// ─── Install-flow guard: warn when a helper's signing identity changed ───────

// Written by scripts/codesign-native.sh's install guard (flat, hand-built JSON).
export interface RegrantMarker {
  reason: string
  helper: string
  previousIdentifier: string | null
  newIdentifier: string | null
  createdAt: string
}

export function readRegrantMarker(): RegrantMarker | null {
  return readJsonFile<RegrantMarker | null>(REGRANT_MARKER_PATH, null)
}

export function clearRegrantMarker(): void {
  try {
    if (existsSync(REGRANT_MARKER_PATH)) rmSync(REGRANT_MARKER_PATH, { force: true })
  } catch {
    // Non-fatal.
  }
}

export {
  SIGNING_MANIFEST_PATH,
  PERMISSION_GRANTS_PATH,
  REGRANT_MARKER_PATH,
  BIN_DIR as SIGNING_BIN_DIR,
}
