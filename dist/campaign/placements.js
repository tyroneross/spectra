import { constants } from 'node:fs';
import { copyFile, link, mkdir, readFile, realpath, rename, rm } from 'node:fs/promises';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { createAppleEditorHandoff } from '../media/apple-editor-handoff.js';
import { digestFile, inspect, output, saveJson } from './review.js';
const asset = z.enum(['master.mp4', 'captions.srt', 'poster.png']);
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const destination = z
    .object({
    asset,
    path: z.string().min(1),
    previousSha256: sha.nullable().default(null),
})
    .strict();
const batch = output
    .extend({
    root: z.string().min(1),
    placements: z.array(destination).min(1).max(100),
    apply: z.boolean().default(false),
    revision: sha.optional(),
})
    .strict();
async function current(file) {
    try {
        return await digestFile(file);
    }
    catch (e) {
        if (e.code === 'ENOENT')
            return null;
        throw e;
    }
}
// Resolve each existing directory. Never follow a symlink or create a path supplied by a manifest.
async function target(root, item) {
    const parts = item.path.split('/');
    const suffix = item.asset.slice(item.asset.lastIndexOf('.'));
    if (parts.some((p) => !p || p.startsWith('.') || p.includes('\\')) || !item.path.endsWith(suffix)) {
        throw new Error('Use a relative, non-hidden destination matching the asset extension.');
    }
    const file = join(root, ...parts);
    if ((await realpath(dirname(file))) !== dirname(file))
        throw new Error('Destination contains a symbolic link');
    return file;
}
async function restore(backup, path) {
    try {
        await link(backup, path);
    }
    catch {
        throw Error('Destination changed. Original retained at ' + backup);
    }
    await rm(backup);
}
export async function sync(params) {
    const { outDir, root, placements, apply, revision } = batch.parse(params);
    const directory = await realpath(root);
    const review = await inspect(outDir);
    const seen = new Set();
    const plan = await Promise.all(placements.map(async (item) => {
        const path = await target(directory, item);
        const key = path.normalize('NFC').toLowerCase();
        if (seen.has(key))
            throw new Error('Duplicate destination');
        seen.add(key);
        const existing = await current(path);
        const sha256 = review.hashes[item.asset];
        return {
            ...item,
            sha256,
            existing,
            status: existing === sha256
                ? 'unchanged'
                : existing !== item.previousSha256
                    ? 'conflict'
                    : existing
                        ? 'replace'
                        : 'create',
        };
    }));
    const result = {
        root: directory,
        revision: review.revision,
        approved: review.approved,
        plan,
        applied: false,
    };
    if (!apply)
        return result;
    if (!review.approved || revision !== review.revision)
        throw new Error('Review and approve this exact render before applying.');
    if (plan.some((p) => p.status === 'conflict'))
        throw new Error('Destination changed. Run a preview and reconcile the file.');
    const id = randomUUID();
    const privateDir = await realpath(outDir);
    if (privateDir === directory || privateDir.startsWith(directory + sep) || directory === sep)
        throw Error('Keep the private render and backups outside the publishing root.');
    const backups = join(privateDir, 'backups-' + id);
    const receipt = join(outDir, 'placements-' + id + '.json');
    const changes = [];
    const staged = [];
    try {
        for (const item of plan) {
            if (item.status === 'unchanged')
                continue;
            const path = await target(directory, item);
            const temp = join(dirname(path), '.' + basename(path) + '.' + id);
            await copyFile(join(outDir, item.asset), temp, constants.COPYFILE_EXCL);
            staged.push(temp);
            if ((await digestFile(temp)) !== item.sha256)
                throw new Error('Render changed during export');
            if ((await current(path)) !== item.previousSha256)
                throw new Error('Destination changed during export');
            const backup = item.previousSha256 ? join(backups, changes.length + '.bak') : undefined;
            // Move the original first. A writer racing this operation can never
            // be overwritten by the exclusive link, and its bytes stay recoverable.
            if (backup) {
                // Probe the link operation before moving any existing file. An
                // unsupported link or cross-volume move leaves the original in place.
                const probe = temp + '.link';
                await link(temp, probe);
                await rm(probe);
                await mkdir(backups, { recursive: true, mode: 0o700 });
                await rename(path, backup);
            }
            try {
                if (backup && (await digestFile(backup)) !== item.previousSha256)
                    throw new Error('Destination changed during backup');
                await link(temp, path);
            }
            catch (error) {
                if (backup)
                    await restore(backup, path);
                throw error;
            }
            changes.push({ path, backup, sha256: item.sha256 });
            if ((await digestFile(path)) !== item.sha256)
                throw new Error('Copy verification failed');
        }
        const final = await inspect(outDir);
        if (!final.approved || final.revision !== revision)
            throw Error('Review changed during export');
        for (const item of plan) {
            if ((await current(await target(directory, item))) !== item.sha256)
                throw Error('Destination changed during export');
        }
        const applied = { ...result, applied: true, changes, receipt };
        await saveJson(receipt, applied);
        return applied;
    }
    catch (error) {
        for (const change of changes.reverse()) {
            const held = change.path + '.' + id + '.rollback';
            try {
                await rename(change.path, held);
                if ((await digestFile(held)) !== change.sha256)
                    await restore(held, change.path);
                else {
                    if (change.backup)
                        await restore(change.backup, change.path);
                    await rm(held);
                }
            }
            catch {
                // Keep recovery files on disk and continue reversing the other writes.
            }
        }
        throw error;
    }
    finally {
        await Promise.all(staged.map((path) => rm(path, { force: true })));
    }
}
export async function handoff(params) {
    const { outDir, destination, revision } = output
        .extend({ destination: z.string().min(1), revision: sha })
        .strict()
        .parse(params);
    const review = await inspect(outDir);
    if (!review.approved || revision !== review.revision)
        throw new Error('Approve the current export first.');
    const dest = resolve(destination);
    await mkdir(dest);
    try {
        const { title } = JSON.parse(await readFile(join(outDir, 'story.json'), 'utf8'));
        const result = await createAppleEditorHandoff([
            { path: join(outDir, 'master.mp4'), role: 'web-master', imovieImport: true },
            { path: join(outDir, 'captions.srt'), role: 'captions' },
        ], { outDir: dest, title });
        for (const file of result.manifest.files) {
            if (file.sha256 !== review.hashes[file.filename])
                throw new Error('Handoff hash mismatch');
        }
        if ((await digestFile(join(dest, 'iMovie Import', 'master.mp4'))) !== review.hashes['master.mp4'])
            throw new Error('iMovie hash mismatch');
        const final = await inspect(outDir);
        if (!final.approved || final.revision !== revision)
            throw Error('Review changed during handoff');
        return result;
    }
    catch (e) {
        await rm(dest, { recursive: true, force: true });
        throw e;
    }
}
//# sourceMappingURL=placements.js.map