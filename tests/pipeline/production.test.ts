import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'
import { detectFfmpeg } from '../../src/media/ffmpeg.js'
import { ffmpeg } from '../../src/pipeline/story-process.js'
import { composeStory, getStoryStatus, stopStoryJobs } from '../../src/pipeline/story.js'
import { buildMixedAudioArgs } from '../../src/pipeline/polish.js'
import type { StoryInput } from '../../src/pipeline/story-schema.js'

const scan = vi.hoisted(() => vi.fn())
vi.mock('../../src/campaign/review.js', () => ({ scanMaster: scan }))
const dirs: string[] = []
afterEach(async () => { await stopStoryJobs(); await Promise.all(dirs.splice(0).map(p => rm(p, { recursive: true, force: true }))); scan.mockReset() })
const image = (r: number, g: number, b: number) => Buffer.concat([Buffer.from('P6\n80 60\n255\n'), Buffer.from(Array.from({ length: 80 * 60 }, () => [r, g, b]).flat())])
const readManifest = async (dir: string) => JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'))

describe.skipIf(!detectFfmpeg())('production render', () => {
  it('renders stills, reuses unchanged scenes, invalidates changed inputs and rejects corruption', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'spectra-production-')); dirs.push(dir)
    const paths = [0, 1, 2].map(i => join(dir, `${i}.ppm`))
    await Promise.all(paths.map((p, i) => writeFile(p, image(i * 60, 60, 120))))
    const story: StoryInput = { schemaVersion: 1, id: 'production', title: 'Production', fps: 10, canvas: { width: 160, height: 90 }, cache: true,
      scenes: paths.map((input, i) => ({ id: `scene${i}`, keyMessage: `Scene ${i}`, durationMs: 400, source: { kind: 'still', input, producer: 'fixture' } })) }
    scan.mockImplementation(async (out: string) => ({ verdict: 'clean', sha256: createHash('sha256').update(await readFile(join(out, 'master.mp4'))).digest('hex'), frameCount: 1, findings: [] }))
    const render = async (name: string) => { const out = join(dir, name); const result = await composeStory(story, out); return { result, manifest: await readManifest(out) } }
    const first = await render('first')
    expect(first.result.frames).toBe(12)
    expect(first.manifest.scenes.map((s: {cacheHit: boolean}) => s.cacheHit)).toEqual([false, false, false])
    expect(first.manifest.scenes.every((s: {letterboxed: boolean}) => s.letterboxed)).toBe(true)
    expect(first.manifest.review.privacyScan).toBe('clean')
    expect(first.manifest.review.scan.sha256).toBe(createHash('sha256').update(await readFile(first.result.outPath)).digest('hex'))
    const second = await render('second')
    expect(second.manifest.scenes.map((s: {cacheHit: boolean}) => s.cacheHit)).toEqual([true, true, true])
    await writeFile(paths[1], image(250, 50, 10))
    const third = await render('third')
    expect(third.manifest.scenes.map((s: {cacheHit: boolean}) => s.cacheHit)).toEqual([true, false, true])
    const cacheDir = join(dir, '.spectra-scene-cache')
    for (const key of await readdir(cacheDir)) await writeFile(join(cacheDir, key, 'scene.mp4'), 'corrupt')
    const fourth = await render('fourth')
    expect(fourth.manifest.scenes.map((s: {cacheHit: boolean}) => s.cacheHit)).toEqual([false, false, false])
    expect(fourth.result.frames).toBe(12)
  }, 120_000)

  it('preserves a successful render when the scanner throws without exposing its error', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'spectra-scan-')); dirs.push(dir)
    const input = join(dir, 'still.ppm'); await writeFile(input, image(0, 0, 0))
    scan.mockRejectedValue(new Error('private secret in scanner error'))
    const out = join(dir, 'out')
    await composeStory({ schemaVersion: 1, id: 'scan', title: 'Scan', fps: 10, canvas: { width: 160, height: 90 }, scenes: [{ id: 'a', keyMessage: 'A', durationMs: 300, source: { kind: 'still', input, producer: 'fixture' } }] }, out)
    const manifest = await readFile(join(out, 'manifest.json'), 'utf8')
    expect(JSON.parse(manifest).review.privacyScan).toBe('unavailable')
    expect(manifest).not.toContain('private secret')
    expect((await getStoryStatus(out)).status).toBe('completed')
  }, 30_000)

  it('does not follow a symlinked cache root and records an unavailable scanner', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'spectra-cache-link-')); dirs.push(dir)
    const external = await mkdtemp(join(tmpdir(), 'spectra-cache-outside-')); dirs.push(external)
    await symlink(external, join(dir, '.spectra-scene-cache'))
    const input = join(dir, 'still.ppm'); await writeFile(input, image(5, 10, 15))
    scan.mockResolvedValue({ verdict: 'unavailable', unscannedReason: 'OCR unavailable', frameCount: 0, findings: [] })
    const out = join(dir, 'out')
    await composeStory({ schemaVersion: 1, id: 'unavailable', title: 'Unavailable', cache: true, fps: 10, canvas: { width: 160, height: 90 }, scenes: [{ id: 'a', keyMessage: 'A', durationMs: 300, source: { kind: 'still', input, producer: 'fixture' } }] }, out)
    const manifest = await readManifest(out)
    expect(manifest.review.privacyScan).toBe('unavailable')
    expect(manifest.scenes[0].cacheHit).toBe(false)
    expect((await getStoryStatus(out)).status).toBe('completed')
    expect(await readdir(external)).toEqual([])
  }, 30_000)

  it('lowers music during narration and supports disabling ducking', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'spectra-duck-')); dirs.push(dir)
    const voice = join(dir, 'voice.wav'), music = join(dir, 'music.wav')
    await ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=1000:duration=1', '-af', 'volume=3', voice])
    await ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=200:duration=2', music])
    const level = async (duckMusic: boolean) => {
      const args = buildMixedAudioArgs({ base: { kind: 'voiceover', inputIndex: 0 }, music, sfx: [], nextInputIndex: 1, videoDurationSec: 2, duckMusic })
      const pcm = join(dir, `${duckMusic}.f32`)
      await ffmpeg(['-i', voice, ...args.inputArgs, '-filter_complex', `${args.filter};[aout]bandpass=f=200:width_type=h:width=60[filtered]`, '-map', '[filtered]', '-ac', '1', '-ar', '48000', '-f', 'f32le', pcm])
      const data = await readFile(pcm)
      expect(data.length).toBe(2 * 48000 * 4)
      const rms = (start: number, end: number) => {
        let sum = 0
        for (let i = start; i < end; i++) { const v = data.readFloatLE(i * 4); sum += v * v }
        return Math.sqrt(sum / (end - start))
      }
      return { speech: rms(12000,40000), after: rms(80000,92000), tail: rms(93600,96000) }
    }
    const on = await level(true), off = await level(false)
    expect(on.speech).toBeLessThan(off.speech * 0.5)
    expect(on.after).toBeGreaterThan(off.after * 0.95)
    expect(off.tail).toBeGreaterThan(0.08)
    expect(on.tail).toBeGreaterThan(off.tail * 0.95)
  }, 30_000)
})
