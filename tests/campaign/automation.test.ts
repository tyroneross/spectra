import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer, type Server } from 'node:http'
import { execFileSync } from 'node:child_process'
import { automation } from '../../src/campaign/automation.js'
import { findChrome } from '../../src/cdp/browser.js'

const roots: string[] = [],
  servers: Server[] = []
async function project() {
  const cwd = await mkdtemp(join(tmpdir(), 'spectra-campaign-test-'))
  roots.push(cwd)
  return cwd
}
async function index(cwd: string, captures: unknown[]) {
  const dir = join(cwd, '.spectra', 'library')
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'index.json'), JSON.stringify({ version: 1, captures }))
}
const entry = (id: string, feature = 'onboarding') => ({
  id,
  created_at: '2026-01-01T00:00:00Z',
  type: 'screenshot',
  format: 'png',
  size_bytes: 1,
  source: 'external',
  platform: 'web',
  feature,
})
afterEach(async () => {
  for (const s of servers.splice(0)) await new Promise<void>((r) => s.close(() => r()))
  for (const d of roots.splice(0)) await rm(d, { recursive: true, force: true })
})

describe('campaign automation', () => {
  it('compiles bindings by beat ID, reports missing files and refuses stale or existing output', async () => {
    const cwd = await project(),
      narrativePath = join(cwd, 'narrative.json'),
      productionPath = join(cwd, 'production.json'),
      outputPath = join(cwd, 'story.json'),
      clip = join(cwd, 'clip.mp4')
    await writeFile(clip, 'test')
    const narrative = {
      schemaVersion: 1,
      campaign: 'campaign',
      title: 'Story',
      beats: [
        { id: 'b', role: '', time: '2s', message: 'Second', description: '', purpose: '' },
        { id: 'a', role: '', time: '1s', message: 'First', description: '', purpose: '' },
      ],
    }
    await writeFile(narrativePath, JSON.stringify(narrative))
    await writeFile(
      productionPath,
      JSON.stringify({
        canvas: { width: 1280, height: 720 },
        bindings: {
          a: {
            source: { kind: 'media', input: clip, producer: 'Test' },
            overrides: { caption: 'Authored caption' },
          },
          b: { source: { kind: 'media', input: clip, producer: 'Test' } },
        },
      }),
    )
    const preview: any = await automation('compile', { cwd, narrativePath, productionPath })
    expect(preview.valid).toBe(true)
    expect(preview.story.scenes.map((s: any) => s.id)).toEqual(['b', 'a'])
    expect(preview.story.scenes[1].caption).toBe('Authored caption')
    await expect(
      automation('compile', {
        cwd,
        narrativePath,
        productionPath,
        outputPath,
        write: true,
        expectedRevision: 'stale',
      }),
    ).rejects.toThrow('revision')
    await writeFile(clip, 'changed')
    await expect(
      automation('compile', {
        cwd,
        narrativePath,
        productionPath,
        outputPath,
        write: true,
        expectedRevision: preview.revision,
        expectedProductionRevision: preview.productionRevision,
        expectedSourceRevision: preview.sourceRevision,
      }),
    ).rejects.toThrow('Source revision')
    await writeFile(clip, 'test')
    await automation('compile', {
      cwd,
      narrativePath,
      productionPath,
      outputPath,
      write: true,
      expectedRevision: preview.revision,
      expectedProductionRevision: preview.productionRevision,
      expectedSourceRevision: preview.sourceRevision,
    })
    await expect(
      automation('compile', {
        cwd,
        narrativePath,
        productionPath,
        outputPath,
        write: true,
        expectedRevision: preview.revision,
        expectedProductionRevision: preview.productionRevision,
        expectedSourceRevision: preview.sourceRevision,
      }),
    ).rejects.toMatchObject({ code: 'EEXIST' })
    await rm(clip)
    const missing: any = await automation('compile', { cwd, narrativePath, productionPath })
    expect(missing.valid).toBe(false)
    expect(missing.errors.some((e: any) => e.beatId === 'a' && /missing/.test(e.message))).toBe(true)
  })
  it('scopes suggestions to the local library and reports unavailable freshness', async () => {
    const cwd = await project()
    await index(cwd, [entry('cap_one'), entry('cap_two', 'other')])
    const folder = join(cwd, '.spectra', 'library', 'media', 'cap_one')
    await mkdir(folder, { recursive: true })
    await writeFile(join(folder, 'original.png'), 'x')
    const result: any = await automation('suggest', {
      cwd,
      beats: [
        { id: 'b', feature: 'onboarding' },
        { id: 'empty', feature: 'missing' },
      ],
    })
    expect(result[0].candidates.map((c: any) => c.assetId)).toEqual(['cap_one'])
    expect(result[0].candidates[0].freshness).toBe('unknown')
    expect(result[1].candidates).toEqual([])
  })
  it('marks mapped changes possibly stale and missing commits unknown', async () => {
    const cwd = await project()
    execFileSync('git', ['init', '-q'], { cwd })
    execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd })
    execFileSync('git', ['config', 'user.name', 'Test'], { cwd })
    await writeFile(join(cwd, 'screen.ts'), 'one')
    execFileSync('git', ['add', 'screen.ts'], { cwd })
    execFileSync('git', ['commit', '-qm', 'initial'], { cwd })
    const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim()
    await index(cwd, [
      { ...entry('cap_one'), git_commit: commit },
      entry('cap_two'),
      { ...entry('cap_three'), git_commit: commit },
    ])
    const recipe = {
      url: 'http://localhost:3000/',
      viewport: { width: 800, height: 600 },
      landmarks: ['Hello'],
      sourcePaths: ['screen.ts'],
    }
    await automation('recipe', { cwd, assetId: 'cap_one', recipe })
    await automation('recipe', { cwd, assetId: 'cap_two', recipe })
    await automation('recipe', {
      cwd,
      assetId: 'cap_three',
      recipe: { ...recipe, sourcePaths: ['missing.ts'] },
    })
    let result: any = await automation('freshness', { cwd })
    expect(result.map((x: any) => x.status)).toEqual(['current', 'unknown', 'unknown'])
    await writeFile(join(cwd, 'screen.ts'), 'two')
    result = await automation('freshness', { cwd })
    expect(result[0].status).toBe('possibly-stale')
  })
  it.skipIf(!findChrome())(
    'replays a local web fixture, preserves original, and stops on missing landmark',
    async () => {
      const cwd = await project()
      let label = 'Hello world'
      const server = createServer((_req, res) => {
        res.setHeader('Content-Type', 'text/html')
        res.end(`<html><body><h1>${label}</h1></body></html>`)
      })
      servers.push(server)
      await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
      const port = (server.address() as { port: number }).port
      // Create a valid baseline through the same CDP capture path.
      const { replay } = await import('../../src/campaign/recipes.js')
      const recipe = {
        url: `http://127.0.0.1:${port}/`,
        viewport: { width: 800, height: 600 },
        landmarks: ['Hello'],
        steps: [{ selector: 'h1' }],
        masks: [],
        sourcePaths: [],
      }
      const initial = await replay(recipe),
        folder = join(cwd, '.spectra', 'library', 'media', 'cap_one')
      await mkdir(folder, { recursive: true })
      await writeFile(join(folder, 'original.png'), initial.png)
      await index(cwd, [entry('cap_one')])
      await automation('recipe', { cwd, assetId: 'cap_one', recipe })
      label = 'Hello changed world'
      const result: any = await automation('recapture', { cwd, assetId: 'cap_one' })
      expect(result.visual.changed).toBe(true)
      expect(await readFile(join(folder, 'original.png'))).toEqual(initial.png)
      expect(result.assetId).not.toBe('cap_one')
      label = 'Goodbye<span hidden>Hello</span><script>const data="Hello"</script>'
      await expect(automation('recapture', { cwd, assetId: 'cap_one' })).rejects.toThrow('Missing landmark')
    },
    30000,
  )
})

it('binds three library stills, replaces one and keeps prior plans intact', async () => {
  const cwd = await project()
  const ids = ['one', 'two', 'three']
  const assets = [...ids, 'new'].map((id) => entry('cap_' + id))
  await index(cwd, assets)
  for (const { id } of assets) {
    const dir = join(cwd, '.spectra', 'library', 'media', id)
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'original.png'), id)
  }
  const base = { cwd, narrativePath: 'narrative.json' }
  await writeFile(
    join(cwd, base.narrativePath),
    JSON.stringify({
      schemaVersion: 1,
      campaign: 'test',
      title: 'Demo',
      beats: ids.map((id) => ({ id, time: '1s', message: id, role: '', description: '', purpose: '' })),
    }),
  )
  await automation('bind', {
    ...base,
    outputPath: 'v1.json',
    selections: Object.fromEntries(ids.map((id) => [id, 'cap_' + id])),
  })
  await automation('bind', {
    ...base,
    outputPath: 'v2.json',
    productionPath: 'v1.json',
    selections: { two: 'cap_new' },
  })
  const preview: any = await automation('compile', { ...base, productionPath: 'v2.json' })
  expect(preview.valid).toBe(true)
  expect(preview.story.scenes.map((s: any) => s.source.kind)).toEqual(['still', 'still', 'still'])
  expect(preview.story.scenes[1].source.input).toContain('cap_new')
  expect(JSON.parse(await readFile(join(cwd, 'v1.json'), 'utf8')).bindings.two.assetId).toBe('cap_two')
})
