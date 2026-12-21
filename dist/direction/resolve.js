import { detectBrief } from './detect.js';
import { AUDIENCE_PROFILES, CHANNEL_PROFILES, GOAL_PROFILES, MUSIC_DBFS, SEC_PER_CHAR, VOICEOVER_DBFS, } from './profiles.js';
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const round = (value) => Math.round(value);
/**
 * Zoom push-in strength by edit school. Heuristic: 1.45 is the pipeline's
 * existing default and stays the middle; calmer edits push in less, fast
 * social edits more so the subject still reads on a phone.
 */
const ZOOM_SCALE = { breathe: 1.3, blend: 1.45, tight: 1.6 };
/**
 * Audiences that read rapid cutting as hype (pacing.md "Tight Edit vs.
 * Breathe"). On a tight channel they get the slow end of the beat range.
 */
const HYPE_AVERSE = new Set(['developer', 'enterprise', 'investor']);
export function resolveDirectionFor(audience, goal, channel) {
    const a = AUDIENCE_PROFILES[audience];
    const g = GOAL_PROFILES[goal];
    const c = CHANNEL_PROFILES[channel];
    const rationale = [];
    const heuristics = [
        ...c.heuristics.map((field) => `channel.${field}`),
        ...a.heuristics.map((field) => `audience.${field}`),
        'goal.runtimeBias',
        'render.zoom',
        'render.fadeMs',
        'render.introCardMs',
        'render.finalCaptionTailMs',
    ];
    // Beat range: the channel sets it; a hype-averse audience on a tight channel
    // keeps the slow half so the edit does not read as hype.
    let beatSec = { ...c.beatSec };
    if (c.editSchool === 'tight' && HYPE_AVERSE.has(audience)) {
        beatSec = { min: Number(((c.beatSec.min + c.beatSec.max) / 2).toFixed(2)), max: c.beatSec.max };
        rationale.push(`${a.label} reads rapid cutting as hype, so beats stay in the slow half of the ${c.label} range (pacing.md).`);
        heuristics.push('pacing.beatSec (slow-half adjustment)');
    }
    const beatMidMs = ((beatSec.min + beatSec.max) / 2) * 1000;
    // Runtime: aim inside the channel range according to the goal.
    const span = c.runtimeSec.max - c.runtimeSec.min;
    const target = c.runtimeSec.min + span * g.runtimeBias;
    const runtimeSec = {
        min: round(Math.max(c.runtimeSec.min, target - span * 0.25)),
        max: round(Math.min(c.runtimeSec.max, target + span * 0.25)),
    };
    rationale.push(`${c.label} runs ${c.runtimeSec.min}-${c.runtimeSec.max}s; a ${goal} video aims at ${runtimeSec.min}-${runtimeSec.max}s (spectra-production-map.md).`);
    // Zoom timing scales with beat length so a push-in finishes inside its beat.
    // At the 5.5s middle of a YouTube demo beat this reproduces the pipeline's
    // existing 900 / 1000 / 2500 ms defaults.
    const zoom = {
        scale: ZOOM_SCALE[c.editSchool],
        preMs: round(clamp(beatMidMs * 0.055, 120, 300)),
        postMs: round(clamp(beatMidMs * 0.46, 500, 2500)),
        easeInMs: round(clamp(beatMidMs * 0.165, 220, 900)),
        easeOutMs: round(clamp(beatMidMs * 0.185, 250, 1000)),
    };
    const noIntro = c.editSchool === 'tight' || channel === 'app-store';
    if (noIntro)
        rationale.push(`${c.label}: no intro title card; the hook must land by ${c.hookDeadlineMs / 1000}s (pacing.md).`);
    // App Store previews must show the app as it is: no dark-crush effect.
    const spotlight = channel === 'app-store' ? 'off' : a.spotlight;
    rationale.push(`${a.label}: '${a.style}' style, spotlight ${spotlight} (spectra-production-map.md).`);
    rationale.push(`${c.label}: ${c.cutsPerMin.min}-${c.cutsPerMin.max} cuts/min, ${c.editSchool} edit (pacing.md).`);
    if (!c.textAllowed)
        rationale.push(`${c.label} allows no added text: captions and step cards are off (typography.md).`);
    return {
        schema: 'spectra.direction/v1',
        audience,
        goal,
        channel,
        editSchool: c.editSchool,
        render: {
            style: a.style,
            spotlight,
            fps: c.fps,
            canvas: { ...c.canvas },
            zoom,
            fadeMs: c.editSchool === 'tight' ? 150 : 250,
            introCardMs: noIntro ? 0 : 1800,
            finalCaptionTailMs: c.editSchool === 'tight' ? 1500 : 2500,
        },
        pacing: {
            runtimeSec,
            beatSec,
            cutsPerMin: { ...c.cutsPerMin },
            hookDeadlineMs: c.hookDeadlineMs,
            patternInterruptEverySec: c.patternInterruptEverySec,
        },
        text: {
            allowed: c.textAllowed,
            maxWordsPerFrame: c.maxWordsPerFrame,
            minFontPx: c.minFontPx,
            secPerChar: SEC_PER_CHAR,
            bottomSafePx: c.bottomSafePx,
            burnedInCaptions: c.burnedInCaptions,
        },
        audio: {
            musicDirection: a.musicDirection,
            musicBpm: { ...a.musicBpm },
            musicDbfs: { ...MUSIC_DBFS },
            voiceoverDbfs: { ...VOICEOVER_DBFS },
            voiceoverWpm: c.voiceoverWpm ? { ...c.voiceoverWpm } : null,
        },
        story: {
            emotion: g.emotion,
            hook: g.hook,
            structure: [...g.structure],
            cta: g.cta,
            avoid: [...a.avoid],
        },
        heuristics,
        rationale: [...rationale, ...c.notes.map((note) => `${c.label}: ${note}.`)],
    };
}
/** Detect audience, goal and channel from the input, then resolve the profile. */
export function resolveDirection(input) {
    const brief = detectBrief(input);
    return { brief, profile: resolveDirectionFor(brief.audience.value, brief.goal.value, brief.channel.value) };
}
//# sourceMappingURL=resolve.js.map