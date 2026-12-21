import { GOAL_PROFILES } from './profiles.js';
/** A beat may miss its range by this share before it is reported. Heuristic. */
export const BEAT_TOLERANCE = 0.25;
const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;
const sec = (ms) => `${(ms / 1000).toFixed(1)}s`;
/**
 * Check a beat script against a direction profile. Pure and deterministic:
 * run it before rendering, fix the script, run it again.
 */
export function lintScript(script, profile, opts = {}) {
    const findings = [];
    const beats = [...script.beats].sort((a, b) => a.startMs - b.startMs);
    const { pacing, text } = profile;
    if (opts.canvas) {
        const want = profile.render.canvas;
        const sameShape = Math.abs(opts.canvas.width / opts.canvas.height - want.width / want.height) < 0.01;
        if (!sameShape) {
            findings.push({
                rule: 'canvas-mismatch',
                severity: 'warning',
                message: `Output is ${opts.canvas.width}x${opts.canvas.height} but ${profile.channel} calls for ${want.width}x${want.height}.`,
                measured: `${opts.canvas.width}x${opts.canvas.height}`,
                expected: `${want.width}x${want.height}`,
            });
        }
    }
    if (beats.length === 0)
        return findings;
    const runtimeMs = Math.max(...beats.map((beat) => beat.endMs));
    const runtimeSec = runtimeMs / 1000;
    if (runtimeSec < pacing.runtimeSec.min * (1 - BEAT_TOLERANCE) || runtimeSec > pacing.runtimeSec.max * (1 + BEAT_TOLERANCE)) {
        findings.push({
            rule: 'runtime',
            severity: 'warning',
            message: `Runtime ${sec(runtimeMs)} is outside the ${pacing.runtimeSec.min}-${pacing.runtimeSec.max}s target for a ${profile.goal} video on ${profile.channel}.`,
            measured: Number(runtimeSec.toFixed(1)),
            expected: `${pacing.runtimeSec.min}-${pacing.runtimeSec.max}s`,
        });
    }
    const firstStart = beats[0].startMs;
    if (firstStart > pacing.hookDeadlineMs) {
        findings.push({
            rule: 'hook-late',
            severity: 'error',
            beatId: beats[0].id,
            message: `First beat starts at ${sec(firstStart)}; the hook must land by ${sec(pacing.hookDeadlineMs)}.`,
            measured: firstStart,
            expected: `<= ${pacing.hookDeadlineMs}ms`,
        });
    }
    else if (profile.editSchool === 'tight' && beats[0].endMs > pacing.hookDeadlineMs) {
        findings.push({
            rule: 'hook-late',
            severity: 'warning',
            beatId: beats[0].id,
            message: `Opening beat runs to ${sec(beats[0].endMs)} with no cut; on ${profile.channel} the first change must come by ${sec(pacing.hookDeadlineMs)}.`,
            measured: beats[0].endMs,
            expected: `<= ${pacing.hookDeadlineMs}ms`,
        });
    }
    const minMs = pacing.beatSec.min * 1000 * (1 - BEAT_TOLERANCE);
    const maxMs = pacing.beatSec.max * 1000 * (1 + BEAT_TOLERANCE);
    for (const beat of beats) {
        const durationMs = beat.endMs - beat.startMs;
        if (durationMs < minMs || durationMs > maxMs) {
            findings.push({
                rule: 'beat-length',
                severity: 'warning',
                beatId: beat.id,
                message: `Beat ${beat.id} lasts ${sec(durationMs)}; ${profile.channel} beats run ${pacing.beatSec.min}-${pacing.beatSec.max}s. ${durationMs > maxMs ? 'Split it or add a zoom change' : 'Merge it or hold longer'}.`,
                measured: Number((durationMs / 1000).toFixed(2)),
                expected: `${pacing.beatSec.min}-${pacing.beatSec.max}s`,
            });
        }
        const shown = [beat.stepLabel, beat.stepText].filter(Boolean).join(' ');
        if (!shown)
            continue;
        if (!text.allowed) {
            findings.push({
                rule: 'text-not-allowed',
                severity: 'error',
                beatId: beat.id,
                message: `Beat ${beat.id} shows text, but ${profile.channel} allows no added text.`,
                measured: shown.length,
                expected: 'no stepLabel / stepText',
            });
            continue;
        }
        const count = words(shown);
        if (count > text.maxWordsPerFrame) {
            findings.push({
                rule: 'words-per-frame',
                severity: 'warning',
                beatId: beat.id,
                message: `Beat ${beat.id} shows ${count} words; the limit on ${profile.channel} is ${text.maxWordsPerFrame}.`,
                measured: count,
                expected: `<= ${text.maxWordsPerFrame} words`,
            });
        }
        const needMs = Math.ceil(shown.length * text.secPerChar * 1000);
        if (durationMs < needMs) {
            findings.push({
                rule: 'reading-time',
                severity: 'warning',
                beatId: beat.id,
                message: `Beat ${beat.id} shows ${shown.length} characters for ${sec(durationMs)}; reading it takes ${sec(needMs)}.`,
                measured: durationMs,
                expected: `>= ${needMs}ms`,
            });
        }
    }
    if (script.finalCaption && !text.allowed) {
        findings.push({
            rule: 'text-not-allowed',
            severity: 'error',
            message: `finalCaption is set, but ${profile.channel} allows no added text.`,
            measured: script.finalCaption.length,
            expected: 'no finalCaption',
        });
    }
    if (GOAL_PROFILES[profile.goal].requiresCta && text.allowed && !script.finalCaption?.trim()) {
        findings.push({
            rule: 'missing-cta',
            severity: 'warning',
            message: `A ${profile.goal} video must end on a call to action; set finalCaption (${profile.story.cta}).`,
            measured: 'none',
            expected: 'finalCaption',
        });
    }
    if (pacing.patternInterruptEverySec > 0) {
        const limitMs = pacing.patternInterruptEverySec * 1000;
        let lastChangeMs = firstStart;
        let lastChangeBeat = beats[0].id;
        for (let i = 1; i <= beats.length; i += 1) {
            const beat = beats[i];
            const prev = beats[i - 1];
            const atMs = beat ? beat.startMs : runtimeMs;
            // A visual change = a beat that zooms or shows a new card. A beat with
            // neither continues the previous shot.
            const changes = !beat || beat.zoom !== undefined || Boolean(beat.stepText || beat.stepLabel);
            if (!changes)
                continue;
            if (atMs - lastChangeMs > limitMs) {
                findings.push({
                    rule: 'pattern-interrupt',
                    severity: 'info',
                    beatId: lastChangeBeat,
                    message: `${sec(atMs - lastChangeMs)} pass after beat ${lastChangeBeat} with no zoom or new card; break the rhythm at least every ${pacing.patternInterruptEverySec}s, at a content boundary.`,
                    measured: Number(((atMs - lastChangeMs) / 1000).toFixed(1)),
                    expected: `<= ${pacing.patternInterruptEverySec}s`,
                });
            }
            lastChangeMs = atMs;
            lastChangeBeat = beat ? beat.id : prev.id;
        }
    }
    return findings;
}
//# sourceMappingURL=lint.js.map