// Real-media regression: both independently timed capture tracks must be audible
// in one playback track, and audio mixing must preserve the original video.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { describe, it, expect } from 'vitest'

const canRun = process.platform === 'darwin'
  && spawnSync('which', ['swiftc']).status === 0
  && spawnSync('which', ['ffmpeg']).status === 0

describe.skipIf(!canRun)('native microphone/system audio mix', () => {
  it('mixes both sources, preserves their offsets, and copies video without encoding', () => {
    const dir = mkdtempSync(join(tmpdir(), 'spectra-mic-mix-'))
    const binary = join(dir, 'mix-test')
    const media = join(dir, 'two-audio.mp4')
    const ffmpeg = (args: string[]) => execFileSync('ffmpeg', ['-v', 'error', ...args], { maxBuffer: 4 * 1024 * 1024 })
    try {
      const sourceDir = resolve('native/swift')
      const sources = readdirSync(sourceDir).filter((file) => file.endsWith('.swift') && file !== 'main.swift').map((file) => join(sourceDir, file))
      execFileSync('swiftc', ['-parse-as-library', ...sources, resolve('tests/native/fixtures/microphone-mix.swift'),
        ...['Foundation', 'ApplicationServices', 'AppKit', 'CoreGraphics', 'Vision', 'ScreenCaptureKit', 'AVFoundation', 'CoreMedia', 'CoreVideo'].flatMap((name) => ['-framework', name]),
        '-o', binary], { stdio: 'pipe', timeout: 60_000 })
      ffmpeg(['-y', '-f', 'lavfi', '-i', 'color=c=blue:s=320x240:r=30:d=2',
        '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2',
        '-itsoffset', '0.5', '-f', 'lavfi', '-i', 'sine=frequency=880:duration=1.5',
        '-map', '0:v', '-map', '1:a', '-map', '2:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', media])
      const videoHash = () => ffmpeg(['-i', media, '-map', '0:v', '-c', 'copy', '-f', 'hash', '-']).toString()
      const originalVideo = videoHash()
      execFileSync(binary, [media], { timeout: 30_000 })
      expect(videoHash()).toBe(originalVideo)
      const streams = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'json', media], { encoding: 'utf8' })).streams
      expect(streams.filter((stream: { codec_type: string }) => stream.codec_type === 'audio')).toHaveLength(1)
      const pcm = ffmpeg(['-i', media, '-vn', '-ac', '1', '-ar', '48000', '-f', 's16le', '-'])
      const amplitude = (frequency: number, start: number, end: number) => {
        let real = 0, imaginary = 0
        const first = Math.round(start * 48000), last = Math.round(end * 48000)
        for (let index = first; index < last; index++) {
          const sample = pcm.readInt16LE(index * 2)
          const phase = 2 * Math.PI * frequency * index / 48000
          real += sample * Math.cos(phase)
          imaginary += sample * Math.sin(phase)
        }
        return 2 * Math.hypot(real, imaginary) / (last - first)
      }
      expect(amplitude(440, 0.1, 0.4)).toBeGreaterThan(500)
      expect(amplitude(880, 0.1, 0.4)).toBeLessThan(30)
      expect(amplitude(440, 1, 1.5)).toBeGreaterThan(500)
      expect(amplitude(880, 1, 1.5)).toBeGreaterThan(500)
      // A missing requested source must fail without destroying the original take.
      const incomplete = join(dir, 'missing-microphone.mp4')
      ffmpeg(['-y', '-i', media, '-map', '0:v', '-map', '0:a', '-c', 'copy', incomplete])
      const originalBytes = readFileSync(incomplete)
      const failed = spawnSync(binary, [incomplete], { timeout: 30_000, encoding: 'utf8' })
      expect(failed.status).toBe(1)
      expect(failed.stderr).toContain('Expected system and microphone audio tracks')
      expect(readFileSync(incomplete)).toEqual(originalBytes)
      // A silent app can emit no system-audio samples. When capture has proved
      // microphone samples exist, its single audio track is already playable.
      execFileSync(binary, [incomplete, 'microphone-confirmed'], { timeout: 30_000 })
      expect(readFileSync(incomplete)).toEqual(originalBytes)
    } finally { rmSync(dir, { recursive: true, force: true }) }
  }, 90_000)
})
