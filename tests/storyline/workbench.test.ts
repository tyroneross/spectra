import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { get as httpGet } from 'node:http'
import { narrativeSchema, narrativeMarkdown, narrativeText, startStorylineWorkbench } from '../../src/storyline/workbench.js'

const directories: string[] = []
const servers: Awaited<ReturnType<typeof startStorylineWorkbench>>[] = []
async function fixture(narrative?: unknown) {
  const root = await mkdtemp(join(tmpdir(), 'spectra-storyline-'))
  directories.push(root)
  if (narrative !== undefined) await writeFile(join(root, 'narrative.json'), JSON.stringify(narrative))
  const workbench = await startStorylineWorkbench(root)
  servers.push(workbench)
  const api = workbench.url + 'api/narrative'
  const get = async () => (await fetch(api)).json()
  const put = (value: unknown, revision: string, origin = new URL(api).origin) => fetch(api, {
    method: 'PUT', headers: { 'Content-Type': 'application/json', 'If-Match': revision, Origin: origin },
    body: JSON.stringify(value),
  })
  return { root, workbench, api, get, put }
}
const beat = { id: 'first', role: 'Problem', time: '', message: 'A real campaign message', description: 'Show the problem', purpose: 'Establish relevance', claimIds: ['c1'] }
const narrative = { schemaVersion: 1, campaign: 'custom-product', title: 'A custom storyline', beats: [beat], customEvidence: { c1: 'source' } }
afterEach(async () => {
  await Promise.all(servers.splice(0).map(({ server }) => new Promise<void>((done, reject) => {
    server.close(error => error ? reject(error) : done()); server.closeAllConnections()
  })))
  await Promise.all(directories.splice(0).map(root => rm(root, { recursive: true, force: true })))
})

describe('default storyline workbench', () => {
  it('opens a new campaign empty without creating narrative files', async () => {
    const f = await fixture()
    const initial = await f.get()
    expect(initial.narrative.beats).toEqual([])
    expect(initial.narrative.title).toBe('Untitled storyline')
    await expect(readFile(join(f.root, 'narrative.json'))).rejects.toMatchObject({ code: 'ENOENT' })
    const page = await fetch(f.workbench.url)
    const html = await page.text()
    expect(html).toContain('Spectra Storyline Workbench')
    expect(html).not.toMatch(/Easy Terminal|RossLabs|easy-terminal/)
    expect(page.headers.get('content-security-policy')).toContain("connect-src 'self'")
  })

  it('preserves campaign content and extra metadata through save and reload', async () => {
    const f = await fixture(narrative)
    const initial = await f.get()
    const updated = { ...initial.narrative, title: 'Revised story', beats: [{ ...beat, message: 'Revised message' }] }
    const response = await f.put(updated, initial.revision)
    expect(response.status).toBe(200)
    const saved = await response.json()
    expect(saved.narrative.customEvidence).toEqual(narrative.customEvidence)
    expect(saved.narrative.beats[0].claimIds).toEqual(['c1'])
    expect(saved.narrative.savedAt).toMatch(/^\d{4}-/)
    expect((await f.get()).narrative).toEqual(saved.narrative)
    expect(JSON.parse(await readFile(join(f.root, 'narrative.json'), 'utf8'))).toEqual(saved.narrative)
    expect(await readFile(join(f.root, 'narrative.md'), 'utf8')).toContain('Problem — Revised message')
  })

  it('rejects stale concurrent saves and edits made externally', async () => {
    const f = await fixture(narrative), initial = await f.get()
    const responses = await Promise.all([f.put(narrative, initial.revision), f.put({ ...narrative, title: 'Other tab' }, initial.revision)])
    expect(responses.map(response => response.status).sort()).toEqual([200, 409])
    const current = await f.get()
    await writeFile(join(f.root, 'narrative.json'), JSON.stringify({ ...narrative, title: 'External edit' }))
    expect((await f.put(narrative, current.revision)).status).toBe(409)
    expect((await f.get()).narrative.title).toBe('External edit')
  })

  it('coordinates separate workbench instances editing the same campaign', async () => {
    const f = await fixture(narrative), initial = await f.get()
    const other = await startStorylineWorkbench(f.root); servers.push(other)
    const second = () => fetch(other.url + 'api/narrative', {
      method: 'PUT', headers: { Origin: new URL(other.url).origin, 'Content-Type': 'application/json', 'If-Match': initial.revision },
      body: JSON.stringify({ ...narrative, title: 'Other workbench' }),
    })
    const responses = await Promise.all([f.put(narrative, initial.revision), second()])
    expect(responses.map(response => response.status).sort()).toEqual([200, 409])
    await expect(readFile(join(f.root, '.narrative-save.lock'))).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('rejects invalid beats without changing the campaign', async () => {
    const f = await fixture(narrative), initial = await f.get()
    for (const beats of [[beat, beat], [{ ...beat, message: ' ' }], [{ ...beat, id: '' }]]) {
      expect((await f.put({ ...narrative, beats }, initial.revision)).status).toBe(400)
    }
    expect((await f.get()).revision).toBe(initial.revision)
    expect(narrativeSchema.safeParse({ ...narrative, beats: [] }).success).toBe(true)
  })

  it('blocks cross-origin, unversioned, non-JSON and oversized writes', async () => {
    const f = await fixture(narrative), initial = await f.get()
    expect((await f.put(narrative, initial.revision, 'https://other.example')).status).toBe(403)
    expect((await f.put(narrative, '')).status).toBe(409)
    expect((await fetch(f.api, { method: 'PUT', headers: { Origin: new URL(f.api).origin }, body: JSON.stringify(narrative) })).status).toBe(415)
    expect((await f.put({ ...narrative, extra: 'x'.repeat(256 * 1024) }, initial.revision)).status).toBe(413)
    expect((await f.get()).revision).toBe(initial.revision)
  })

  it('serves no arbitrary campaign files and rejects an unexpected host', async () => {
    const f = await fixture(narrative)
    await writeFile(join(f.root, 'private.md'), 'private material')
    expect((await fetch(f.workbench.url + 'private.md')).status).toBe(404)
    const status = await new Promise<number | undefined>((done, reject) => {
      httpGet(f.api, { headers: { Host: 'other.example' } }, response => { response.resume(); done(response.statusCode) }).on('error', reject)
    })
    expect(status).toBe(403)
  })

  it('reports a Markdown failure separately from a successful JSON save', async () => {
    const f = await fixture(narrative), initial = await f.get()
    const { mkdir } = await import('node:fs/promises')
    await mkdir(join(f.root, 'narrative.md'))
    const response = await f.put(narrative, initial.revision)
    expect(response.status).toBe(200)
    expect((await response.json()).warning).toMatch(/JSON saved; Markdown/)
    expect((await f.get()).narrative.savedAt).toBeTruthy()
  })

  it('refuses to open invalid or symlinked source files', async () => {
    const root = await mkdtemp(join(tmpdir(), 'spectra-storyline-bad-')); directories.push(root)
    await writeFile(join(root, 'narrative.json'), 'invalid JSON')
    await expect(startStorylineWorkbench(root)).rejects.toThrow()
    expect(await readFile(join(root, 'narrative.json'), 'utf8')).toBe('invalid JSON')
    await rm(join(root, 'narrative.json'))
    await writeFile(join(root, 'other.json'), JSON.stringify(narrative))
    await symlink(join(root, 'other.json'), join(root, 'narrative.json'))
    await expect(startStorylineWorkbench(root)).rejects.toThrow()
  })
  it('saves essays as editable JSON, Markdown and plain text without video labels', async () => {
    const f = await fixture(narrative), initial = await f.get()
    const essay = { ...narrative, outputFormat: 'essay', draft: 'An opening paragraph.\n\nA complete second paragraph.' }
    const response = await f.put(essay, initial.revision)
    expect(response.status).toBe(200)
    expect((await f.get()).narrative.draft).toBe(essay.draft)
    expect(await readFile(join(f.root, 'narrative.md'), 'utf8')).toBe('# ' + narrative.title + '\n\n' + essay.draft + '\n')
    expect(await readFile(join(f.root, 'narrative.txt'), 'utf8')).toBe(narrative.title + '\n\n' + essay.draft + '\n')
  })
  it('keeps video output compatible and treats an intentionally empty writing draft as empty', () => {
    expect(narrativeMarkdown(narrative)).toContain('Viewer sees:')
    expect(narrativeMarkdown({ ...narrative, outputFormat: 'text', draft: '' })).not.toContain('Viewer sees:')
    expect(narrativeText({ ...narrative, outputFormat: 'text', draft: '' })).toBe(narrative.title + '\n\n\n')
    expect(narrativeSchema.safeParse({ ...narrative, outputFormat: 'other' }).success).toBe(false)
  })

  it('round trips page structure, retains prose and exports nested headings', async () => {
    const f = await fixture(narrative), initial = await f.get()
    const pages = [{ id: 'about-page', title: 'About', sections: [
      { id: 'work', level: 2, heading: 'Current work', body: 'An authored paragraph.' },
      { id: 'ai-section', level: 3, heading: 'AI infrastructure', body: 'Supporting detail.' },
    ] }]
    const value = { ...narrative, outputFormat: 'page', draft: 'Original prose stays available.', pages }
    expect((await f.put(value, initial.revision)).status).toBe(200)
    expect((await f.get()).narrative.pages).toEqual(pages)
    expect((await f.get()).narrative.draft).toBe(value.draft)
    expect(await readFile(join(f.root, 'narrative.md'), 'utf8')).toBe('# About\n\n## Current work\n\nAn authored paragraph.\n\n### AI infrastructure\n\nSupporting detail.\n')
    expect(await readFile(join(f.root, 'narrative.txt'), 'utf8')).toContain('Supporting detail.')
    const module = await fetch(f.workbench.url + 'page-editor.mjs')
    expect(module.status).toBe(200); expect(await module.text()).toContain('createPageEditor')
    const loaded = await f.get()
    const invalid = structuredClone(value); invalid.pages[0].sections[0].level = 4
    expect((await f.put(invalid, loaded.revision)).status).toBe(400)
    expect((await f.get()).revision).toBe(loaded.revision)
  })

})
