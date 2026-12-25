export declare function sync(params: unknown): Promise<{
    root: string;
    revision: string;
    approved: boolean;
    plan: {
        sha256: string;
        existing: string | null;
        status: string;
        path: string;
        asset: "poster.png" | "master.mp4" | "captions.srt";
        previousSha256: string | null;
    }[];
    applied: boolean;
}>;
export declare function handoff(params: unknown): Promise<import("../media/apple-editor-handoff.js").AppleEditorHandoffResult>;
//# sourceMappingURL=placements.d.ts.map