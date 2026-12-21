import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { DemoSchema, handleDemo } from '../../src/mcp/tools/demo.js'
import { spectraDemoInputShape } from '../../src/mcp/server.js'
import { mapToolCall } from '../../src/mcp/forward.js'
import { timedZoomFilter } from '../../src/pipeline/zoom-render.js'

describe('spectra_demo action=direct', () => {
  const payload = {
    action: 'direct',
    direction: { text: 'LinkedIn launch video for developers' },
    script: { beats: [{ id: 'a', startMs: 5000, endMs: 20000, stepText: 'Install the CLI' }] },
  }

  it('passes the flat MCP shape, the daemon schema and the forwarder', () => {
    expect(z.object(spectraDemoInputShape).parse(payload).action).toBe('direct')
    expect(DemoSchema.parse(payload).action).toBe('direct')
    expect(mapToolCall('spectra_demo', payload)).toMatchObject({ operation: 'demo', params: { action: 'direct' } })
  })

  it('returns the brief, the profile and script findings without rendering', async () => {
    const result = await handleDemo(payload) as {
      brief: { audience: { value: string }; channel: { value: string }; goal: { value: string } }
      profile: { render: { canvas: { width: number; height: number }; style: string } }
      findings: Array<{ rule: string }>
    }
    expect(result.brief.audience.value).toBe('developer')
    expect(result.brief.channel.value).toBe('linkedin')
    expect(result.brief.goal.value).toBe('awareness')
    expect(result.profile.render).toMatchObject({ canvas: { width: 1080, height: 1080 }, style: 'cool' })
    expect(result.findings.map((f) => f.rule)).toEqual(expect.arrayContaining(['hook-late', 'beat-length']))
  })

  it('accepts a direction on polish-script and rejects an unknown audience', () => {
    const base = { action: 'polish-script', input: '/tmp/in.mp4', out: '/tmp/out.mp4', script: { beats: [] } }
    expect(DemoSchema.safeParse({ ...base, direction: { audience: 'consumer', channel: 'short-vertical' } }).success).toBe(true)
    expect(DemoSchema.safeParse({ ...base, direction: { audience: 'martians' } }).success).toBe(false)
  })
})

describe('timedZoomFilter easing', () => {
  const windows = [{ startMs: 0, endMs: 1500, cx: 0.5, cy: 0.5, scale: 1.6 }]

  it('is unchanged when no easing is passed', () => {
    expect(timedZoomFilter(windows, 3000, 1440, 900, 1920, 1080, 30)).toBe(timedZoomFilter(windows, 3000, 1440, 900, 1920, 1080, 30, {}))
  })

  it('uses a direction easing so a push-in settles inside a short beat', () => {
    const fast = timedZoomFilter(windows, 3000, 1440, 900, 1920, 1080, 30, { easeInMs: 248, easeOutMs: 278 })
    expect(fast).toContain('/248)')
    expect(fast).not.toBe(timedZoomFilter(windows, 3000, 1440, 900, 1920, 1080, 30))
  })
})
