import { z } from 'zod';
export declare function digestFile(path: string): Promise<string>;
export declare function saveJson(path: string, value: unknown): Promise<void>;
export declare const output: z.ZodObject<{
    outDir: z.ZodEffects<z.ZodString, string, string>;
}, "strip", z.ZodTypeAny, {
    outDir: string;
}, {
    outDir: string;
}>;
export declare function scanMaster(dir: string, fps?: number, signal?: AbortSignal): Promise<{
    verdict: string;
    sha256: string;
    selection: {
        indices: number[];
        sourceFps: number;
        complete: boolean;
    };
    input: string;
    sampledAt: string;
    engine: string;
    fps: number;
    frameCount: number;
    rangesMs?: import("../media/frame-secret-scan.js").FrameScanRange[];
    findings: import("../media/frame-secret-scan.js").FrameFinding[];
    unscannedReason?: string;
    longLines: number;
}>;
export declare function scanOutput(dir: string, fps?: number): Promise<{
    verdict: string;
    sha256: string;
    selection: {
        indices: number[];
        sourceFps: number;
        complete: boolean;
    };
    input: string;
    sampledAt: string;
    engine: string;
    fps: number;
    frameCount: number;
    rangesMs?: import("../media/frame-secret-scan.js").FrameScanRange[];
    findings: import("../media/frame-secret-scan.js").FrameFinding[];
    unscannedReason?: string;
    longLines: number;
}>;
export declare function inspect(dir: string): Promise<{
    revision: string;
    approved: boolean;
    issues: string[];
    scan: any;
    claims: {
        id: string;
        text: string;
        status: "supported" | "qualified" | "blocked";
        evidence: string[];
    }[];
    history: {
        at: string;
        outDir: string;
        revision: string;
        reviewer: string;
        comment: string;
        approve: boolean;
        claimsChecked: boolean;
        playbackChecked: boolean;
        sceneId?: string | undefined;
    }[];
    hashes: Record<string, string>;
    scenes: {
        id: string;
        message: string;
        caption: string | undefined;
        claimIds: string[];
        startMs: number;
        endMs: number;
        strip: string;
    }[];
}>;
export declare function review(action: string, params: unknown): Promise<{
    verdict: string;
    sha256: string;
    selection: {
        indices: number[];
        sourceFps: number;
        complete: boolean;
    };
    input: string;
    sampledAt: string;
    engine: string;
    fps: number;
    frameCount: number;
    rangesMs?: import("../media/frame-secret-scan.js").FrameScanRange[];
    findings: import("../media/frame-secret-scan.js").FrameFinding[];
    unscannedReason?: string;
    longLines: number;
} | {
    revision: string;
    approved: boolean;
    issues: string[];
    scan: any;
    claims: {
        id: string;
        text: string;
        status: "supported" | "qualified" | "blocked";
        evidence: string[];
    }[];
    history: {
        at: string;
        outDir: string;
        revision: string;
        reviewer: string;
        comment: string;
        approve: boolean;
        claimsChecked: boolean;
        playbackChecked: boolean;
        sceneId?: string | undefined;
    }[];
    hashes: Record<string, string>;
    scenes: {
        id: string;
        message: string;
        caption: string | undefined;
        claimIds: string[];
        startMs: number;
        endMs: number;
        strip: string;
    }[];
} | {
    destination: string;
    scan: {
        verdict: string;
        sha256: string;
        selection: {
            indices: number[];
            sourceFps: number;
            complete: boolean;
        };
        input: string;
        sampledAt: string;
        engine: string;
        fps: number;
        frameCount: number;
        rangesMs?: import("../media/frame-secret-scan.js").FrameScanRange[];
        findings: import("../media/frame-secret-scan.js").FrameFinding[];
        unscannedReason?: string;
        longLines: number;
    };
}>;
//# sourceMappingURL=review.d.ts.map