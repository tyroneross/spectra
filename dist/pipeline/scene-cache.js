import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, lstat, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ffmpeg, probe, runProcess } from './story-process.js';
import { requireFfmpeg } from '../media/ffmpeg.js';
const MAX_BYTES = 1024 * 1024 * 1024;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 64;
const digest = (value) => createHash('sha256').update(value).digest('hex');
async function fileDigest(file) {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(file))
        hash.update(chunk);
    return hash.digest('hex');
}
/** Cache belongs to the output's parent, never a global or cross-project directory. */
export class SceneCache {
    version;
    dir;
    constructor(outDir, version) {
        this.version = version;
        this.dir = join(dirname(outDir), '.spectra-scene-cache');
    }
    static async create(outDir, signal) {
        const ext = import.meta.url.endsWith('.ts') ? 'ts' : 'js';
        const paths = ['story', 'story-process', 'scene-cache'].map(p => fileURLToPath(new URL(`./${p}.${ext}`, import.meta.url)));
        const parts = await Promise.all(paths.map(p => readFile(p)));
        const versions = await Promise.all([requireFfmpeg(), 'ffprobe'].map(tool => runProcess(tool, ['-version'], signal)));
        return new SceneCache(outDir, digest(Buffer.concat([...parts, Buffer.from(versions.join('\n'))])));
    }
    key(settings) { return digest(JSON.stringify({ version: this.version, settings })); }
    async safeRoot(create) {
        if (create) {
            try {
                await mkdir(this.dir, { mode: 0o700 });
            }
            catch (error) {
                if (error.code !== 'EEXIST')
                    throw error;
            }
        }
        const root = await lstat(this.dir);
        if (!root.isDirectory() || root.isSymbolicLink())
            throw new Error('Scene cache root is not a directory');
    }
    async restore(key, destination, expected, signal) {
        const entry = join(this.dir, key), file = join(entry, 'scene.mp4');
        try {
            await this.safeRoot(false);
            if (!(await lstat(entry)).isDirectory() || !(await lstat(file)).isFile())
                return false;
            const metaFile = join(entry, 'meta.json');
            const metaStat = await lstat(metaFile);
            if (!metaStat.isFile() || metaStat.size > 4096)
                return false;
            const meta = JSON.parse(await readFile(metaFile, 'utf8'));
            if (!Number.isFinite(meta.createdAt) || Date.now() - meta.createdAt > MAX_AGE_MS || meta.sha256 !== await fileDigest(file))
                return false;
            const info = await probe(file, signal);
            if (info.width !== expected.width || info.height !== expected.height || !info.audio)
                return false;
            const count = await runProcess('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', file], signal);
            if (Number(count.trim()) !== expected.frames)
                return false;
            await ffmpeg(['-i', file, '-map', '0:v:0', '-map', '0:a:0', '-f', 'null', '-'], signal);
            await copyFile(file, destination);
            return true;
        }
        catch (error) {
            signal.throwIfAborted();
            return false;
        }
    }
    async store(key, source) {
        await this.safeRoot(true);
        const size = (await stat(source)).size;
        if (size > MAX_BYTES)
            return;
        const entries = await Promise.all((await readdir(this.dir)).filter(n => /^[a-f0-9]{64}$/.test(n)).map(async (name) => {
            const path = join(this.dir, name);
            try {
                if (!(await lstat(path)).isDirectory())
                    throw new Error('Invalid cache entry');
                const s = await stat(join(path, 'scene.mp4'));
                return { path, size: s.size, time: s.mtimeMs };
            }
            catch {
                return { path, size: 0, time: 0 };
            }
        }));
        entries.sort((a, b) => a.time - b.time);
        let bytes = entries.reduce((sum, e) => sum + e.size, 0), count = entries.length;
        for (const entry of entries) {
            if (entry.time < Date.now() - MAX_AGE_MS || bytes + size > MAX_BYTES || count >= MAX_ENTRIES || entry.path === join(this.dir, key)) {
                await rm(entry.path, { recursive: true, force: true });
                bytes -= entry.size;
                count--;
            }
        }
        const staging = join(this.dir, `.tmp-${randomUUID()}`);
        try {
            await mkdir(staging, { mode: 0o700 });
            await copyFile(source, join(staging, 'scene.mp4'));
            await writeFile(join(staging, 'meta.json'), JSON.stringify({ sha256: await fileDigest(source), createdAt: Date.now() }), { mode: 0o600 });
            await rename(staging, join(this.dir, key));
        }
        catch (error) {
            if (error.code !== 'EEXIST' && error.code !== 'ENOTEMPTY')
                throw error;
        }
        finally {
            await rm(staging, { recursive: true, force: true });
        }
    }
}
//# sourceMappingURL=scene-cache.js.map