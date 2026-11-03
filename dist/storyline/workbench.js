import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { mkdir, open, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { z } from 'zod';
const beatSchema = z.object({
    id: z.string().min(1).max(100),
    role: z.string().max(4000), time: z.string().max(4000),
    message: z.string().max(4000).refine(value => value.trim().length > 0, 'Each beat needs a key message.'),
    description: z.string().max(4000), purpose: z.string().max(4000),
}).passthrough();
const sectionSchema = z.object({
    id: z.string().min(1).max(100), level: z.number().int().min(2).max(4),
    heading: z.string().max(500), body: z.string().max(100000),
}).passthrough();
const pagesSchema = z.array(z.object({
    id: z.string().min(1).max(100), title: z.string().max(500),
    sections: z.array(sectionSchema).max(100),
}).passthrough()).max(20);
export const narrativeSchema = z.object({
    schemaVersion: z.literal(1), campaign: z.string().min(1).max(200),
    title: z.string().max(500).refine(value => value.trim().length > 0, 'Enter a storyline title.'), savedAt: z.string().nullable().optional(),
    beats: z.array(beatSchema).max(50),
    outputFormat: z.enum(['video', 'text', 'essay', 'page']).optional(),
    draft: z.string().max(200000).optional(),
    pages: pagesSchema.optional(),
}).passthrough().superRefine((value, ctx) => {
    const ids = new Set();
    for (const page of value.pages ?? []) {
        if (ids.has(page.id))
            ctx.addIssue({ code: 'custom', message: 'Every page and section needs a unique ID.' });
        ids.add(page.id);
        let previous = 1;
        for (const section of page.sections) {
            if (ids.has(section.id))
                ctx.addIssue({ code: 'custom', message: 'Every page and section needs a unique ID.' });
            ids.add(section.id);
            if (section.level > previous + 1)
                ctx.addIssue({ code: 'custom', message: 'Heading levels cannot skip a parent.' });
            previous = section.level;
        }
    }
    if (value.outputFormat === 'page' && !value.pages)
        ctx.addIssue({ code: 'custom', message: 'Page output needs a page list.' });
    if (new Set(value.beats.map(beat => beat.id)).size !== value.beats.length) {
        ctx.addIssue({ code: 'custom', message: 'Every beat needs a unique ID.' });
    }
});
const digest = (value) => '"' + createHash('sha256').update(value).digest('hex') + '"';
async function readNarrative(path) {
    try {
        const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
        try {
            const stat = await file.stat();
            if (!stat.isFile() || stat.size > 256 * 1024)
                throw new Error('Narrative must be a regular JSON file under 256 KiB.');
            return await file.readFile('utf8');
        }
        finally {
            await file.close();
        }
    }
    catch (error) {
        if (error.code === 'ENOENT')
            return null;
        throw error;
    }
}
export function narrativeText(narrative) {
    if (narrative.outputFormat === 'page')
        return (narrative.pages ?? []).map(page => [page.title, ...page.sections.map(section => [section.heading, section.body].filter(Boolean).join('\n\n'))].join('\n\n')).join('\n\n—\n\n') + '\n';
    const body = narrative.draft ?? narrative.beats.map(beat => [beat.message, beat.description].filter(Boolean).join('\n\n')).join('\n\n');
    return narrative.title + '\n\n' + body.trim() + '\n';
}
export function narrativeMarkdown(narrative) {
    if (narrative.outputFormat === 'page')
        return (narrative.pages ?? []).map(page => ['# ' + page.title, ...page.sections.map(section => '#'.repeat(section.level) + ' ' + section.heading + '\n\n' + section.body)].join('\n\n')).join('\n\n') + '\n';
    if (narrative.outputFormat && narrative.outputFormat !== 'video') {
        const body = narrative.draft ?? narrative.beats.map(beat => [beat.message, beat.description].filter(Boolean).join('\n\n')).join('\n\n');
        return '# ' + narrative.title + '\n\n' + body.trim() + '\n';
    }
    const lines = [`# ${narrative.title}`, '', '`narrative.json` is the source of truth.', ''];
    narrative.beats.forEach((beat, index) => {
        lines.push(`${index + 1}. **${beat.role || 'Beat'} — ${beat.message}**${beat.time ? ` (${beat.time})` : ''}`, `   - Viewer sees: ${beat.description || 'Not specified.'}`, `   - Purpose: ${beat.purpose || 'Not specified.'}`, '');
    });
    return lines.join('\n') + '\n';
}
async function atomicWrite(path, contents) {
    const temporary = path + '.' + randomUUID() + '.tmp';
    try {
        await writeFile(temporary, contents, { flag: 'wx', mode: 0o600 });
        await rename(temporary, path);
    }
    finally {
        await unlink(temporary).catch(error => { if (error.code !== 'ENOENT')
            throw error; });
    }
}
/** A campaign-scoped browser editor. Never starts the capture daemon or renders video. */
export async function startStorylineWorkbench(directory, port = 0) {
    const root = resolve(directory);
    await mkdir(root, { recursive: true });
    const jsonPath = join(root, 'narrative.json');
    const template = await readFile(new URL('../../templates/storyline-workbench.html', import.meta.url), 'utf8');
    const initial = {
        schemaVersion: 1, campaign: basename(root), title: 'Untitled storyline', savedAt: null, beats: [],
    };
    // Fail early on corrupt/unsupported input. Opening must never replace an existing narrative.
    const existing = await readNarrative(jsonPath);
    if (existing !== null)
        narrativeSchema.parse(JSON.parse(existing));
    let origin = '';
    let pending = Promise.resolve();
    const reply = (res, code, body, headers = {}) => {
        res.writeHead(code, {
            'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff', ...headers,
        });
        res.end(JSON.stringify(body));
    };
    const server = createServer(async (req, res) => {
        try {
            if (req.headers.host !== new URL(origin).host)
                return reply(res, 403, { error: 'Unexpected host.' });
            if (req.url === '/page-editor.mjs' && req.method === 'GET') {
                res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
                return res.end(await readFile(new URL('../../templates/page-editor.mjs', import.meta.url), 'utf8'));
            }
            if (req.url === '/' && req.method === 'GET') {
                res.writeHead(200, {
                    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
                    'X-Content-Type-Options': 'nosniff',
                    'Content-Security-Policy': "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
                });
                return res.end(template);
            }
            if (req.url !== '/api/narrative')
                return reply(res, 404, { error: 'Not found.' });
            if (req.method === 'GET') {
                const raw = await readNarrative(jsonPath);
                const narrative = raw === null ? initial : narrativeSchema.parse(JSON.parse(raw));
                return reply(res, 200, { narrative, revision: digest(raw ?? ''), storageKey: digest(root) });
            }
            if (req.method !== 'PUT')
                return reply(res, 405, { error: 'Method not allowed.' });
            if (req.headers.origin !== origin)
                return reply(res, 403, { error: 'Save from the workbench origin only.' });
            if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
                return reply(res, 415, { error: 'Expected application/json.' });
            }
            const chunks = [];
            let length = 0;
            for await (const chunk of req) {
                length += chunk.length;
                if (length > 256 * 1024)
                    return reply(res, 413, { error: 'Narrative exceeds 256 KiB.' });
                chunks.push(Buffer.from(chunk));
            }
            const narrative = narrativeSchema.parse(JSON.parse(Buffer.concat(chunks).toString('utf8')));
            // Serialize saves from this editor, then re-read disk to detect edits from another tab/tool.
            const save = async () => {
                const lockPath = join(root, '.narrative-save.lock');
                const lock = await open(lockPath, 'wx', 0o600).catch(error => {
                    if (error.code === 'EEXIST')
                        return null;
                    throw error;
                });
                if (!lock)
                    return reply(res, 409, { error: 'Another workbench is saving. Your draft is kept; retry. If a previous save was interrupted, check the campaign’s .narrative-save.lock before removing it.' });
                let code = 200;
                let result;
                try {
                    const raw = await readNarrative(jsonPath);
                    if (req.headers['if-match'] !== digest(raw ?? '')) {
                        code = 409;
                        result = { error: 'The narrative changed on disk. Your draft is kept. Download it before reloading to compare.' };
                    }
                    else {
                        narrative.savedAt = new Date().toISOString();
                        const contents = JSON.stringify(narrative, null, 2) + '\n';
                        await atomicWrite(jsonPath, contents);
                        let warning;
                        try {
                            await atomicWrite(join(root, 'narrative.md'), narrativeMarkdown(narrative));
                            if (narrative.outputFormat && narrative.outputFormat !== 'video')
                                await atomicWrite(join(root, 'narrative.txt'), narrativeText(narrative));
                        }
                        catch {
                            warning = narrative.outputFormat && narrative.outputFormat !== 'video' ? 'Narrative JSON saved; a text export could not be refreshed.' : 'Narrative JSON saved; Markdown could not be refreshed.';
                        }
                        result = { narrative, revision: digest(contents), warning };
                    }
                }
                finally {
                    await lock.close();
                    await unlink(lockPath);
                }
                reply(res, code, result);
            };
            const result = pending.then(save);
            pending = result.catch(() => { });
            await result;
        }
        catch (error) {
            if (!res.headersSent)
                reply(res, 400, { error: error instanceof z.ZodError ? error.issues.map(issue => issue.message).join(' ') : error.message });
        }
    });
    await new Promise((done, reject) => {
        server.once('error', reject);
        server.listen(port, '127.0.0.1', () => { server.removeListener('error', reject); done(); });
    });
    const address = server.address();
    if (!address || typeof address === 'string')
        throw new Error('No workbench address.');
    origin = `http://127.0.0.1:${address.port}`;
    return { server, url: origin + '/', directory: root };
}
//# sourceMappingURL=workbench.js.map