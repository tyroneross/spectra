/**
 * Direction: the deterministic bridge from "who is this video for and what
 * should it make them do" to concrete edit and render settings.
 *
 * The rules were prose-only in skills/video-design and skills/product-marketing
 * (an LLM had to read and apply them by hand). This module holds the same
 * tables as typed data so every host and model gets the same direction.
 */
export type Audience = 'developer' | 'enterprise' | 'investor' | 'smb' | 'consumer';
/** Funnel job of the video. */
export type Goal = 'awareness' | 'evaluation' | 'conversion' | 'onboarding' | 'retention';
/** Publishing placement (not the capture platform). */
export type Channel = 'short-vertical' | 'paid-social' | 'linkedin' | 'product-hunt' | 'app-store' | 'website-hero' | 'youtube-demo' | 'youtube-tutorial' | 'docs' | 'sales-deck';
export type EditSchool = 'tight' | 'blend' | 'breathe';
/** Where a value comes from, so a reader can tell a cited rule from a judgment call. */
export type Basis = 'reference' | 'heuristic';
export interface Range {
    min: number;
    max: number;
}
export interface DirectionInput {
    /** Free text: the brief, the user's request, a campaign note. */
    text?: string;
    audience?: Audience;
    goal?: Goal;
    channel?: Channel;
    /** Capture platform, used only as a weak prior for the audience. */
    platform?: 'web' | 'macos' | 'ios' | 'watchos' | 'terminal';
    /** Requested runtime in seconds, used as a weak prior for the channel. */
    durationSec?: number;
}
export interface Detected<T extends string> {
    value: T;
    /** 'explicit' = the caller passed it; 'detected' = found in text; 'assumed' = default, nothing found. */
    source: 'explicit' | 'detected' | 'assumed';
    /** 0..1. Explicit is 1; detected is the winning share of matched evidence; assumed is 0. */
    confidence: number;
    /** The words or signals that produced the value. */
    evidence: string[];
}
export interface DirectionBrief {
    audience: Detected<Audience>;
    goal: Detected<Goal>;
    channel: Detected<Channel>;
    /**
     * True when any of the three was assumed or weakly detected. A host should
     * state the assumption to the user (or ask) before spending render time.
     */
    needsConfirmation: boolean;
    /** One question per uncertain field, ready to show the user. */
    questions: string[];
}
export interface DirectionRender {
    style: 'cool' | 'warm' | 'bold';
    /** 'auto' = dark-crush spotlight on the focal window; 'off' = none. */
    spotlight: 'auto' | 'off';
    fps: number;
    canvas: {
        width: number;
        height: number;
    };
    zoom: {
        scale: number;
        preMs: number;
        postMs: number;
        easeInMs: number;
        easeOutMs: number;
    };
    fadeMs: number;
    /** 0 = no intro title card. */
    introCardMs: number;
    finalCaptionTailMs: number;
}
export interface DirectionProfile {
    schema: 'spectra.direction/v1';
    audience: Audience;
    goal: Goal;
    channel: Channel;
    editSchool: EditSchool;
    /** Settings the polish pipeline applies. */
    render: DirectionRender;
    /** Targets the script must meet; `lintScript` checks them. */
    pacing: {
        runtimeSec: Range;
        beatSec: Range;
        cutsPerMin: Range;
        /** The hook (first meaningful visual or line) must land by this time. */
        hookDeadlineMs: number;
        /** Longest stretch allowed without a visual change in long content; 0 = not applicable. */
        patternInterruptEverySec: number;
    };
    text: {
        allowed: boolean;
        maxWordsPerFrame: number;
        minFontPx: number;
        /** Reading time: seconds of dwell required per character of on-screen text. */
        secPerChar: number;
        /** Pixels to keep clear at the bottom of the canvas for platform chrome. */
        bottomSafePx: number;
        burnedInCaptions: boolean;
    };
    audio: {
        musicDirection: string;
        musicBpm: Range;
        musicDbfs: Range;
        voiceoverDbfs: Range;
        voiceoverWpm: Range | null;
    };
    story: {
        emotion: string;
        hook: string;
        structure: string[];
        cta: string;
        avoid: string[];
    };
    /** Which values are judgment calls rather than cited reference rules. */
    heuristics: string[];
    /** Why each major choice was made, with the reference file it came from. */
    rationale: string[];
}
export interface DirectionFinding {
    rule: 'runtime' | 'beat-length' | 'reading-time' | 'words-per-frame' | 'text-not-allowed' | 'hook-late' | 'missing-cta' | 'pattern-interrupt' | 'canvas-mismatch';
    severity: 'error' | 'warning' | 'info';
    beatId?: string;
    message: string;
    measured: number | string;
    expected: string;
}
//# sourceMappingURL=types.d.ts.map