import type { DirectionFinding, DirectionProfile } from './types.js';
/** Structural subset of DemoScript, so this module does not import the pipeline. */
export interface LintableScript {
    title?: string;
    finalCaption?: string;
    beats: Array<{
        id: string;
        startMs: number;
        endMs: number;
        stepLabel?: string;
        stepText?: string;
        zoom?: unknown;
    }>;
}
/** A beat may miss its range by this share before it is reported. Heuristic. */
export declare const BEAT_TOLERANCE = 0.25;
/**
 * Check a beat script against a direction profile. Pure and deterministic:
 * run it before rendering, fix the script, run it again.
 */
export declare function lintScript(script: LintableScript, profile: DirectionProfile, opts?: {
    canvas?: {
        width: number;
        height: number;
    };
}): DirectionFinding[];
//# sourceMappingURL=lint.d.ts.map