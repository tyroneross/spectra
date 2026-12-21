import type { DirectionBrief, DirectionInput } from './types.js';
/** Below this share of the matched evidence, a detection is too close to call. */
export declare const MIN_CONFIDENCE = 0.6;
/**
 * Resolve who the video is for, what it must achieve and where it will run.
 * Order matters: audience first (it sets the default channel), then channel
 * (it sets the default goal), then goal.
 */
export declare function detectBrief(input: DirectionInput): DirectionBrief;
//# sourceMappingURL=detect.d.ts.map