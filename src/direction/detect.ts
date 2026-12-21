import { AUDIENCE_PROFILES, CHANNEL_PROFILES } from './profiles.js'
import type { Audience, Channel, Detected, DirectionBrief, DirectionInput, Goal } from './types.js'

/**
 * Keyword evidence, weight 1-3. Three = names the thing outright; one = a hint.
 * Matching is whole-word, case-insensitive. Deterministic by design: the same
 * brief always resolves the same way, on any host and with any model.
 */
type Lexicon<T extends string> = Record<T, Array<[pattern: string, weight: number]>>

const AUDIENCE_LEXICON: Lexicon<Audience> = {
  developer: [
    ['developers?', 3], ['engineers?', 3], ['devs?', 3], ['programmers?', 3], ['technical audience', 3],
    ['hacker news', 3], ['open[- ]source', 2], ['sdk', 2], ['api', 2], ['cli', 2], ['terminal', 2],
    ['github', 2], ['readme', 2], ['devops', 2], ['ide', 1], ['code', 1], ['library', 1], ['framework', 1],
  ],
  enterprise: [
    ['enterprise', 3], ['procurement', 3], ['buying committee', 3], ['cio', 3], ['ciso', 3], ['cto', 2],
    ['it leaders?', 3], ['decision[- ]makers?', 2], ['b2b', 2], ['compliance', 2], ['soc ?2', 2],
    ['roi', 2], ['sla', 2], ['security review', 2], ['case study', 2], ['sales (?:call|deck|team)', 2],
    ['stakeholders?', 1], ['at scale', 1],
  ],
  investor: [
    ['investors?', 3], ['vcs?', 3], ['venture', 3], ['fundrais\\w+', 3], ['pitch', 2], ['seed round', 3],
    ['series [a-d]', 3], ['board (?:meeting|update)', 2], ['demo day', 3], ['traction', 2],
  ],
  smb: [
    ['smbs?', 3], ['small business(?:es)?', 3], ['prosumers?', 3], ['freelancers?', 3], ['solopreneurs?', 3],
    ['founders?', 2], ['startups?', 2], ['agenc(?:y|ies)', 2], ['creators?', 2], ['self[- ]serve', 2],
    ['teams?', 1], ['pricing', 1],
  ],
  consumer: [
    ['consumers?', 3], ['everyday (?:users?|people)', 3], ['general public', 3], ['shoppers?', 3],
    ['families', 2], ['parents?', 2], ['students?', 2], ['kids', 2], ['lifestyle', 2], ['fitness', 2],
    ['health', 1], ['apple watch', 2], ['iphone app', 2], ['mobile app', 1], ['fun', 1],
  ],
}

const GOAL_LEXICON: Lexicon<Goal> = {
  awareness: [
    ['awareness', 3], ['launch', 2], ['announce\\w*', 3], ['teaser', 3], ['go viral', 3], ['reach', 2],
    ['introduc\\w+', 2], ['get the word out', 3], ['top of funnel', 3], ['tofu', 3], ['hype', 2], ['buzz', 2],
  ],
  evaluation: [
    ['evaluat\\w+', 3], ['compar\\w+', 2], ['product demo', 3], ['demo', 1], ['how it works', 3],
    ['overview', 2], ['explainer', 3], ['consider\\w*', 2], ['walkthrough', 2], ['middle of funnel', 3],
    ['mofu', 3], ['proof', 2], ['case study', 2], ['deep dive', 2],
  ],
  conversion: [
    ['conver\\w+', 3], ['sign[- ]?ups?', 3], ['install\\w*', 2], ['downloads?', 2], ['purchase', 3],
    ['buy', 2], ['trial', 2], ['close (?:the )?deal', 3], ['bottom of funnel', 3], ['bofu', 3],
    ['call to action', 2], ['cta', 2], ['ad', 2], ['ads', 2], ['app store preview', 3], ['waitlist', 2],
  ],
  onboarding: [
    ['onboard\\w+', 3], ['tutorial', 3], ['how[- ]to', 3], ['getting started', 3], ['quick[- ]?start', 3],
    ['teach', 2], ['learn', 2], ['training', 2], ['guide', 2], ['documentation', 2], ['docs', 2],
    ['step[- ]by[- ]step', 3], ['setup', 1],
  ],
  retention: [
    ['retention', 3], ['changelog', 3], ['release notes', 3], ["what'?s new", 3], ['existing (?:users|customers)', 3],
    ['feature update', 3], ['re-?engage\\w*', 3], ['churn', 3], ['upgrade', 1], ['new version', 2],
  ],
}

const CHANNEL_LEXICON: Lexicon<Channel> = {
  'short-vertical': [
    ['tiktok', 3], ['reels?', 3], ['shorts', 3], ['instagram', 2], ['vertical', 2], ['9:16', 3],
    ['short[- ]form', 3], ['snapchat', 3],
  ],
  'paid-social': [
    ['paid social', 3], ['social ads?', 3], ['ad campaign', 3], ['paid ads?', 3], ['facebook ads?', 3],
    ['meta ads?', 3], ['sponsored', 2], ['pre-?roll', 3],
  ],
  linkedin: [['linkedin', 3]],
  'product-hunt': [['product hunt', 3], ['producthunt', 3], ['ph launch', 3]],
  'app-store': [['app store', 3], ['app preview', 3], ['testflight', 2], ['mac app store', 3], ['play store', 2]],
  'website-hero': [
    ['website', 2], ['landing page', 3], ['hero', 3], ['homepage', 3], ['home page', 3], ['above the fold', 3],
    ['marketing site', 3],
  ],
  'youtube-demo': [['youtube', 2], ['product demo', 2], ['long[- ]form', 2], ['webinar', 2], ['16:9', 1]],
  'youtube-tutorial': [
    ['youtube tutorial', 3], ['tutorial', 2], ['code[- ]along', 3], ['course', 2], ['lesson', 2], ['screencast', 2],
  ],
  docs: [
    ['docs', 3], ['documentation', 3], ['readme', 3], ['help cent(?:er|re)', 3], ['changelog', 2],
    ['knowledge base', 3], ['gif', 2], ['blog post', 2], ['support article', 3],
  ],
  'sales-deck': [
    ['sales deck', 3], ['sales call', 3], ['pitch deck', 3], ['pricing page', 3], ['crm', 2], ['rfp', 3],
    ['proposal', 2], ['board (?:meeting|update)', 2], ['demo day', 2],
  ],
}

/** Below this share of the matched evidence, a detection is too close to call. */
export const MIN_CONFIDENCE = 0.6

function score<T extends string>(text: string, lexicon: Lexicon<T>): Map<T, { total: number; hits: string[] }> {
  const out = new Map<T, { total: number; hits: string[] }>()
  for (const key of Object.keys(lexicon) as T[]) {
    let total = 0
    const hits: string[] = []
    for (const [pattern, weight] of lexicon[key]) {
      const match = new RegExp(`(?<![\\w-])(?:${pattern})(?![\\w-])`, 'i').exec(text)
      if (match) {
        total += weight
        hits.push(match[0].toLowerCase())
      }
    }
    if (total > 0) out.set(key, { total, hits })
  }
  return out
}

function pick<T extends string>(
  explicit: T | undefined,
  scores: Map<T, { total: number; hits: string[] }>,
  fallback: () => { value: T; evidence: string },
): Detected<T> {
  if (explicit) return { value: explicit, source: 'explicit', confidence: 1, evidence: ['passed by caller'] }
  const ranked = [...scores.entries()].sort((a, b) => b[1].total - a[1].total)
  if (ranked.length > 0) {
    const sum = ranked.reduce((acc, [, entry]) => acc + entry.total, 0)
    const [value, top] = ranked[0]
    return { value, source: 'detected', confidence: Number((top.total / sum).toFixed(2)), evidence: top.hits }
  }
  const assumed = fallback()
  return { value: assumed.value, source: 'assumed', confidence: 0, evidence: [assumed.evidence] }
}

function bump<T extends string>(scores: Map<T, { total: number; hits: string[] }>, key: T, weight: number, hit: string): void {
  const entry = scores.get(key) ?? { total: 0, hits: [] }
  entry.total += weight
  entry.hits.push(hit)
  scores.set(key, entry)
}

/**
 * Resolve who the video is for, what it must achieve and where it will run.
 * Order matters: audience first (it sets the default channel), then channel
 * (it sets the default goal), then goal.
 */
export function detectBrief(input: DirectionInput): DirectionBrief {
  const text = input.text ?? ''

  const audienceScores = score(text, AUDIENCE_LEXICON)
  if (input.platform === 'terminal') bump(audienceScores, 'developer', 2, 'platform: terminal')
  if (input.platform === 'ios' || input.platform === 'watchos') bump(audienceScores, 'consumer', 1, `platform: ${input.platform}`)
  const audience = pick(input.audience, audienceScores, () => ({
    value: 'smb',
    evidence: 'no audience signal; SMB / prosumer is the least specialised profile',
  }))

  const channelScores = score(text, CHANNEL_LEXICON)
  if (input.durationSec !== undefined && Number.isFinite(input.durationSec)) {
    if (input.durationSec <= 30) bump(channelScores, 'short-vertical', 1, `runtime ${input.durationSec}s`)
    else if (input.durationSec >= 180) bump(channelScores, 'youtube-demo', 1, `runtime ${input.durationSec}s`)
  }
  const channel = pick(input.channel, channelScores, () => ({
    value: AUDIENCE_PROFILES[audience.value].defaultChannel,
    evidence: `no channel signal; default placement for ${audience.value}`,
  }))

  const goal = pick(input.goal, score(text, GOAL_LEXICON), () => ({
    value: CHANNEL_PROFILES[channel.value].defaultGoal,
    evidence: `no goal signal; usual job of a ${channel.value} video`,
  }))

  const questions: string[] = []
  const unsure = (field: Detected<string>): boolean => field.source === 'assumed' || field.confidence < MIN_CONFIDENCE
  if (unsure(audience)) {
    questions.push(`Who is this video for? Assuming ${audience.value} (options: developer, enterprise, investor, smb, consumer).`)
  }
  if (unsure(channel)) {
    questions.push(`Where will it be published? Assuming ${channel.value} (options: ${Object.keys(CHANNEL_PROFILES).join(', ')}).`)
  }
  if (unsure(goal)) {
    questions.push(`What should the viewer do or know afterwards? Assuming ${goal.value} (options: awareness, evaluation, conversion, onboarding, retention).`)
  }

  return { audience, goal, channel, needsConfirmation: questions.length > 0, questions }
}
