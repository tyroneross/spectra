/** Cache belongs to the output's parent, never a global or cross-project directory. */
export declare class SceneCache {
    private readonly version;
    private readonly dir;
    private constructor();
    static create(outDir: string, signal: AbortSignal): Promise<SceneCache>;
    key(settings: unknown): string;
    private safeRoot;
    restore(key: string, destination: string, expected: {
        width: number;
        height: number;
        frames: number;
    }, signal: AbortSignal): Promise<boolean>;
    store(key: string, source: string): Promise<void>;
}
//# sourceMappingURL=scene-cache.d.ts.map