import { afterEach, describe, expect, it } from 'vitest'
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { campaign } from '../../src/campaign/index.js'
import { assemble } from '../../src/campaign/produce.js'
import { assessCapture } from '../../src/campaign/readiness.js'
import { digestFile, inspect } from '../../src/campaign/review.js'
import { detectFfmpeg } from '../../src/media/ffmpeg.js'
import { TesseractOcrEngine } from '../../src/media/frame-secret-scan.js'
import type { HealthResult } from '../../src/contract/core-api.js'

const tmp: string[] = []
afterEach(async () => {
  for (const d of tmp.splice(0)) await rm(d, { recursive: true, force: true })
})
const clip = {
  id: 'first',
  message: 'Show the product',
  durationMs: 1000,
  input: 'clip.mp4',
  evidence: 'recorded',
}
describe('campaign controls', () => {
  it('distinguishes service health, launcher identity and permission requirements', () => {
    const health = {
      apiVersion: 2,
      windowServer: { connected: true },
      aquaSession: true,
      permissions: [{ permission: 'screen-recording', state: 'granted' }],
    } as HealthResult
    expect(assessCapture(health, 'https://example.org')).toMatchObject({ ready: true, scope: 'service-only' })
    expect(assessCapture(health, 'Safari').ready).toBe(false)
    expect(assessCapture(health, 'Safari', false, true).ready).toBe(true)
    expect(assessCapture(health, 'Safari', true, true).ready).toBe(false)
    expect(assessCapture({ ...health, permissions: [] }, 'Safari', false, true).ready).toBe(false)
  })
  it('keeps uncertain beats wide, respects reduced motion and rejects overlaps', () => {
    const first = { startMs: 0, endMs: 500, cx: 0.2, cy: 0.3, confidence: 0.5 }
    const focus = [first, { ...first, startMs: 500, endMs: 1000, confidence: 1 }]
    const input = { title: 'Focus', segments: [{ ...clip, focus }], preview: true }
    const a = assemble(input)
    expect(a.notes).toHaveLength(1)
    const s = a.story.scenes[0].source
    if (s.kind !== 'capture') throw Error('Missing capture')
    expect(s.polish?.script.beats[0].zoom).toBeUndefined()
    expect(s.polish?.script.beats[1].zoom).toMatchObject({ cx: 0.2, cy: 0.3 })
    expect(assemble({ ...input, reducedMotion: true }).notes).toHaveLength(2)
    expect(() => assemble({ ...input, segments: [{ ...clip, focus: [first, first] }] })).toThrow('timing')
  })
})
const ocr = await new TesseractOcrEngine().available()
describe.skipIf(!detectFfmpeg() || !ocr)('real campaign export', () => {
  it('blocks flagged frames, rescans a masked copy, requires exact approval and protects edited files', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'spectra-approve-'))
    tmp.push(dir)
    const original = join(dir, 'render'),
      outDir = join(dir, 'masked'),
      root = join(dir, 'docs')
    const input = join(dir, 'fixture.png')
    await copyFile('tests/media/fixtures/secret-frame.png', input)
    await campaign('assemble', {
      title: 'Synthetic test',
      outDir: original,
      canvas: { width: 1310, height: 112 },
      fps: 10,
      segments: [
        { id: 'card', message: 'Sample', durationMs: 900, input, still: true },
        { id: 'flash', message: 'Brief', durationMs: 100, input, still: true },
      ],
    })
    const variants = {
      storyPath: join(original, 'story.json'),
      outDir: join(dir, 'variants'),
      preview: true,
      targets: [
        { channel: 'short-vertical', overrides: { card: { caption: 'New copy' } } },
        { channel: 'docs' },
      ],
    }
    expect(await campaign('variants', variants)).toMatchObject([
      {
        story: { canvas: { width: 1080, height: 1920 }, scenes: [{ caption: 'New copy' }, { id: 'flash' }] },
      },
      { story: { canvas: { width: 1920, height: 1080 } } },
    ])
    await expect(
      campaign('variants', { ...variants, targets: [{ channel: 'docs' }, { channel: 'docs' }] }),
    ).rejects.toThrow('Repeated channel')
    const before = await inspect(original)
    expect(before.scan.selection.indices).toEqual([0, 9])
    expect(before.scan.findings.length).toBeGreaterThan(0)
    const sign = { reviewer: 'Automated fixture', approve: true, claimsChecked: true, playbackChecked: true }
    await expect(
      campaign('decide', { ...sign, outDir: original, revision: before.revision }),
    ).rejects.toThrow('privacy')
    const mask = { x: 0, y: 0, width: 1310, height: 112, startMs: 0, endMs: 1000 }
    await campaign('redact', { outDir: original, destination: outDir, masks: [mask] })
    expect((await inspect(original)).revision).toBe(before.revision)
    const after = await inspect(outDir),
      revision = after.revision
    expect(after.issues).toEqual([])
    expect(after.scan.verdict).toBe('clean')
    await expect(campaign('scan', { outDir, fps: 0.01 })).rejects.toThrow()
    await expect(campaign('decide', { ...sign, outDir, revision, sceneId: 'card' })).rejects.toThrow(
      'whole export',
    )
    const placements = [{ asset: 'master.mp4', path: 'demo.mp4' }]
    await mkdir(root)
    const plan = { outDir, root, placements }
    expect(await campaign('sync', plan)).toMatchObject({ applied: false, plan: [{ status: 'create' }] })
    await expect(campaign('sync', { ...plan, revision, apply: true })).rejects.toThrow('approve')
    await expect(campaign('decide', { ...sign, outDir, revision: before.revision })).rejects.toThrow(
      'changed',
    )
    await expect(campaign('decide', { ...sign, outDir, revision, playbackChecked: false })).rejects.toThrow(
      'playback',
    )
    await campaign('decide', {
      outDir,
      revision,
      sceneId: 'card',
      comment: 'Review again',
      reviewer: 'Fixture',
    })
    expect(await campaign('decide', { ...sign, outDir, revision })).toMatchObject({ approved: true })
    expect(await campaign('sync', { ...plan, revision, apply: true })).toMatchObject({ applied: true })
    expect(await digestFile(join(root, 'demo.mp4'))).toBe(after.hashes['master.mp4'])
    await writeFile(join(root, 'demo.mp4'), 'edited')
    await expect(campaign('sync', { ...plan, revision, apply: true })).rejects.toThrow('Destination changed')
    expect(await readFile(join(root, 'demo.mp4'), 'utf8')).toBe('edited')
    const previousSha256 = await digestFile(join(root, 'demo.mp4'))
    // Valid destination, but its unique staging filename exceeds NAME_MAX.
    const replace = { ...placements[0], previousSha256 }
    await expect(
      campaign('sync', {
        ...plan,
        revision,
        apply: true,
        placements: [replace, { asset: 'poster.png', path: 'a'.repeat(230) + '.png' }],
      }),
    ).rejects.toMatchObject({ code: 'ENAMETOOLONG' })
    expect(await readFile(join(root, 'demo.mp4'), 'utf8')).toBe('edited')
    expect(await campaign('sync', { ...plan, revision, apply: true, placements: [replace] })).toMatchObject({
      applied: true,
      changes: [{ backup: expect.any(String) }],
    })
    await symlink(dir, join(root, 'escape'))
    await expect(
      campaign('sync', { ...plan, placements: [{ asset: 'master.mp4', path: 'escape/demo.mp4' }] }),
    ).rejects.toThrow('symbolic')
    const destination = join(dir, 'editor')
    await campaign('handoff', { outDir, destination, revision })
    expect(await digestFile(join(destination, 'iMovie Import', 'master.mp4'))).toEqual(
      after.hashes['master.mp4'],
    )
    await writeFile(input, 'source edited')
    expect((await inspect(outDir)).approved).toBe(false)
    await copyFile('tests/media/fixtures/secret-frame.png', input)
    await writeFile(join(outDir, 'captions.srt'), 'edited')
    expect((await inspect(outDir)).approved).toBe(false)
    await expect(campaign('handoff', { outDir, destination: join(dir, 'again'), revision })).rejects.toThrow(
      'Approve',
    )
  }, 60000)
})
