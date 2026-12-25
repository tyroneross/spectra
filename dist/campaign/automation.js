import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile, stat, rm } from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { z } from 'zod';
import { loadIndex, getEntry, mediaPathForEntry, newCaptureId, addEntry } from '../library/storage.js';
import { narrativeSchema } from '../storyline/workbench.js';
import { storySchema } from '../pipeline/story-schema.js';
import { decodePng } from '../media/png.js';
import { sceneFiles } from './dependencies.js';
import { recipeSchema, replay } from './recipes.js';
const exec = promisify(execFile);
const digest = (data) => createHash('sha256').update(data).digest('hex');
const validId = z.string().regex(/^cap_[a-zA-Z0-9_-]+$/);
const common = z.object({ cwd: z.string().optional() }).passthrough();
const pathFor = (cwd, id) => join(cwd, '.spectra', 'campaign', 'recipes', `${validId.parse(id)}.json`);
const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));
async function fileDigest(file) {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(file))
        hash.update(chunk);
    return hash.digest('hex');
}
const exists = async (file) => {
    try {
        return (await stat(file)).isFile();
    }
    catch {
        return false;
    }
};
async function readRecipe(cwd, id) {
    return readJson(pathFor(cwd, id));
}
async function git(cwd, ...args) {
    return (await exec('git', args, { cwd, maxBuffer: 4 * 1024 * 1024 })).stdout.trim();
}
async function freshness(cwd, id) {
    const entries = (await loadIndex(cwd)).captures.filter((e) => !id || e.id === id);
    entries.sort((a, b) => Number(!!b.starred) - Number(!!a.starred) || a.created_at.localeCompare(b.created_at));
    const inspect = async (e) => {
        try {
            const { recipe } = await readRecipe(cwd, e.id);
            if (!e.git_commit || !recipe.sourcePaths.length)
                throw Error('Missing commit or source paths');
            for (const path of recipe.sourcePaths)
                if (isAbsolute(path) ||
                    path.split(/[\\/]/).includes('..') ||
                    path.startsWith(':') ||
                    path.includes('\0'))
                    throw Error('Invalid source path');
            if (!/^[a-f0-9]{7,64}$/i.test(e.git_commit))
                throw Error('Invalid commit');
            await git(cwd, 'merge-base', '--is-ancestor', e.git_commit, 'HEAD');
            for (const path of recipe.sourcePaths) {
                if (!(await git(cwd, 'ls-tree', '-r', '--name-only', e.git_commit, '--', path)) &&
                    !(await git(cwd, 'ls-tree', '-r', '--name-only', 'HEAD', '--', path)))
                    throw Error('Unmapped path');
            }
            const changed = await git(cwd, 'diff', '--name-only', e.git_commit, 'HEAD', '--', ...recipe.sourcePaths);
            const dirty = await git(cwd, 'status', '--porcelain', '--untracked-files=all', '--', ...recipe.sourcePaths);
            return {
                assetId: e.id,
                status: changed || dirty ? 'possibly-stale' : 'current',
                changedPaths: changed ? changed.split('\n') : [],
                dirty: !!dirty,
            };
        }
        catch {
            return { assetId: e.id, status: 'unknown', changedPaths: [], dirty: false };
        }
    };
    const results = [];
    for (let i = 0; i < entries.length; i += 4)
        results.push(...(await Promise.all(entries.slice(i, i + 4).map(inspect))));
    return results;
}
function compare(before, after, masks) {
    const a = decodePng(before), b = decodePng(after);
    if (a.width !== b.width || a.height !== b.height)
        return { changed: true, reason: 'dimensions changed' };
    let different = 0, total = 0;
    for (let y = 0; y < a.height; y++)
        for (let x = 0; x < a.width; x++) {
            if (masks.some((m) => x >= m.x && x < m.x + m.width && y >= m.y && y < m.y + m.height))
                continue;
            total++;
            const i = (y * a.width + x) * 4;
            if (Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2])) > 8)
                different++;
        }
    if (!total)
        return { changed: null, reason: 'mask covers image' };
    return { changed: different / total > 0.001, changedFraction: different / total };
}
function duration(time) {
    const s = time.trim();
    let m = s.match(/^(\d+(?:\.\d+)?)\s*(ms|s|sec|seconds?)$/i);
    if (m)
        return Math.round(Number(m[1]) * (m[2].toLowerCase() === 'ms' ? 1 : 1000));
    m = s.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*(s|sec|seconds?)$/i);
    return m ? Math.round((Number(m[2]) - Number(m[1])) * 1000) : null;
}
export async function automation(action, params) {
    const base = common.parse(params), cwd = resolve(base.cwd ?? process.cwd());
    if (action === 'recipe') {
        const p = z.object({ assetId: validId, recipe: recipeSchema }).passthrough().parse(base);
        const asset = await getEntry(p.assetId, cwd);
        if (!asset || asset.platform !== 'web' || asset.type !== 'screenshot')
            throw Error('Recipe requires an existing web screenshot');
        const file = pathFor(cwd, p.assetId);
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, JSON.stringify({ version: 1, recipe: p.recipe }, null, 2) + '\n', { flag: 'wx' });
        return { assetId: p.assetId, recipePath: file };
    }
    if (action === 'recapture') {
        const p = z.object({ assetId: validId }).passthrough().parse(base), asset = await getEntry(p.assetId, cwd);
        if (!asset || asset.type !== 'screenshot' || asset.platform !== 'web')
            throw Error('Web screenshot not found');
        const old = await readRecipe(cwd, p.assetId), recipe = recipeSchema.parse(old.recipe), before = await readFile(mediaPathForEntry(asset, cwd));
        const result = await replay(recipe), visual = compare(before, result.png, result.masks), id = newCaptureId();
        const folder = join(cwd, '.spectra', 'library', 'media', id), path = join(folder, 'original.png');
        await mkdir(folder, { recursive: true });
        try {
            await writeFile(path, result.png, { flag: 'wx' });
            const entry = {
                ...asset,
                id,
                created_at: new Date().toISOString(),
                format: 'png',
                size_bytes: result.png.length,
                source: 'spectra-recapture',
                git_commit: await git(cwd, 'rev-parse', 'HEAD').catch(() => undefined),
            };
            await writeFile(pathFor(cwd, id), JSON.stringify({ version: 1, recipe, snapshot: digest(result.text), parentAssetId: asset.id }, null, 2) + '\n', { flag: 'wx' });
            await addEntry(entry, cwd);
            return {
                assetId: id,
                previousAssetId: asset.id,
                before: mediaPathForEntry(asset, cwd),
                after: path,
                visual,
                snapshotChanged: old.snapshot === undefined ? null : old.snapshot !== digest(result.text),
                status: 'proposed',
            };
        }
        catch (error) {
            await rm(folder, { recursive: true, force: true });
            await rm(pathFor(cwd, id), { force: true });
            throw error;
        }
    }
    if (action === 'freshness') {
        const p = z.object({ assetId: validId.optional() }).passthrough().parse(base);
        return freshness(cwd, p.assetId);
    }
    if (action === 'suggest') {
        const p = z
            .object({
            beats: z.array(z.object({
                id: z.string(),
                feature: z.string().min(1),
                platform: z.string().optional(),
                durationMs: z.number().positive().optional(),
            })),
        })
            .passthrough()
            .parse(base);
        const all = (await loadIndex(cwd)).captures, states = await freshness(cwd), status = new Map(states.map((s) => [s.assetId, s.status]));
        return Promise.all(p.beats.map(async (beat) => ({
            beatId: beat.id,
            candidates: (await Promise.all(all
                .filter((e) => e.feature === beat.feature &&
                (!beat.platform || e.platform === beat.platform) &&
                (!beat.durationMs || !e.duration_ms || e.duration_ms >= beat.durationMs))
                .map(async (e) => ({
                e,
                path: mediaPathForEntry(e, cwd),
                available: await exists(mediaPathForEntry(e, cwd)),
            }))))
                .filter((x) => x.available)
                .sort((a, b) => Number(status.get(b.e.id) === 'current') - Number(status.get(a.e.id) === 'current') ||
                Number(!!b.e.starred) - Number(!!a.e.starred) ||
                b.e.created_at.localeCompare(a.e.created_at))
                .slice(0, 3)
                .map((x) => ({
                assetId: x.e.id,
                path: x.path,
                reason: `Matching feature ${beat.feature}`,
                freshness: status.get(x.e.id),
                missingEvidence: status.get(x.e.id) === 'current' ? [] : ['Freshness not verified'],
            })),
        })));
    }
    if (action === 'bind') {
        const p = z
            .object({
            narrativePath: z.string().min(1),
            productionPath: z.string().optional(),
            outputPath: z.string().min(1),
            selections: z.record(z.string().regex(/^[a-z0-9][a-z0-9_-]*$/i), validId),
            canvas: z.object({ width: z.number(), height: z.number() }).optional(),
            cache: z.boolean().optional(),
        })
            .passthrough()
            .parse(base);
        const narrative = narrativeSchema.parse(await readJson(resolve(cwd, p.narrativePath)));
        const production = p.productionPath ? await readJson(resolve(cwd, p.productionPath)) : { bindings: {} };
        if (p.canvas)
            production.canvas = p.canvas;
        production.canvas ??= { width: 1280, height: 720 };
        if (p.cache !== undefined)
            production.cache = p.cache;
        production.bindings ??= {};
        for (const [id, assetId] of Object.entries(p.selections)) {
            if (!narrative.beats.some((b) => b.id === id))
                throw Error('Unknown beat: ' + id);
            const asset = await getEntry(assetId, cwd);
            if (!asset || !(await exists(mediaPathForEntry(asset, cwd))))
                throw Error('Unavailable asset: ' + assetId);
            const prior = production.bindings[id] ?? {};
            if (prior.source)
                throw Error('Resolve the authored source before replacing beat ' + id);
            production.bindings[id] = { ...prior, assetId };
        }
        const outputPath = resolve(cwd, p.outputPath);
        await writeFile(outputPath, JSON.stringify(production, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
        return { outputPath, bindings: production.bindings };
    }
    if (action === 'compile') {
        const p = z
            .object({
            narrativePath: z.string(),
            productionPath: z.string(),
            outputPath: z.string().optional(),
            expectedRevision: z.string().optional(),
            expectedProductionRevision: z.string().optional(),
            expectedSourceRevision: z.string().optional(),
            write: z.boolean().optional(),
        })
            .passthrough()
            .parse(base);
        const raw = await readFile(resolve(cwd, p.narrativePath), 'utf8'), revision = digest(raw), narrative = narrativeSchema.parse(JSON.parse(raw)), productionRaw = await readFile(resolve(cwd, p.productionPath), 'utf8'), productionRevision = digest(productionRaw), production = JSON.parse(productionRaw);
        const errors = [], scenes = [];
        for (const beat of narrative.beats) {
            const binding = production.bindings?.[beat.id] ?? {}, ms = binding.durationMs ?? duration(beat.time);
            if (!ms || ms < 100 || ms > 600000)
                errors.push({ beatId: beat.id, message: 'Timing is missing or ambiguous' });
            let source = binding.source;
            if (!source && binding.assetId) {
                const asset = await getEntry(validId.parse(binding.assetId), cwd);
                if (asset)
                    source = {
                        kind: asset.type === 'screenshot' ? 'still' : 'media',
                        input: mediaPathForEntry(asset, cwd),
                        producer: binding.producer ?? 'Spectra library',
                    };
            }
            if (!source)
                errors.push({ beatId: beat.id, message: 'Source is not assigned' });
            else if ((source.input && !(await exists(source.input))) ||
                (source.entry && !(await exists(source.entry))))
                errors.push({ beatId: beat.id, message: 'Source file is missing' });
            const overrides = z
                .object({ caption: z.string().optional(), keyMessage: z.string().min(1).optional() })
                .strict()
                .parse(binding.overrides ?? {});
            if (binding.source && binding.assetId)
                errors.push({ beatId: beat.id, message: 'Choose one source or assetId' });
            scenes.push({
                id: beat.id,
                keyMessage: beat.message,
                durationMs: ms,
                claimIds: binding.claimIds ?? (Array.isArray(beat.claimIds) ? beat.claimIds : []),
                ...overrides,
                source,
            });
        }
        const story = {
            schemaVersion: 1,
            id: production.id ?? narrative.campaign,
            title: production.title ?? narrative.title,
            fps: production.fps ?? 30,
            canvas: production.canvas,
            cache: production.cache,
            duckMusic: production.duckMusic,
            audioTargets: production.audioTargets,
            revisions: [
                { path: resolve(cwd, p.narrativePath), sha256: revision },
                { path: resolve(cwd, p.productionPath), sha256: productionRevision },
            ],
            claims: production.claims ?? [],
            scenes,
            narration: production.narration ?? [],
            ...(production.music ? { music: production.music } : {}),
            sfx: production.sfx ?? [],
        };
        const dependencies = [];
        for (const scene of scenes)
            if (scene.source?.kind === 'html' &&
                typeof scene.source.entry === 'string' &&
                isAbsolute(scene.source.entry)) {
                try {
                    dependencies.push(...(await sceneFiles(scene.source.entry)));
                }
                catch {
                    errors.push({ beatId: scene.id, message: 'Use a dedicated HTML scene folder with regular files' });
                }
            }
        const sourceFiles = [
            ...new Set([
                ...dependencies,
                ...scenes.flatMap((scene) => [scene.source?.input, scene.source?.entry, scene.source?.sourcePath]),
                ...(production.narration ?? []).map((n) => n.file),
                production.music,
                ...(production.sfx ?? []).map((cue) => cue.file),
            ].filter((path) => typeof path === 'string' && isAbsolute(path))),
        ].sort();
        const sourceDigests = await Promise.all(sourceFiles.map(async (path) => ({ path, sha256: await fileDigest(path).catch(() => null) })));
        for (const file of sourceDigests)
            if (!file.sha256)
                errors.push({ message: `Source file is missing: ${file.path}` });
        const sourceRevision = digest(JSON.stringify(sourceDigests));
        for (const { path, sha256 } of sourceDigests)
            if (sha256)
                story.revisions.push({ path, sha256 });
        const validation = storySchema.safeParse(story);
        if (!validation.success)
            for (const issue of validation.error.issues)
                errors.push({
                    beatId: typeof issue.path[1] === 'number' && issue.path[0] === 'scenes'
                        ? narrative.beats[issue.path[1]]?.id
                        : undefined,
                    message: issue.message,
                });
        if (p.write) {
            if (!p.expectedRevision ||
                p.expectedRevision !== revision ||
                digest(await readFile(resolve(cwd, p.narrativePath))) !== revision)
                throw Error('Narrative revision changed or was not supplied');
            if (!p.expectedProductionRevision ||
                p.expectedProductionRevision !== productionRevision ||
                digest(await readFile(resolve(cwd, p.productionPath))) !== productionRevision)
                throw Error('Production revision changed or was not supplied');
            if (!p.expectedSourceRevision || p.expectedSourceRevision !== sourceRevision)
                throw Error('Source revision changed or was not supplied');
            if (errors.length || !validation.success)
                throw Error('Draft has unresolved errors');
            if (!p.outputPath)
                throw Error('A new outputPath is required');
            const output = resolve(cwd, p.outputPath);
            if (output === resolve(cwd, p.narrativePath) || output === resolve(cwd, p.productionPath))
                throw Error('Output must be a new file');
            await writeFile(output, JSON.stringify(validation.data, null, 2) + '\n', { flag: 'wx' });
        }
        return {
            revision,
            productionRevision,
            sourceRevision,
            sourceDigests,
            story,
            errors,
            valid: errors.length === 0,
            outputPath: p.write ? resolve(cwd, p.outputPath) : undefined,
        };
    }
    throw Error(`Unknown campaign automation action: ${action}`);
}
//# sourceMappingURL=automation.js.map