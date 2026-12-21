import type { Audience, Channel, DirectionBrief, DirectionInput, DirectionProfile, Goal } from './types.js';
export declare function resolveDirectionFor(audience: Audience, goal: Goal, channel: Channel): DirectionProfile;
export interface ResolvedDirection {
    brief: DirectionBrief;
    profile: DirectionProfile;
}
/** Detect audience, goal and channel from the input, then resolve the profile. */
export declare function resolveDirection(input: DirectionInput): ResolvedDirection;
//# sourceMappingURL=resolve.d.ts.map