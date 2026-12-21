import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  CHANNEL_PROFILES,
  detectBrief,
  lintScript,
  resolveDirection,
  resolveDirectionFor,
  type Audience,
  type Channel,
  type Goal,
} from '../../src/direction/index.js'

describe('detectBrief', () => {
  it('reads audience, channel and goal out of a plain-language brief', () => {
    const brief = detectBrief({ text: 'Launch teaser for TikTok aimed at everyday people who want a fitness habit' })
    expect(brief.audience.value).toBe('consumer')
    expect(brief.channel.value).toBe('short-vertical')
    expect(brief.goal.value).toBe('awareness')
    expect(brief.needsConfirmation).toBe(false)
    expect(brief.channel.evidence).toContain('tiktok')
  })

  it('detects a developer tutorial', () => {
    const brief = detectBrief({ text: 'Getting started tutorial for developers using our CLI and SDK, for the docs site' })
    expect(brief.audience.value).toBe('developer')
    expect(brief.goal.value).toBe('onboarding')
  })

  it('detects an enterprise evaluation piece', () => {
    const brief = detectBrief({ text: 'Explainer for the CISO and procurement on the pricing page showing ROI and SOC 2 compliance' })
    expect(brief.audience.value).toBe('enterprise')
    expect(brief.channel.value).toBe('sales-deck')
    expect(brief.goal.value).toBe('evaluation')
  })

  it('lets explicit values win over text', () => {
    const brief = detectBrief({ text: 'tiktok for consumers', audience: 'developer', channel: 'docs', goal: 'retention' })
    expect(brief.audience).toMatchObject({ value: 'developer', source: 'explicit', confidence: 1 })
    expect(brief.channel.value).toBe('docs')
    expect(brief.goal.value).toBe('retention')
  })

  it('assumes, says so and asks when the brief carries no signal', () => {
    const brief = detectBrief({ text: 'make a video of the app' })
    expect(brief.audience.source).toBe('assumed')
    expect(brief.channel.source).toBe('assumed')
    expect(brief.goal.source).toBe('assumed')
    expect(brief.needsConfirmation).toBe(true)
    expect(brief.questions).toHaveLength(3)
  })

  it('chains defaults: audience sets the channel, channel sets the goal', () => {
    const brief = detectBrief({ text: 'something for shoppers' })
    expect(brief.audience.value).toBe('consumer')
    expect(brief.channel).toMatchObject({ value: 'app-store', source: 'assumed' })
    expect(brief.goal).toMatchObject({ value: 'conversion', source: 'assumed' })
  })

  it('flags a split brief as needing confirmation', () => {
    const brief = detectBrief({ text: 'for developers and for enterprise buyers', channel: 'linkedin', goal: 'awareness' })
    expect(brief.audience.confidence).toBeLessThan(0.6)
    expect(brief.needsConfirmation).toBe(true)
    expect(brief.questions).toHaveLength(1)
  })

  it('uses the capture platform only as a weak prior', () => {
    expect(detectBrief({ platform: 'terminal' }).audience.value).toBe('developer')
    expect(detectBrief({ platform: 'ios', text: 'for enterprise IT leaders' }).audience.value).toBe('enterprise')
  })

  it('does not match keywords inside other words', () => {
    // "ad" must not fire inside "roadmap"; "api" must not fire inside "rapid".
    const brief = detectBrief({ text: 'rapid roadmap' })
    expect(brief.audience.source).toBe('assumed')
    expect(brief.goal.source).toBe('assumed')
  })

  it('is deterministic', () => {
    const input = { text: 'LinkedIn launch video for founders' }
    expect(detectBrief(input)).toEqual(detectBrief(input))
  })
})

describe('resolveDirectionFor', () => {
  const audiences: Audience[] = ['developer', 'enterprise', 'investor', 'smb', 'consumer']
  const goals: Goal[] = ['awareness', 'evaluation', 'conversion', 'onboarding', 'retention']
  const channels = Object.keys(CHANNEL_PROFILES) as Channel[]

  it('returns a coherent profile for every audience x goal x channel', () => {
    for (const audience of audiences) for (const goal of goals) for (const channel of channels) {
      const p = resolveDirectionFor(audience, goal, channel)
      const c = CHANNEL_PROFILES[channel]
      expect(p.pacing.runtimeSec.min).toBeGreaterThanOrEqual(c.runtimeSec.min)
      expect(p.pacing.runtimeSec.max).toBeLessThanOrEqual(c.runtimeSec.max)
      expect(p.pacing.runtimeSec.min).toBeLessThan(p.pacing.runtimeSec.max)
      expect(p.pacing.beatSec.min).toBeLessThanOrEqual(p.pacing.beatSec.max)
      // A push-in and pull-out must fit inside the shortest allowed beat.
      expect(p.render.zoom.easeInMs + p.render.zoom.easeOutMs).toBeLessThanOrEqual(p.pacing.beatSec.max * 1000)
      expect(p.render.zoom.scale).toBeGreaterThan(1)
      expect(p.rationale.length).toBeGreaterThan(0)
    }
  })

  it('reproduces the existing pipeline zoom defaults at a YouTube demo pace', () => {
    const p = resolveDirectionFor('smb', 'evaluation', 'youtube-demo')
    expect(p.render.zoom).toEqual({ scale: 1.45, preMs: 300, postMs: 2500, easeInMs: 900, easeOutMs: 1000 })
    expect(p.render.introCardMs).toBe(1800)
    expect(p.render.fadeMs).toBe(250)
  })

  it('cuts fast, drops the intro card and goes vertical for consumer social', () => {
    const p = resolveDirectionFor('consumer', 'awareness', 'short-vertical')
    expect(p.render.canvas).toEqual({ width: 1080, height: 1920 })
    expect(p.render.style).toBe('warm')
    expect(p.render.introCardMs).toBe(0)
    expect(p.pacing.beatSec).toEqual({ min: 1, max: 2 })
    expect(p.pacing.hookDeadlineMs).toBe(3000)
    expect(p.render.zoom.easeInMs).toBeLessThan(400)
    expect(p.text.bottomSafePx).toBe(400)
  })

  it('keeps a developer audience off the hype end of a social channel', () => {
    const dev = resolveDirectionFor('developer', 'awareness', 'linkedin')
    const consumer = resolveDirectionFor('consumer', 'awareness', 'linkedin')
    expect(dev.pacing.beatSec.min).toBeGreaterThan(consumer.pacing.beatSec.min)
    expect(dev.render.style).toBe('cool')
    expect(dev.render.spotlight).toBe('off')
  })

  it('gives enterprise the bold spotlight look and a slow edit', () => {
    const p = resolveDirectionFor('enterprise', 'evaluation', 'sales-deck')
    expect(p.render).toMatchObject({ style: 'bold', spotlight: 'auto' })
    expect(p.editSchool).toBe('breathe')
  })

  it('turns text and spotlight off for the App Store and caps fps at 30', () => {
    const p = resolveDirectionFor('enterprise', 'conversion', 'app-store')
    expect(p.text.allowed).toBe(false)
    expect(p.render.spotlight).toBe('off')
    expect(p.render.fps).toBe(30)
    expect(p.pacing.runtimeSec.max).toBeLessThanOrEqual(30)
  })

  it('names which values are judgment calls', () => {
    const p = resolveDirectionFor('developer', 'onboarding', 'docs')
    expect(p.heuristics).toContain('render.zoom')
    expect(p.heuristics).toContain('channel.runtimeSec')
  })
})

describe('profiles stay in step with the reference cards', () => {
  const read = (path: string): string => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

  it('matches pacing.md cut rates', () => {
    const pacing = read('skills/video-design/references/pacing.md')
    expect(pacing).toContain('| TikTok/Reels/Shorts | 30–60')
    expect(CHANNEL_PROFILES['short-vertical'].cutsPerMin).toEqual({ min: 30, max: 60 })
    expect(pacing).toContain('| LinkedIn feed | 15–30')
    expect(CHANNEL_PROFILES.linkedin.cutsPerMin).toEqual({ min: 15, max: 30 })
    expect(pacing).toContain('| YouTube product demo | 8–15')
    expect(CHANNEL_PROFILES['youtube-demo'].cutsPerMin).toEqual({ min: 8, max: 15 })
    expect(pacing).toContain('| YouTube tutorial (long) | 6–12')
    expect(CHANNEL_PROFILES['youtube-tutorial'].cutsPerMin).toEqual({ min: 6, max: 12 })
    expect(pacing).toContain('| Social ad (paid) | 20–40')
    expect(CHANNEL_PROFILES['paid-social'].cutsPerMin).toEqual({ min: 20, max: 40 })
  })

  it('matches the channel quick reference in video-design', () => {
    const skill = read('skills/video-design/SKILL.md')
    expect(skill).toContain('| TikTok/Reels | 64px | 30–60/min | 8 | 150–175 WPM')
    expect(CHANNEL_PROFILES['short-vertical']).toMatchObject({ minFontPx: 64, maxWordsPerFrame: 8, voiceoverWpm: { min: 150, max: 175 } })
    expect(skill).toContain('| Product Hunt | 56px | 15–25/min | 12 | 150–170 WPM')
    expect(CHANNEL_PROFILES['product-hunt']).toMatchObject({ minFontPx: 56, maxWordsPerFrame: 12 })
    expect(skill).toContain('| Website hero | 48px (desktop) | 6–12/min | 15 | 130–150 WPM')
    expect(CHANNEL_PROFILES['website-hero']).toMatchObject({ minFontPx: 48, maxWordsPerFrame: 15 })
    expect(skill).toContain('| App Store preview | no text allowed')
    expect(CHANNEL_PROFILES['app-store'].textAllowed).toBe(false)
  })

  it('matches the audience to style table', () => {
    const map = read('skills/product-marketing/references/spectra-production-map.md')
    expect(map).toContain('| Developer / technical | `cool` | off')
    expect(map).toContain('| Consumer | `warm`')
    expect(map).toContain('| Enterprise / investor / hero | `bold` | auto')
  })
})

describe('lintScript', () => {
  const social = resolveDirectionFor('consumer', 'conversion', 'short-vertical')
  const beat = (id: string, startMs: number, endMs: number, stepText?: string) => ({ id, startMs, endMs, stepText })

  it('passes a script paced for the channel', () => {
    const beats = Array.from({ length: 16 }, (_, i) => beat(`b${i}`, i * 1500, (i + 1) * 1500, i % 2 ? 'Tap once' : undefined))
    expect(lintScript({ beats, finalCaption: 'Get the app' }, social)).toEqual([])
  })

  it('reports a beat that is too long for the channel, with the measured value', () => {
    const beats = [beat('a', 0, 1500), beat('slow', 1500, 9500), ...Array.from({ length: 10 }, (_, i) => beat(`c${i}`, 9500 + i * 1500, 11000 + i * 1500))]
    const findings = lintScript({ beats, finalCaption: 'Get the app' }, social)
    expect(findings).toEqual([expect.objectContaining({ rule: 'beat-length', beatId: 'slow', measured: 8 })])
  })

  it('reports text that cannot be read in its beat', () => {
    const text = 'Automatically syncs every device' // 32 chars -> 2462ms
    const beats = Array.from({ length: 16 }, (_, i) => beat(`b${i}`, i * 1500, (i + 1) * 1500, i === 3 ? text : undefined))
    const findings = lintScript({ beats, finalCaption: 'Get the app' }, social)
    expect(findings).toEqual([expect.objectContaining({ rule: 'reading-time', beatId: 'b3', measured: 1500, expected: '>= 2462ms' })])
  })

  it('reports too many words on screen', () => {
    const profile = resolveDirectionFor('consumer', 'conversion', 'product-hunt')
    const text = 'one two three four five six seven eight nine ten eleven twelve thirteen'
    const beats = Array.from({ length: 12 }, (_, i) => beat(`b${i}`, i * 3000, (i + 1) * 3000, i === 2 ? text : undefined))
    const rules = lintScript({ beats, finalCaption: 'Try it' }, profile).map((f) => f.rule)
    expect(rules).toContain('words-per-frame')
  })

  it('reports a late hook as an error', () => {
    const beats = Array.from({ length: 12 }, (_, i) => beat(`b${i}`, 4000 + i * 1500, 5500 + i * 1500))
    const findings = lintScript({ beats, finalCaption: 'Get the app' }, social)
    expect(findings[0]).toMatchObject({ rule: 'hook-late', severity: 'error', measured: 4000 })
  })

  it('requires a call to action for a conversion video', () => {
    const beats = Array.from({ length: 16 }, (_, i) => beat(`b${i}`, i * 1500, (i + 1) * 1500))
    expect(lintScript({ beats }, social).map((f) => f.rule)).toEqual(['missing-cta'])
  })

  it('rejects any added text for the App Store', () => {
    const store = resolveDirectionFor('consumer', 'conversion', 'app-store')
    const beats = [beat('a', 0, 6000, 'Track your run'), beat('b', 6000, 12000), beat('c', 12000, 18000)]
    const findings = lintScript({ beats, finalCaption: 'Download now' }, store)
    expect(findings.filter((f) => f.rule === 'text-not-allowed')).toHaveLength(2)
    expect(findings.every((f) => f.rule === 'text-not-allowed')).toBe(true)
  })

  it('reports runtime outside the target and a wrong-shaped canvas', () => {
    const beats = [beat('a', 0, 1500), beat('b', 1500, 3000)]
    const rules = lintScript({ beats, finalCaption: 'Go' }, social, { canvas: { width: 1920, height: 1080 } }).map((f) => f.rule)
    expect(rules).toContain('runtime')
    expect(rules).toContain('canvas-mismatch')
  })

  it('reports a long stretch with no visual change in long-form content', () => {
    const demo = resolveDirectionFor('developer', 'evaluation', 'youtube-demo')
    const beats = Array.from({ length: 40 }, (_, i) => ({ id: `b${i}`, startMs: i * 6000, endMs: (i + 1) * 6000, zoom: i === 0 || i >= 12 ? { cx: 0.5, cy: 0.5, scale: 1.4 } : undefined }))
    const findings = lintScript({ beats, finalCaption: 'Read the docs' }, demo)
    expect(findings).toEqual([expect.objectContaining({ rule: 'pattern-interrupt', beatId: 'b0', measured: 72 })])
  })

  it('returns only shape findings for an empty script', () => {
    expect(lintScript({ beats: [] }, social)).toEqual([])
  })
})

describe('resolveDirection', () => {
  it('goes from a sentence to a renderable profile', () => {
    const { brief, profile } = resolveDirection({ text: 'Product Hunt launch video for indie founders' })
    expect(brief.channel.value).toBe('product-hunt')
    expect(profile.render.canvas).toEqual({ width: 1080, height: 1080 })
    expect(profile.schema).toBe('spectra.direction/v1')
  })
})
