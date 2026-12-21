import type { Audience, Channel, EditSchool, Goal, Range } from './types.js';
/**
 * Typed copies of the quick-reference tables. Source files are named on each
 * table; when a table changes there, change it here in the same commit
 * (tests/direction/profiles.test.ts pins the two together for the values the
 * markdown states as numbers).
 */
export interface ChannelProfile {
    label: string;
    canvas: {
        width: number;
        height: number;
    };
    fps: number;
    runtimeSec: Range;
    cutsPerMin: Range;
    beatSec: Range;
    editSchool: EditSchool;
    hookDeadlineMs: number;
    patternInterruptEverySec: number;
    textAllowed: boolean;
    maxWordsPerFrame: number;
    minFontPx: number;
    bottomSafePx: number;
    burnedInCaptions: boolean;
    voiceoverWpm: Range | null;
    defaultGoal: Goal;
    notes: string[];
    /** Fields in this row that are judgment calls, not stated in the reference tables. */
    heuristics: string[];
}
/**
 * Sources: skills/video-design/SKILL.md "Channel quick reference",
 * skills/video-design/references/pacing.md "Cut rate by channel",
 * skills/video-design/references/typography.md "Safe zones",
 * skills/product-marketing/references/spectra-production-map.md "Channel specs".
 */
export declare const CHANNEL_PROFILES: Record<Channel, ChannelProfile>;
export interface AudienceProfile {
    label: string;
    style: 'cool' | 'warm' | 'bold';
    spotlight: 'auto' | 'off';
    musicDirection: string;
    musicBpm: Range;
    defaultChannel: Channel;
    wants: string[];
    avoid: string[];
    heuristics: string[];
}
/**
 * Sources: skills/product-marketing/references/audience-segmentation.md,
 * spectra-production-map.md "Polish (the audience -> preset mapping)",
 * skills/video-design/references/sound.md "Music by audience".
 */
export declare const AUDIENCE_PROFILES: Record<Audience, AudienceProfile>;
export interface GoalProfile {
    label: string;
    emotion: string;
    hook: string;
    structure: string[];
    cta: string;
    /** Where in the channel's runtime range to aim: 0 = shortest, 1 = longest. */
    runtimeBias: number;
    /** True when the video must end on an explicit call to action. */
    requiresCta: boolean;
}
/**
 * Sources: skills/video-design/SKILL.md (target emotion by funnel stage),
 * skills/product-marketing/SKILL.md. `runtimeBias` is a heuristic.
 */
export declare const GOAL_PROFILES: Record<Goal, GoalProfile>;
/** sound.md "Mixing": music -15 to -20 dBFS under VO, VO -6 to -3 dBFS. */
export declare const MUSIC_DBFS: Range;
export declare const VOICEOVER_DBFS: Range;
/** typography.md "Dwell time": minimum 1s per 13 characters. */
export declare const SEC_PER_CHAR: number;
//# sourceMappingURL=profiles.d.ts.map