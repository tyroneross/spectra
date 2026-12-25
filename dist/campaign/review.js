import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { link, readdir, mkdir, mkdtemp, readFile, rename, rm, writeFile, lstat, copyFile, } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { z } from 'zod';
import { sceneFiles } from './dependencies.js';
import { scanFrames } from '../media/frame-secret-scan.js';
import { storySchema, storyTimeline } from '../pipeline/story-schema.js';
import { storyReviews } from '../pipeline/story-review.js';
import { ffmpeg, probe } from '../pipeline/story-process.js';
export async function digestFile(path) {
    if (!(await lstat(path)).isFile())
        throw new Error('Expected a regular file: ' + path);
    const h = createHash('sha256');
    for await (const part of createReadStream(path))
        h.update(part);
    return h.digest('hex');
}
export async function saveJson(path, value) {
    const temp = path + '.' + randomUUID();
    await writeFile(temp, JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    try {
        await rename(temp, path);
    }
    finally {
        await rm(temp, { force: true });
    }
}
export const output = z.object({
    outDir: z
        .string()
        .min(1)
        .transform((p) => resolve(p)),
});
const read = async (file) => JSON.parse(await readFile(file, 'utf8'));
// Sample on the encoded frame clock. Even a one-frame scene has a sample.
// Bound temporary storage for long movies and record the exact frame indices.
function coverage(story, fps) {
    const timeline = storyTimeline(story);
    const last = timeline.at(-1);
    const frames = last.startFrame + last.frames;
    const indices = new Set(timeline.map((s) => s.startFrame));
    const stride = Math.max(1, story.fps / fps, Math.ceil(frames / (600 - timeline.length)));
    for (let i = 0; i < frames; i += stride)
        indices.add(Math.floor(i));
    return {
        indices: [...indices].sort((a, b) => a - b),
        sourceFps: story.fps,
        complete: indices.size === frames,
    };
}
export async function scanMaster(dir, fps = 1, signal) {
    const master = join(dir, 'master.mp4');
    const sha256 = await digestFile(master);
    const workDir = await mkdtemp(join(tmpdir(), 'spectra-private-'));
    try {
        const story = storySchema.parse(await read(join(dir, 'story.json')));
        const selection = coverage(story, fps);
        const report = await scanFrames(master, { fps, workDir, selection, signal });
        if (!report.unscannedReason && report.frameCount !== selection.indices.length)
            throw Error('Incomplete frame scan.');
        if ((await digestFile(master)) !== sha256)
            throw new Error('Master changed during scan');
        const verdict = report.unscannedReason || !report.frameCount ? 'unavailable' : report.verdict;
        return { ...report, verdict, sha256, selection };
    }
    finally {
        await rm(workDir, { recursive: true, force: true });
    }
}
export async function scanOutput(dir, fps = 1) {
    const path = join(dir, 'manifest.json');
    const manifest = await read(path);
    const scan = await scanMaster(dir, fps);
    manifest.review = { status: 'needs-review', privacyScan: scan.verdict, scan };
    await saveJson(path, manifest);
    return scan;
}
const decision = output
    .extend({
    revision: z.string().length(64),
    reviewer: z.string().trim().min(1).max(120),
    comment: z.string().max(2000).default(''),
    sceneId: z.string().min(1).optional(),
    approve: z.boolean().default(false),
    claimsChecked: z.boolean().default(false),
    playbackChecked: z.boolean().default(false),
})
    .strict();
export async function inspect(dir) {
    const manifestText = await readFile(join(dir, 'manifest.json'), 'utf8');
    const storyText = await readFile(join(dir, 'story.json'), 'utf8');
    const manifest = JSON.parse(manifestText);
    const story = storySchema.parse(JSON.parse(storyText));
    const files = [
        'master.mp4',
        'story.json',
        'manifest.json',
        'poster.png',
        'captions.srt',
        'reviews/contact-sheet.png',
        ...story.scenes.slice(1).map((_, i) => 'reviews/cut-' + (i + 1) + '.png'),
    ];
    const hashes = {};
    for (const file of files)
        hashes[file] = await digestFile(join(dir, file));
    for (const [file, text] of [
        ['manifest.json', manifestText],
        ['story.json', storyText],
    ]) {
        if (createHash('sha256').update(text).digest('hex') !== hashes[file])
            throw Error('Render changed. Reload review.');
    }
    const revision = createHash('sha256').update(JSON.stringify(hashes)).digest('hex');
    const scan = manifest.review?.scan;
    const issues = [];
    const status = await read(join(dir, 'status.json'));
    if (status.status !== 'completed')
        issues.push('Wait for this render to finish.');
    const inputs = new Set([...story.narration.map((n) => n.file), ...story.sfx.map((s) => s.file)]);
    if (story.music)
        inputs.add(story.music);
    for (const revision of story.revisions ?? []) {
        inputs.add(revision.path);
        if (manifest.inputHashes?.[revision.path] !== revision.sha256)
            issues.push('Recompile the changed source plan.');
    }
    for (const { source } of story.scenes) {
        if (source.kind === 'html') {
            inputs.add(source.entry);
            try {
                for (const file of await sceneFiles(source.entry))
                    inputs.add(file);
            }
            catch {
                issues.push('Move the HTML scene into a dedicated folder and render again.');
            }
        }
        else {
            inputs.add(source.input);
            if (source.kind === 'media' && source.sourcePath)
                inputs.add(source.sourcePath);
        }
    }
    if (Object.keys(manifest.inputHashes ?? {}).length !== inputs.size)
        issues.push('Source list changed. Render again.');
    for (const file of inputs) {
        const hash = await digestFile(file).catch(() => null);
        if (!hash || hash !== manifest.inputHashes?.[file])
            issues.push('Source changed or missing. Render again with ' + file);
    }
    if (!(scan?.fps >= 1 && scan.fps <= 60) ||
        scan.frameCount !== scan.selection?.indices?.length ||
        JSON.stringify(scan.selection) !== JSON.stringify(coverage(story, scan.fps)))
        issues.push('Rescan to verify coverage of every scene.');
    if (scan?.sha256 !== hashes['master.mp4'])
        issues.push('Scan the current master.');
    if (scan?.verdict !== 'clean' || !scan.frameCount || scan.unscannedReason || scan.findings?.length !== 0) {
        issues.push('Resolve privacy findings and rescan before approval.');
    }
    if (createHash('sha256').update(JSON.stringify(story)).digest('hex') !== manifest.storySha256)
        issues.push('Story changed. Render again.');
    const decisions = join(dir, 'decisions');
    const names = await readdir(decisions).catch((e) => {
        if (e.code === 'ENOENT')
            return [];
        throw e;
    });
    const history = [];
    for (const name of names.filter((n) => /^[0-9]{8}\.json$/.test(n)).sort()) {
        const entry = await read(join(decisions, name));
        history.push(decision.extend({ at: z.string() }).parse(entry));
    }
    const latest = history.at(-1);
    const approved = !issues.length &&
        latest?.revision === revision &&
        latest.approve === true &&
        !latest.sceneId &&
        latest.claimsChecked &&
        latest.playbackChecked;
    return {
        revision,
        approved: !!approved,
        issues,
        scan,
        claims: story.claims,
        history,
        hashes,
        scenes: storyTimeline(story).map((s, i) => ({
            id: s.id,
            message: s.keyMessage,
            caption: s.caption,
            claimIds: s.claimIds,
            startMs: s.startMs,
            endMs: s.endMs,
            strip: i ? join(dir, 'reviews', 'cut-' + i + '.png') : join(dir, 'reviews', 'contact-sheet.png'),
        })),
    };
}
export async function review(action, params) {
    const { outDir } = output.parse(params);
    if (action === 'scan') {
        const { fps } = output
            .extend({ fps: z.number().min(1).max(60).default(1) })
            .strict()
            .parse(params);
        return scanOutput(outDir, fps);
    }
    if (action === 'review')
        return inspect(outDir);
    if (action === 'redact')
        return redact(params);
    const entry = decision.parse(params);
    if (entry.approve && entry.sceneId)
        throw Error('Approval requires the whole export. Use a comment on a scene.');
    const decisions = join(outDir, 'decisions');
    await mkdir(decisions, { recursive: true, mode: 0o700 });
    if (!(await lstat(decisions)).isDirectory())
        throw Error('Expected a local decisions directory');
    const temp = join(decisions, randomUUID());
    try {
        const current = await inspect(outDir);
        if (current.revision !== entry.revision)
            throw new Error('Export changed. Review again.');
        if (entry.sceneId && !current.scenes.some((s) => s.id === entry.sceneId))
            throw new Error('Unknown scene');
        if (entry.approve && (current.issues.length || !entry.playbackChecked || !entry.claimsChecked)) {
            throw new Error('Resolve privacy issues and check playback and claims before approval.');
        }
        if (!entry.approve && !entry.comment.trim())
            throw new Error('Add a comment or explicitly approve.');
        // Publish each complete record once. A simultaneous decision on the
        // same history loses the exclusive link and must reload, without a lock.
        await saveJson(temp, { ...entry, at: new Date().toISOString() });
        const name = String(current.history.length + 1).padStart(8, '0') + '.json';
        try {
            await link(temp, join(decisions, name));
        }
        catch (e) {
            if (e.code === 'EEXIST')
                throw Error('Decisions changed. Reload review.');
            throw e;
        }
        return await inspect(outDir);
    }
    finally {
        await rm(temp, { force: true });
    }
}
async function redact(params) {
    const positive = z.number().int().positive(), offset = z.number().int().nonnegative();
    const { outDir, destination, masks } = output
        .extend({
        destination: z
            .string()
            .min(1)
            .transform((p) => resolve(p)),
        masks: z
            .array(z
            .object({
            x: offset,
            y: offset,
            width: positive,
            height: positive,
            startMs: offset,
            endMs: positive,
        })
            .strict())
            .min(1)
            .max(100),
    })
        .strict()
        .parse(params);
    const source = join(outDir, 'master.mp4');
    const info = await probe(source);
    const filters = masks.map((m) => {
        if (m.x + m.width > info.width ||
            m.y + m.height > info.height ||
            m.endMs <= m.startMs ||
            m.startMs >= info.videoDuration * 1000)
            throw new Error('Invalid mask bounds');
        return `drawbox=x=${m.x}:y=${m.y}:w=${m.width}:h=${m.height}:color=black:t=fill:enable='between(t,${m.startMs / 1000},${m.endMs / 1000})'`;
    });
    const story = storySchema.parse(await read(join(outDir, 'story.json')));
    const manifest = await read(join(outDir, 'manifest.json'));
    await mkdir(destination);
    const work = await mkdtemp(join(tmpdir(), 'spectra-masks-'));
    try {
        const outPath = join(destination, 'master.mp4');
        await ffmpeg(['-i', source, '-vf', filters.join(','), '-c:v', 'libx264', '-c:a', 'copy', outPath]);
        for (const name of ['story.json', 'captions.srt'])
            await copyFile(join(outDir, name), join(destination, name));
        const reviews = await storyReviews(outPath, destination, work, story.fps, storyTimeline(story), new AbortController().signal);
        await saveJson(join(destination, 'manifest.json'), {
            ...manifest,
            ...reviews,
            masks,
            outPath,
            review: { status: 'needs-review' },
            manifestPath: join(destination, 'manifest.json'),
            captionsPath: join(destination, 'captions.srt'),
        });
        const scan = await scanOutput(destination);
        await saveJson(join(destination, 'status.json'), {
            status: 'completed',
            outDir: destination,
            derivedFrom: outDir,
        });
        return { destination, scan };
    }
    finally {
        await rm(work, { recursive: true, force: true });
    }
}
//# sourceMappingURL=review.js.map