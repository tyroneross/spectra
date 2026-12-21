import type { Audience, Channel, EditSchool, Goal, Range } from './types.js'

/**
 * Typed copies of the quick-reference tables. Source files are named on each
 * table; when a table changes there, change it here in the same commit
 * (tests/direction/profiles.test.ts pins the two together for the values the
 * markdown states as numbers).
 */

export interface ChannelProfile {
  label: string
  canvas: { width: number; height: number }
  fps: number
  runtimeSec: Range
  cutsPerMin: Range
  beatSec: Range
  editSchool: EditSchool
  hookDeadlineMs: number
  patternInterruptEverySec: number
  textAllowed: boolean
  maxWordsPerFrame: number
  minFontPx: number
  bottomSafePx: number
  burnedInCaptions: boolean
  voiceoverWpm: Range | null
  defaultGoal: Goal
  notes: string[]
  /** Fields in this row that are judgment calls, not stated in the reference tables. */
  heuristics: string[]
}

const SOCIAL_HOOK_MS = 3000 // pacing.md "3-second social rule"
const PATTERN_INTERRUPT_SEC = 40 // pacing.md "every 20-40s"; the upper bound is the limit

/**
 * Sources: skills/video-design/SKILL.md "Channel quick reference",
 * skills/video-design/references/pacing.md "Cut rate by channel",
 * skills/video-design/references/typography.md "Safe zones",
 * skills/product-marketing/references/spectra-production-map.md "Channel specs".
 */
export const CHANNEL_PROFILES: Record<Channel, ChannelProfile> = {
  'short-vertical': {
    label: 'TikTok / Reels / Shorts',
    canvas: { width: 1080, height: 1920 },
    fps: 30,
    runtimeSec: { min: 15, max: 90 },
    cutsPerMin: { min: 30, max: 60 },
    beatSec: { min: 1, max: 2 },
    editSchool: 'tight',
    hookDeadlineMs: SOCIAL_HOOK_MS,
    patternInterruptEverySec: 0,
    textAllowed: true,
    maxWordsPerFrame: 8,
    minFontPx: 64,
    bottomSafePx: 400, // worst case of TikTok 320 / Reels 250 / Shorts 400
    burnedInCaptions: true,
    voiceoverWpm: { min: 150, max: 175 },
    defaultGoal: 'awareness',
    notes: ['Founder-led / lo-fi beats polished here', 'Problem-agitate-solve'],
    heuristics: [],
  },
  'paid-social': {
    label: 'Paid social ad',
    canvas: { width: 1080, height: 1920 },
    fps: 30,
    runtimeSec: { min: 15, max: 30 },
    cutsPerMin: { min: 20, max: 40 },
    beatSec: { min: 1.5, max: 3 },
    editSchool: 'tight',
    hookDeadlineMs: SOCIAL_HOOK_MS,
    patternInterruptEverySec: 0,
    textAllowed: true,
    maxWordsPerFrame: 8,
    minFontPx: 64,
    bottomSafePx: 400,
    burnedInCaptions: true,
    voiceoverWpm: { min: 170, max: 200 },
    defaultGoal: 'conversion',
    notes: ['First 3s needs 2+ cuts to stop the scroll'],
    heuristics: ['runtimeSec', 'canvas', 'maxWordsPerFrame', 'minFontPx', 'bottomSafePx'],
  },
  linkedin: {
    label: 'LinkedIn feed',
    canvas: { width: 1080, height: 1080 },
    fps: 30,
    runtimeSec: { min: 30, max: 90 },
    cutsPerMin: { min: 15, max: 30 },
    beatSec: { min: 2, max: 4 },
    editSchool: 'tight',
    hookDeadlineMs: SOCIAL_HOOK_MS,
    patternInterruptEverySec: PATTERN_INTERRUPT_SEC,
    textAllowed: true,
    maxWordsPerFrame: 15,
    minFontPx: 60,
    bottomSafePx: 162, // 15% buffer on a 1080 canvas
    burnedInCaptions: true,
    voiceoverWpm: { min: 140, max: 160 },
    defaultGoal: 'awareness',
    notes: ['Value in the first 2-3s', 'No logo intro', 'High-contrast burned-in captions'],
    heuristics: ['canvas (reference allows 9:16 or 1:1; 1:1 chosen)'],
  },
  'product-hunt': {
    label: 'Product Hunt',
    canvas: { width: 1080, height: 1080 },
    fps: 30,
    runtimeSec: { min: 45, max: 75 },
    cutsPerMin: { min: 15, max: 25 },
    beatSec: { min: 2, max: 4 },
    editSchool: 'tight',
    hookDeadlineMs: SOCIAL_HOOK_MS,
    patternInterruptEverySec: PATTERN_INTERRUPT_SEC,
    textAllowed: true,
    maxWordsPerFrame: 12,
    minFontPx: 56,
    bottomSafePx: 162,
    burnedInCaptions: true,
    voiceoverWpm: { min: 150, max: 170 },
    defaultGoal: 'awareness',
    notes: ['Muted autoplay', 'Real UI only', 'Optimise the thumbnail frame', '30s or less completes best'],
    heuristics: ['bottomSafePx'],
  },
  'app-store': {
    label: 'App Store preview',
    canvas: { width: 1920, height: 1080 },
    fps: 30,
    runtimeSec: { min: 15, max: 30 },
    cutsPerMin: { min: 8, max: 12 },
    beatSec: { min: 5, max: 8 },
    editSchool: 'breathe',
    hookDeadlineMs: SOCIAL_HOOK_MS,
    patternInterruptEverySec: 0,
    textAllowed: false,
    maxWordsPerFrame: 0,
    minFontPx: 0,
    bottomSafePx: 0,
    burnedInCaptions: false,
    voiceoverWpm: null,
    defaultGoal: 'conversion',
    notes: [
      'App-only footage, no added text, no specific prices',
      'Max 30fps; use the accepted resolution for the target device (1920x1080 is the Mac size)',
      'Preflight against the live App Store specification before upload',
    ],
    heuristics: ['cutsPerMin (derived from "about 1 scene per 5-8s")', 'hookDeadlineMs'],
  },
  'website-hero': {
    label: 'Website hero',
    canvas: { width: 1920, height: 1080 },
    fps: 60,
    runtimeSec: { min: 60, max: 90 },
    cutsPerMin: { min: 6, max: 12 },
    beatSec: { min: 5, max: 10 },
    editSchool: 'breathe',
    hookDeadlineMs: 5000,
    patternInterruptEverySec: PATTERN_INTERRUPT_SEC,
    textAllowed: true,
    maxWordsPerFrame: 15,
    minFontPx: 48,
    bottomSafePx: 0,
    burnedInCaptions: true,
    voiceoverWpm: { min: 130, max: 150 },
    defaultGoal: 'evaluation',
    notes: ['Premium, confident register', 'Usually autoplays muted: must read without sound'],
    heuristics: ['hookDeadlineMs', 'fps'],
  },
  'youtube-demo': {
    label: 'YouTube product demo',
    canvas: { width: 1920, height: 1080 },
    fps: 60,
    runtimeSec: { min: 180, max: 600 },
    cutsPerMin: { min: 8, max: 15 },
    beatSec: { min: 4, max: 7 },
    editSchool: 'blend',
    hookDeadlineMs: 8000,
    patternInterruptEverySec: PATTERN_INTERRUPT_SEC,
    textAllowed: true,
    maxWordsPerFrame: 20,
    minFontPx: 36,
    bottomSafePx: 80,
    burnedInCaptions: false,
    voiceoverWpm: { min: 130, max: 150 },
    defaultGoal: 'evaluation',
    notes: ['Let the UI breathe', 'Chapters and exact technical terms in the title'],
    heuristics: ['hookDeadlineMs', 'runtimeSec (reference: 3-20 min by format; 3-10 chosen for a demo)'],
  },
  'youtube-tutorial': {
    label: 'YouTube tutorial',
    canvas: { width: 1920, height: 1080 },
    fps: 60,
    runtimeSec: { min: 180, max: 1200 },
    cutsPerMin: { min: 6, max: 12 },
    beatSec: { min: 5, max: 10 },
    editSchool: 'blend',
    hookDeadlineMs: 8000,
    patternInterruptEverySec: PATTERN_INTERRUPT_SEC,
    textAllowed: true,
    maxWordsPerFrame: 20,
    minFontPx: 36,
    bottomSafePx: 80,
    burnedInCaptions: false,
    voiceoverWpm: { min: 130, max: 150 },
    defaultGoal: 'onboarding',
    notes: ['Cuts match topic transitions', 'Step label appears before the action, not after'],
    heuristics: ['hookDeadlineMs'],
  },
  docs: {
    label: 'Docs / README embed',
    canvas: { width: 1920, height: 1080 },
    fps: 60,
    runtimeSec: { min: 20, max: 300 },
    cutsPerMin: { min: 6, max: 15 },
    beatSec: { min: 4, max: 10 },
    editSchool: 'breathe',
    hookDeadlineMs: 5000,
    patternInterruptEverySec: PATTERN_INTERRUPT_SEC,
    textAllowed: true,
    maxWordsPerFrame: 10,
    minFontPx: 36,
    bottomSafePx: 0,
    burnedInCaptions: true,
    voiceoverWpm: null,
    defaultGoal: 'onboarding',
    notes: ['Usually silent and looped: every step needs a label', 'Real terminal / IDE, no simplified demo'],
    heuristics: ['runtimeSec', 'cutsPerMin', 'beatSec', 'hookDeadlineMs', 'minFontPx', 'voiceoverWpm'],
  },
  'sales-deck': {
    label: 'Sales deck / pricing page',
    canvas: { width: 1920, height: 1080 },
    fps: 30,
    runtimeSec: { min: 120, max: 300 },
    cutsPerMin: { min: 6, max: 12 },
    beatSec: { min: 5, max: 10 },
    editSchool: 'breathe',
    hookDeadlineMs: 8000,
    patternInterruptEverySec: PATTERN_INTERRUPT_SEC,
    textAllowed: true,
    maxWordsPerFrame: 20,
    minFontPx: 40,
    bottomSafePx: 0,
    burnedInCaptions: true,
    voiceoverWpm: { min: 110, max: 150 },
    defaultGoal: 'evaluation',
    notes: ['ROI breakdown / implementation walkthrough formats', 'Bad audio is disqualifying'],
    heuristics: ['cutsPerMin', 'beatSec', 'hookDeadlineMs', 'fps', 'minFontPx'],
  },
}

export interface AudienceProfile {
  label: string
  style: 'cool' | 'warm' | 'bold'
  spotlight: 'auto' | 'off'
  musicDirection: string
  musicBpm: Range
  defaultChannel: Channel
  wants: string[]
  avoid: string[]
  heuristics: string[]
}

/**
 * Sources: skills/product-marketing/references/audience-segmentation.md,
 * spectra-production-map.md "Polish (the audience -> preset mapping)",
 * skills/video-design/references/sound.md "Music by audience".
 */
export const AUDIENCE_PROFILES: Record<Audience, AudienceProfile> = {
  developer: {
    label: 'Developer / technical',
    style: 'cool',
    spotlight: 'off',
    musicDirection: 'Sparse, ambient, electronic, no lyrics',
    musicBpm: { min: 80, max: 100 },
    defaultChannel: 'youtube-demo',
    wants: ['Real code, terminal and errors', 'Time-to-value inside 30s', 'The why behind the architecture'],
    avoid: ['Buzzwords', 'Simplified or pseudo-code demos', 'Slow intros', 'Rapid hype cutting'],
    heuristics: [],
  },
  enterprise: {
    label: 'Enterprise buyer / evaluator',
    style: 'bold',
    spotlight: 'auto',
    musicDirection: 'Confident, forward-moving, professional',
    musicBpm: { min: 100, max: 115 },
    defaultChannel: 'sales-deck',
    wants: ['Proof at scale', 'Quantified outcomes', 'A clear implementation story', 'Risk reduction'],
    avoid: ['Feature lists without outcomes', 'Poor audio', 'Rapid hype cutting'],
    heuristics: [],
  },
  investor: {
    label: 'Investor',
    style: 'bold',
    spotlight: 'auto',
    musicDirection: 'Confident, forward-moving, professional',
    musicBpm: { min: 100, max: 115 },
    defaultChannel: 'website-hero',
    wants: ['One clear promise', 'Evidence of traction', 'Product quality signalled by polish'],
    avoid: ['Feature tours', 'Unproven claims'],
    heuristics: ['musicBpm', 'defaultChannel', 'wants', 'avoid'],
  },
  smb: {
    label: 'SMB / prosumer',
    style: 'cool',
    spotlight: 'off',
    musicDirection: 'Clean, minimal, slight texture',
    musicBpm: { min: 90, max: 110 },
    defaultChannel: 'website-hero',
    wants: ['What it is, what it costs, why care - fast', 'Ease-of-use signals', 'Relevant use cases'],
    avoid: ['Long setup before the payoff', 'Enterprise jargon'],
    heuristics: ['musicBpm (productivity row)', 'defaultChannel'],
  },
  consumer: {
    label: 'Consumer',
    style: 'warm',
    spotlight: 'off',
    musicDirection: 'Warm, bright, melodic, upbeat',
    musicBpm: { min: 100, max: 120 },
    defaultChannel: 'app-store',
    wants: ['"I get it" inside 3s', 'Strong aesthetic', 'Emotional resonance', 'Social proof'],
    avoid: ['Feature depth before the aha', 'Technical vocabulary'],
    heuristics: [],
  },
}

export interface GoalProfile {
  label: string
  emotion: string
  hook: string
  structure: string[]
  cta: string
  /** Where in the channel's runtime range to aim: 0 = shortest, 1 = longest. */
  runtimeBias: number
  /** True when the video must end on an explicit call to action. */
  requiresCta: boolean
}

/**
 * Sources: skills/video-design/SKILL.md (target emotion by funnel stage),
 * skills/product-marketing/SKILL.md. `runtimeBias` is a heuristic.
 */
export const GOAL_PROFILES: Record<Goal, GoalProfile> = {
  awareness: {
    label: 'Awareness (top of funnel)',
    emotion: 'Curiosity / recognition',
    hook: 'Open on the problem or the finished outcome; no logo, no setup',
    structure: ['Hook: problem or outcome', 'One aha moment in real UI', 'Name the product', 'Soft CTA'],
    cta: 'Soft: learn more / follow / see the demo',
    runtimeBias: 0.15,
    requiresCta: false,
  },
  evaluation: {
    label: 'Evaluation (middle of funnel)',
    emotion: 'Confidence / intrigue',
    hook: 'State the job the viewer is trying to do, then start doing it',
    structure: ['Job to be done', 'Workflow end to end in real UI', 'Proof: result, number or comparison', 'Next step'],
    cta: 'Try it / read the docs / book a demo',
    runtimeBias: 0.5,
    requiresCta: true,
  },
  conversion: {
    label: 'Conversion (bottom of funnel)',
    emotion: 'Trust / urgency',
    hook: 'Lead with the single promise, then prove it',
    structure: ['One promise', 'Proof of the promise', 'Objection answered', 'Explicit CTA frame with one high-contrast accent'],
    cta: 'Explicit: install / start trial / buy',
    runtimeBias: 0.3,
    requiresCta: true,
  },
  onboarding: {
    label: 'Onboarding / how-to',
    emotion: 'Capability / calm',
    hook: 'Show the finished result first, then the steps',
    structure: ['End result', 'Numbered steps, label before action', 'Common mistake', 'What to do next'],
    cta: 'Next step in the product or the next guide',
    runtimeBias: 0.6,
    requiresCta: false,
  },
  retention: {
    label: 'Retention / what is new',
    emotion: 'Pride / belonging',
    hook: 'Name what changed for existing users in the first line',
    structure: ['What is new', 'Before vs after', 'How to turn it on', 'Where to send feedback'],
    cta: 'Update / try the new feature',
    runtimeBias: 0.3,
    requiresCta: false,
  },
}

/** sound.md "Mixing": music -15 to -20 dBFS under VO, VO -6 to -3 dBFS. */
export const MUSIC_DBFS: Range = { min: -20, max: -15 }
export const VOICEOVER_DBFS: Range = { min: -6, max: -3 }

/** typography.md "Dwell time": minimum 1s per 13 characters. */
export const SEC_PER_CHAR = 1 / 13
