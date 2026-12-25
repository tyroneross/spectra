export declare function assemble(input: unknown): {
    story: {
        id: string;
        fps: number;
        title: string;
        narration: {
            text: string;
            file: string;
            sceneId: string;
            offsetMs: number;
        }[];
        schemaVersion: 1;
        canvas: {
            width: number;
            height: number;
        };
        claims: {
            id: string;
            text: string;
            status: "supported" | "qualified" | "blocked";
            evidence: string[];
        }[];
        scenes: {
            id: string;
            durationMs: number;
            source: {
                input: string;
                evidence: string;
                startMs: number;
                kind: "capture";
                keepAudio: boolean;
                polish?: {
                    script: {
                        beats: {
                            id: string;
                            startMs: number;
                            endMs: number;
                            stepText?: string | undefined;
                            stepLabel?: string | undefined;
                            zoom?: {
                                cx: number;
                                cy: number;
                                scale: number;
                            } | undefined;
                        }[];
                        finalCaption?: string | undefined;
                    };
                    style?: "bold" | "cool" | "warm" | undefined;
                    spotlight?: {
                        focal: {
                            x: number;
                            y: number;
                            w: number;
                            h: number;
                        };
                        dim?: number | undefined;
                        blur?: number | undefined;
                        feather?: number | undefined;
                    } | undefined;
                } | undefined;
            } | {
                input: string;
                startMs: number;
                kind: "media";
                keepAudio: boolean;
                producer: string;
                sourcePath?: string | undefined;
            } | {
                input: string;
                kind: "still";
                producer: string;
            } | {
                entry: string;
                kind: "html";
                seed: number;
                props: Record<string, unknown>;
            };
            keyMessage: string;
            claimIds: string[];
            caption?: string | undefined;
        }[];
        sfx: {
            file: string;
            atMs: number;
        }[];
        music?: string | undefined;
        duckMusic?: boolean | undefined;
        audioTargets?: {
            musicDbfs: number;
            voiceoverDbfs: number;
        } | undefined;
        revisions?: {
            path: string;
            sha256: string;
        }[] | undefined;
        cache?: boolean | undefined;
    };
    notes: string[];
    preview: boolean;
    outDir: string | undefined;
};
export declare function produce(action: string, params: unknown): Promise<import("../pipeline/story.js").StoryResult | {
    story: {
        id: string;
        fps: number;
        title: string;
        narration: {
            text: string;
            file: string;
            sceneId: string;
            offsetMs: number;
        }[];
        schemaVersion: 1;
        canvas: {
            width: number;
            height: number;
        };
        claims: {
            id: string;
            text: string;
            status: "supported" | "qualified" | "blocked";
            evidence: string[];
        }[];
        scenes: {
            id: string;
            durationMs: number;
            source: {
                input: string;
                evidence: string;
                startMs: number;
                kind: "capture";
                keepAudio: boolean;
                polish?: {
                    script: {
                        beats: {
                            id: string;
                            startMs: number;
                            endMs: number;
                            stepText?: string | undefined;
                            stepLabel?: string | undefined;
                            zoom?: {
                                cx: number;
                                cy: number;
                                scale: number;
                            } | undefined;
                        }[];
                        finalCaption?: string | undefined;
                    };
                    style?: "bold" | "cool" | "warm" | undefined;
                    spotlight?: {
                        focal: {
                            x: number;
                            y: number;
                            w: number;
                            h: number;
                        };
                        dim?: number | undefined;
                        blur?: number | undefined;
                        feather?: number | undefined;
                    } | undefined;
                } | undefined;
            } | {
                input: string;
                startMs: number;
                kind: "media";
                keepAudio: boolean;
                producer: string;
                sourcePath?: string | undefined;
            } | {
                input: string;
                kind: "still";
                producer: string;
            } | {
                entry: string;
                kind: "html";
                seed: number;
                props: Record<string, unknown>;
            };
            keyMessage: string;
            claimIds: string[];
            caption?: string | undefined;
        }[];
        sfx: {
            file: string;
            atMs: number;
        }[];
        music?: string | undefined;
        duckMusic?: boolean | undefined;
        audioTargets?: {
            musicDbfs: number;
            voiceoverDbfs: number;
        } | undefined;
        revisions?: {
            path: string;
            sha256: string;
        }[] | undefined;
        cache?: boolean | undefined;
    };
    notes: string[];
    preview: boolean;
    outDir: string | undefined;
} | {
    channel: "docs" | "app-store" | "short-vertical" | "paid-social" | "linkedin" | "product-hunt" | "website-hero" | "youtube-demo" | "youtube-tutorial" | "sales-deck";
    brief: import("../index.js").DirectionBrief;
    story: {
        id: string;
        fps: number;
        title: string;
        narration: {
            text: string;
            file: string;
            sceneId: string;
            offsetMs: number;
        }[];
        schemaVersion: 1;
        canvas: {
            width: number;
            height: number;
        };
        claims: {
            id: string;
            text: string;
            status: "supported" | "qualified" | "blocked";
            evidence: string[];
        }[];
        scenes: {
            id: string;
            durationMs: number;
            source: {
                input: string;
                evidence: string;
                startMs: number;
                kind: "capture";
                keepAudio: boolean;
                polish?: {
                    script: {
                        beats: {
                            id: string;
                            startMs: number;
                            endMs: number;
                            stepText?: string | undefined;
                            stepLabel?: string | undefined;
                            zoom?: {
                                cx: number;
                                cy: number;
                                scale: number;
                            } | undefined;
                        }[];
                        finalCaption?: string | undefined;
                    };
                    style?: "bold" | "cool" | "warm" | undefined;
                    spotlight?: {
                        focal: {
                            x: number;
                            y: number;
                            w: number;
                            h: number;
                        };
                        dim?: number | undefined;
                        blur?: number | undefined;
                        feather?: number | undefined;
                    } | undefined;
                } | undefined;
            } | {
                input: string;
                startMs: number;
                kind: "media";
                keepAudio: boolean;
                producer: string;
                sourcePath?: string | undefined;
            } | {
                input: string;
                kind: "still";
                producer: string;
            } | {
                entry: string;
                kind: "html";
                seed: number;
                props: Record<string, unknown>;
            };
            keyMessage: string;
            claimIds: string[];
            caption?: string | undefined;
        }[];
        sfx: {
            file: string;
            atMs: number;
        }[];
        music?: string | undefined;
        duckMusic?: boolean | undefined;
        audioTargets?: {
            musicDbfs: number;
            voiceoverDbfs: number;
        } | undefined;
        revisions?: {
            path: string;
            sha256: string;
        }[] | undefined;
        cache?: boolean | undefined;
    };
    findings: import("../index.js").DirectionFinding[];
}[] | {
    notes: string[];
    result: import("../pipeline/story.js").StoryResult;
} | {
    channel: "docs" | "app-store" | "short-vertical" | "paid-social" | "linkedin" | "product-hunt" | "website-hero" | "youtube-demo" | "youtube-tutorial" | "sales-deck";
    findings: import("../index.js").DirectionFinding[];
    result: import("../pipeline/story.js").StoryResult;
}[]>;
//# sourceMappingURL=produce.d.ts.map