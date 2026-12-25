import { z } from 'zod';
import { API_VERSION, type CoreApiOperation } from './wire.js';
export { API_VERSION };
export declare const apiVersion: 2;
export declare const jsonValueSchema: z.ZodType<unknown>;
export declare const platformSchema: z.ZodEnum<["web", "macos", "ios", "watchos", "terminal"]>;
export declare const libraryPlatformSchema: z.ZodEnum<["web", "macos", "ios", "watchos", "terminal", "unknown"]>;
export declare const captureModeSchema: z.ZodEnum<["full", "element", "region", "auto"]>;
export declare const capturePresetSchema: z.ZodEnum<["docs", "demo", "social", "app-store"]>;
export declare const captureQualitySchema: z.ZodEnum<["lossless", "high", "medium"]>;
export declare const videoCodecSchema: z.ZodEnum<["h264", "hevc"]>;
export declare const videoBitrateSchema: z.ZodEnum<["4M", "8M"]>;
export declare const recordingFpsSchema: z.ZodUnion<[z.ZodLiteral<30>, z.ZodLiteral<60>]>;
export declare const actionTypeSchema: z.ZodEnum<["click", "type", "clear", "select", "scroll", "hover", "focus"]>;
export declare const permissionKindSchema: z.ZodEnum<["accessibility", "screen-recording", "automation", "developer-tools"]>;
export declare const compositeSpotlightSchema: z.ZodEnum<["none", "a", "b"]>;
export declare const libraryCaptureTypeSchema: z.ZodEnum<["screenshot", "video", "walkthrough"]>;
export declare const libraryGroupBySchema: z.ZodEnum<["feature", "date", "component", "platform", "type"]>;
export declare const viewportSchema: z.ZodObject<{
    width: z.ZodNumber;
    height: z.ZodNumber;
    devicePixelRatio: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    width: number;
    height: number;
    devicePixelRatio?: number | undefined;
}, {
    width: number;
    height: number;
    devicePixelRatio?: number | undefined;
}>;
export declare const recordingCompositePaneSchema: z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    width: z.ZodNumber;
    height: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    width: number;
    height: number;
    x: number;
    y: number;
}, {
    width: number;
    height: number;
    x: number;
    y: number;
}>;
export declare const recordingCompositeOptionsSchema: z.ZodObject<{
    enabled: z.ZodOptional<z.ZodBoolean>;
    displayWidth: z.ZodOptional<z.ZodNumber>;
    displayHeight: z.ZodOptional<z.ZodNumber>;
    left: z.ZodOptional<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        width: number;
        height: number;
        x: number;
        y: number;
    }, {
        width: number;
        height: number;
        x: number;
        y: number;
    }>>;
    right: z.ZodOptional<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        width: number;
        height: number;
        x: number;
        y: number;
    }, {
        width: number;
        height: number;
        x: number;
        y: number;
    }>>;
}, "strip", z.ZodTypeAny, {
    left?: {
        width: number;
        height: number;
        x: number;
        y: number;
    } | undefined;
    right?: {
        width: number;
        height: number;
        x: number;
        y: number;
    } | undefined;
    enabled?: boolean | undefined;
    displayWidth?: number | undefined;
    displayHeight?: number | undefined;
}, {
    left?: {
        width: number;
        height: number;
        x: number;
        y: number;
    } | undefined;
    right?: {
        width: number;
        height: number;
        x: number;
        y: number;
    } | undefined;
    enabled?: boolean | undefined;
    displayWidth?: number | undefined;
    displayHeight?: number | undefined;
}>;
export declare const actionPlanStepSchema: z.ZodObject<{
    type: z.ZodEnum<["click", "type", "clear", "select", "scroll", "hover", "focus"]>;
    elementId: z.ZodString;
    value: z.ZodOptional<z.ZodString>;
    intent: z.ZodOptional<z.ZodString>;
    waitAfterMs: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    type: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
    elementId: string;
    intent?: string | undefined;
    value?: string | undefined;
    waitAfterMs?: number | undefined;
}, {
    type: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
    elementId: string;
    intent?: string | undefined;
    value?: string | undefined;
    waitAfterMs?: number | undefined;
}>;
export declare const healthParamsSchema: z.ZodObject<{
    includePermissions: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    includePermissions?: boolean | undefined;
}, {
    includePermissions?: boolean | undefined;
}>;
export declare const getPermissionsParamsSchema: z.ZodObject<{
    permissions: z.ZodOptional<z.ZodArray<z.ZodEnum<["accessibility", "screen-recording", "automation", "developer-tools"]>, "many">>;
}, "strip", z.ZodTypeAny, {
    permissions?: ("accessibility" | "screen-recording" | "automation" | "developer-tools")[] | undefined;
}, {
    permissions?: ("accessibility" | "screen-recording" | "automation" | "developer-tools")[] | undefined;
}>;
export declare const requestPermissionsParamsSchema: z.ZodObject<{
    permissions: z.ZodArray<z.ZodEnum<["accessibility", "screen-recording", "automation", "developer-tools"]>, "many">;
    prompt: z.ZodOptional<z.ZodBoolean>;
    openSettings: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    permissions: ("accessibility" | "screen-recording" | "automation" | "developer-tools")[];
    prompt?: boolean | undefined;
    openSettings?: boolean | undefined;
}, {
    permissions: ("accessibility" | "screen-recording" | "automation" | "developer-tools")[];
    prompt?: boolean | undefined;
    openSettings?: boolean | undefined;
}>;
export declare const listWindowsParamsSchema: z.ZodObject<{
    app: z.ZodOptional<z.ZodString>;
    title: z.ZodOptional<z.ZodString>;
    onScreenOnly: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    app?: string | undefined;
    title?: string | undefined;
    onScreenOnly?: boolean | undefined;
}, {
    app?: string | undefined;
    title?: string | undefined;
    onScreenOnly?: boolean | undefined;
}>;
export declare const createSessionParamsSchema: z.ZodObject<{
    target: z.ZodString;
    name: z.ZodOptional<z.ZodString>;
    record: z.ZodOptional<z.ZodBoolean>;
    repoPath: z.ZodOptional<z.ZodString>;
    pid: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    target: string;
    pid?: number | undefined;
    name?: string | undefined;
    record?: boolean | undefined;
    repoPath?: string | undefined;
}, {
    target: string;
    pid?: number | undefined;
    name?: string | undefined;
    record?: boolean | undefined;
    repoPath?: string | undefined;
}>;
export declare const listSessionsParamsSchema: z.ZodObject<{
    includeClosed: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    includeClosed?: boolean | undefined;
}, {
    includeClosed?: boolean | undefined;
}>;
export declare const sessionByIdParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    sessionId: string;
}, {
    sessionId: string;
}>;
export declare const recordLlmUsageParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
    usage: z.ZodType<unknown, z.ZodTypeDef, unknown>;
}, "strip", z.ZodTypeAny, {
    sessionId: string;
    usage?: unknown;
}, {
    sessionId: string;
    usage?: unknown;
}>;
export declare const snapshotParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
    screenshot: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    sessionId: string;
    screenshot?: boolean | undefined;
}, {
    sessionId: string;
    screenshot?: boolean | undefined;
}>;
export declare const observeParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
    screenshot: z.ZodOptional<z.ZodBoolean>;
    analyze: z.ZodOptional<z.ZodBoolean>;
    viewport: z.ZodOptional<z.ZodObject<{
        width: z.ZodNumber;
        height: z.ZodNumber;
        devicePixelRatio: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        width: number;
        height: number;
        devicePixelRatio?: number | undefined;
    }, {
        width: number;
        height: number;
        devicePixelRatio?: number | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    sessionId: string;
    screenshot?: boolean | undefined;
    viewport?: {
        width: number;
        height: number;
        devicePixelRatio?: number | undefined;
    } | undefined;
    analyze?: boolean | undefined;
}, {
    sessionId: string;
    screenshot?: boolean | undefined;
    viewport?: {
        width: number;
        height: number;
        devicePixelRatio?: number | undefined;
    } | undefined;
    analyze?: boolean | undefined;
}>;
export declare const actParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
    elementId: z.ZodString;
    action: z.ZodEnum<["click", "type", "clear", "select", "scroll", "hover", "focus"]>;
    value: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    action: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
    sessionId: string;
    elementId: string;
    value?: string | undefined;
}, {
    action: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
    sessionId: string;
    elementId: string;
    value?: string | undefined;
}>;
export declare const stepParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
    intent: z.ZodString;
}, "strip", z.ZodTypeAny, {
    intent: string;
    sessionId: string;
}, {
    intent: string;
    sessionId: string;
}>;
export declare const llmStepParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
    actions: z.ZodArray<z.ZodObject<{
        type: z.ZodEnum<["click", "type", "clear", "select", "scroll", "hover", "focus"]>;
        elementId: z.ZodString;
        value: z.ZodOptional<z.ZodString>;
        intent: z.ZodOptional<z.ZodString>;
        waitAfterMs: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        type: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
        elementId: string;
        intent?: string | undefined;
        value?: string | undefined;
        waitAfterMs?: number | undefined;
    }, {
        type: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
        elementId: string;
        intent?: string | undefined;
        value?: string | undefined;
        waitAfterMs?: number | undefined;
    }>, "many">;
    continueOnError: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    sessionId: string;
    actions: {
        type: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
        elementId: string;
        intent?: string | undefined;
        value?: string | undefined;
        waitAfterMs?: number | undefined;
    }[];
    continueOnError?: boolean | undefined;
}, {
    sessionId: string;
    actions: {
        type: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
        elementId: string;
        intent?: string | undefined;
        value?: string | undefined;
        waitAfterMs?: number | undefined;
    }[];
    continueOnError?: boolean | undefined;
}>;
export declare const walkthroughParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
    steps: z.ZodArray<z.ZodObject<{
        intent: z.ZodString;
        capture: z.ZodOptional<z.ZodBoolean>;
        waitMs: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        intent: string;
        capture?: boolean | undefined;
        waitMs?: number | undefined;
    }, {
        intent: string;
        capture?: boolean | undefined;
        waitMs?: number | undefined;
    }>, "many">;
    clean: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    sessionId: string;
    steps: {
        intent: string;
        capture?: boolean | undefined;
        waitMs?: number | undefined;
    }[];
    clean?: boolean | undefined;
}, {
    sessionId: string;
    steps: {
        intent: string;
        capture?: boolean | undefined;
        waitMs?: number | undefined;
    }[];
    clean?: boolean | undefined;
}>;
export declare const screenshotParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
    preset: z.ZodOptional<z.ZodEnum<["docs", "demo", "social", "app-store"]>>;
    mode: z.ZodOptional<z.ZodEnum<["full", "element", "region", "auto"]>>;
    elementId: z.ZodOptional<z.ZodString>;
    region: z.ZodOptional<z.ZodString>;
    aspectRatio: z.ZodOptional<z.ZodString>;
    clean: z.ZodOptional<z.ZodBoolean>;
    quality: z.ZodOptional<z.ZodEnum<["lossless", "high", "medium"]>>;
}, "strip", z.ZodTypeAny, {
    sessionId: string;
    region?: string | undefined;
    mode?: "full" | "element" | "region" | "auto" | undefined;
    preset?: "docs" | "demo" | "social" | "app-store" | undefined;
    quality?: "lossless" | "high" | "medium" | undefined;
    elementId?: string | undefined;
    aspectRatio?: string | undefined;
    clean?: boolean | undefined;
}, {
    sessionId: string;
    region?: string | undefined;
    mode?: "full" | "element" | "region" | "auto" | undefined;
    preset?: "docs" | "demo" | "social" | "app-store" | undefined;
    quality?: "lossless" | "high" | "medium" | undefined;
    elementId?: string | undefined;
    aspectRatio?: string | undefined;
    clean?: boolean | undefined;
}>;
export declare const startRecordingParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
    preset: z.ZodOptional<z.ZodEnum<["docs", "demo", "social", "app-store"]>>;
    fps: z.ZodOptional<z.ZodUnion<[z.ZodLiteral<30>, z.ZodLiteral<60>]>>;
    codec: z.ZodOptional<z.ZodEnum<["h264", "hevc"]>>;
    bitrate: z.ZodOptional<z.ZodEnum<["4M", "8M"]>>;
    hardware: z.ZodOptional<z.ZodBoolean>;
    captureAudio: z.ZodOptional<z.ZodBoolean>;
    captureMicrophone: z.ZodOptional<z.ZodBoolean>;
    captureCursor: z.ZodOptional<z.ZodBoolean>;
    composite: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodOptional<z.ZodBoolean>;
        displayWidth: z.ZodOptional<z.ZodNumber>;
        displayHeight: z.ZodOptional<z.ZodNumber>;
        left: z.ZodOptional<z.ZodObject<{
            x: z.ZodNumber;
            y: z.ZodNumber;
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            width: number;
            height: number;
            x: number;
            y: number;
        }, {
            width: number;
            height: number;
            x: number;
            y: number;
        }>>;
        right: z.ZodOptional<z.ZodObject<{
            x: z.ZodNumber;
            y: z.ZodNumber;
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            width: number;
            height: number;
            x: number;
            y: number;
        }, {
            width: number;
            height: number;
            x: number;
            y: number;
        }>>;
    }, "strip", z.ZodTypeAny, {
        left?: {
            width: number;
            height: number;
            x: number;
            y: number;
        } | undefined;
        right?: {
            width: number;
            height: number;
            x: number;
            y: number;
        } | undefined;
        enabled?: boolean | undefined;
        displayWidth?: number | undefined;
        displayHeight?: number | undefined;
    }, {
        left?: {
            width: number;
            height: number;
            x: number;
            y: number;
        } | undefined;
        right?: {
            width: number;
            height: number;
            x: number;
            y: number;
        } | undefined;
        enabled?: boolean | undefined;
        displayWidth?: number | undefined;
        displayHeight?: number | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    sessionId: string;
    preset?: "docs" | "demo" | "social" | "app-store" | undefined;
    codec?: "h264" | "hevc" | undefined;
    fps?: 60 | 30 | undefined;
    bitrate?: "4M" | "8M" | undefined;
    composite?: {
        left?: {
            width: number;
            height: number;
            x: number;
            y: number;
        } | undefined;
        right?: {
            width: number;
            height: number;
            x: number;
            y: number;
        } | undefined;
        enabled?: boolean | undefined;
        displayWidth?: number | undefined;
        displayHeight?: number | undefined;
    } | undefined;
    hardware?: boolean | undefined;
    captureAudio?: boolean | undefined;
    captureMicrophone?: boolean | undefined;
    captureCursor?: boolean | undefined;
}, {
    sessionId: string;
    preset?: "docs" | "demo" | "social" | "app-store" | undefined;
    codec?: "h264" | "hevc" | undefined;
    fps?: 60 | 30 | undefined;
    bitrate?: "4M" | "8M" | undefined;
    composite?: {
        left?: {
            width: number;
            height: number;
            x: number;
            y: number;
        } | undefined;
        right?: {
            width: number;
            height: number;
            x: number;
            y: number;
        } | undefined;
        enabled?: boolean | undefined;
        displayWidth?: number | undefined;
        displayHeight?: number | undefined;
    } | undefined;
    hardware?: boolean | undefined;
    captureAudio?: boolean | undefined;
    captureMicrophone?: boolean | undefined;
    captureCursor?: boolean | undefined;
}>;
export declare const stopRecordingParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
    preset: z.ZodOptional<z.ZodEnum<["docs", "demo", "social", "app-store"]>>;
}, "strip", z.ZodTypeAny, {
    sessionId: string;
    preset?: "docs" | "demo" | "social" | "app-store" | undefined;
}, {
    sessionId: string;
    preset?: "docs" | "demo" | "social" | "app-store" | undefined;
}>;
export declare const recordCompositeParamsSchema: z.ZodObject<{
    appA: z.ZodString;
    titleA: z.ZodOptional<z.ZodString>;
    labelA: z.ZodOptional<z.ZodString>;
    appB: z.ZodString;
    titleB: z.ZodOptional<z.ZodString>;
    labelB: z.ZodOptional<z.ZodString>;
    durationSeconds: z.ZodOptional<z.ZodNumber>;
    fps: z.ZodOptional<z.ZodNumber>;
    spotlight: z.ZodOptional<z.ZodEnum<["none", "a", "b"]>>;
    caption: z.ZodOptional<z.ZodString>;
    cursor: z.ZodOptional<z.ZodBoolean>;
    maxWidth: z.ZodOptional<z.ZodNumber>;
    crf: z.ZodOptional<z.ZodNumber>;
    outPath: z.ZodString;
    sessionId: z.ZodOptional<z.ZodString>;
    async: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    outPath: string;
    appA: string;
    appB: string;
    fps?: number | undefined;
    sessionId?: string | undefined;
    caption?: string | undefined;
    spotlight?: "none" | "a" | "b" | undefined;
    async?: boolean | undefined;
    titleA?: string | undefined;
    labelA?: string | undefined;
    titleB?: string | undefined;
    labelB?: string | undefined;
    durationSeconds?: number | undefined;
    cursor?: boolean | undefined;
    maxWidth?: number | undefined;
    crf?: number | undefined;
}, {
    outPath: string;
    appA: string;
    appB: string;
    fps?: number | undefined;
    sessionId?: string | undefined;
    caption?: string | undefined;
    spotlight?: "none" | "a" | "b" | undefined;
    async?: boolean | undefined;
    titleA?: string | undefined;
    labelA?: string | undefined;
    titleB?: string | undefined;
    labelB?: string | undefined;
    durationSeconds?: number | undefined;
    cursor?: boolean | undefined;
    maxWidth?: number | undefined;
    crf?: number | undefined;
}>;
export declare const getRecordingParamsSchema: z.ZodObject<{
    recordingId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    recordingId: string;
}, {
    recordingId: string;
}>;
export declare const analyzeParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
    viewport: z.ZodOptional<z.ZodObject<{
        width: z.ZodNumber;
        height: z.ZodNumber;
        devicePixelRatio: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        width: number;
        height: number;
        devicePixelRatio?: number | undefined;
    }, {
        width: number;
        height: number;
        devicePixelRatio?: number | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    sessionId: string;
    viewport?: {
        width: number;
        height: number;
        devicePixelRatio?: number | undefined;
    } | undefined;
}, {
    sessionId: string;
    viewport?: {
        width: number;
        height: number;
        devicePixelRatio?: number | undefined;
    } | undefined;
}>;
export declare const discoverParamsSchema: z.ZodObject<{
    sessionId: z.ZodString;
    maxDepth: z.ZodOptional<z.ZodNumber>;
    maxScreens: z.ZodOptional<z.ZodNumber>;
    captureStates: z.ZodOptional<z.ZodBoolean>;
    clean: z.ZodOptional<z.ZodBoolean>;
    outputDir: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    sessionId: string;
    maxDepth?: number | undefined;
    maxScreens?: number | undefined;
    clean?: boolean | undefined;
    captureStates?: boolean | undefined;
    outputDir?: string | undefined;
}, {
    sessionId: string;
    maxDepth?: number | undefined;
    maxScreens?: number | undefined;
    clean?: boolean | undefined;
    captureStates?: boolean | undefined;
    outputDir?: string | undefined;
}>;
export declare const terminalRecordParamsSchema: z.ZodObject<{
    command: z.ZodString;
    timeout: z.ZodOptional<z.ZodNumber>;
    watch_files: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    outputDir: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    command: string;
    timeout?: number | undefined;
    outputDir?: string | undefined;
    watch_files?: string[] | undefined;
}, {
    command: string;
    timeout?: number | undefined;
    outputDir?: string | undefined;
    watch_files?: string[] | undefined;
}>;
export declare const terminalReplayParamsSchema: z.ZodObject<{
    file: z.ZodString;
    search: z.ZodOptional<z.ZodString>;
    commands_only: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    file: string;
    search?: string | undefined;
    commands_only?: boolean | undefined;
}, {
    file: string;
    search?: string | undefined;
    commands_only?: boolean | undefined;
}>;
export declare const libraryParamsSchema: z.ZodDiscriminatedUnion<"action", [z.ZodObject<{
    action: z.ZodLiteral<"add">;
    sourcePath: z.ZodString;
    type: z.ZodOptional<z.ZodEnum<["screenshot", "video", "walkthrough"]>>;
    platform: z.ZodOptional<z.ZodEnum<["web", "macos", "ios", "watchos", "terminal", "unknown"]>>;
    url: z.ZodOptional<z.ZodString>;
    viewport: z.ZodOptional<z.ZodString>;
    selector: z.ZodOptional<z.ZodString>;
    deviceName: z.ZodOptional<z.ZodString>;
    title: z.ZodOptional<z.ZodString>;
    feature: z.ZodOptional<z.ZodString>;
    component: z.ZodOptional<z.ZodString>;
    tags: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    starred: z.ZodOptional<z.ZodBoolean>;
    walkthrough: z.ZodOptional<z.ZodObject<{
        step_count: z.ZodNumber;
        steps: z.ZodArray<z.ZodString, "many">;
    }, "strip", z.ZodTypeAny, {
        steps: string[];
        step_count: number;
    }, {
        steps: string[];
        step_count: number;
    }>>;
    durationMs: z.ZodOptional<z.ZodNumber>;
    gitBranch: z.ZodOptional<z.ZodString>;
    gitCommit: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    action: "add";
    sourcePath: string;
    type?: "screenshot" | "video" | "walkthrough" | undefined;
    durationMs?: number | undefined;
    url?: string | undefined;
    platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | "unknown" | undefined;
    title?: string | undefined;
    viewport?: string | undefined;
    walkthrough?: {
        steps: string[];
        step_count: number;
    } | undefined;
    selector?: string | undefined;
    feature?: string | undefined;
    component?: string | undefined;
    tags?: string[] | undefined;
    starred?: boolean | undefined;
    deviceName?: string | undefined;
    gitBranch?: string | undefined;
    gitCommit?: string | undefined;
}, {
    action: "add";
    sourcePath: string;
    type?: "screenshot" | "video" | "walkthrough" | undefined;
    durationMs?: number | undefined;
    url?: string | undefined;
    platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | "unknown" | undefined;
    title?: string | undefined;
    viewport?: string | undefined;
    walkthrough?: {
        steps: string[];
        step_count: number;
    } | undefined;
    selector?: string | undefined;
    feature?: string | undefined;
    component?: string | undefined;
    tags?: string[] | undefined;
    starred?: boolean | undefined;
    deviceName?: string | undefined;
    gitBranch?: string | undefined;
    gitCommit?: string | undefined;
}>, z.ZodObject<{
    tagsAny: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    tagsAll: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    feature: z.ZodOptional<z.ZodString>;
    component: z.ZodOptional<z.ZodString>;
    platform: z.ZodOptional<z.ZodEnum<["web", "macos", "ios", "watchos", "terminal", "unknown"]>>;
    type: z.ZodOptional<z.ZodEnum<["screenshot", "video", "walkthrough"]>>;
    since: z.ZodOptional<z.ZodString>;
    until: z.ZodOptional<z.ZodString>;
    starred: z.ZodOptional<z.ZodBoolean>;
    text: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodNumber>;
    action: z.ZodLiteral<"find">;
}, "strip", z.ZodTypeAny, {
    action: "find";
    type?: "screenshot" | "video" | "walkthrough" | undefined;
    text?: string | undefined;
    platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | "unknown" | undefined;
    feature?: string | undefined;
    component?: string | undefined;
    starred?: boolean | undefined;
    tagsAny?: string[] | undefined;
    tagsAll?: string[] | undefined;
    since?: string | undefined;
    until?: string | undefined;
    limit?: number | undefined;
}, {
    action: "find";
    type?: "screenshot" | "video" | "walkthrough" | undefined;
    text?: string | undefined;
    platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | "unknown" | undefined;
    feature?: string | undefined;
    component?: string | undefined;
    starred?: boolean | undefined;
    tagsAny?: string[] | undefined;
    tagsAll?: string[] | undefined;
    since?: string | undefined;
    until?: string | undefined;
    limit?: number | undefined;
}>, z.ZodObject<{
    action: z.ZodLiteral<"gallery">;
    groupBy: z.ZodOptional<z.ZodEnum<["feature", "date", "component", "platform", "type"]>>;
}, "strip", z.ZodTypeAny, {
    action: "gallery";
    groupBy?: "type" | "platform" | "date" | "feature" | "component" | undefined;
}, {
    action: "gallery";
    groupBy?: "type" | "platform" | "date" | "feature" | "component" | undefined;
}>, z.ZodObject<{
    action: z.ZodLiteral<"get">;
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    action: "get";
}, {
    id: string;
    action: "get";
}>, z.ZodObject<{
    action: z.ZodLiteral<"tag">;
    id: z.ZodString;
    tags: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    feature: z.ZodOptional<z.ZodString>;
    component: z.ZodOptional<z.ZodString>;
    starred: z.ZodOptional<z.ZodBoolean>;
    title: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    id: string;
    action: "tag";
    title?: string | undefined;
    feature?: string | undefined;
    component?: string | undefined;
    tags?: string[] | undefined;
    starred?: boolean | undefined;
}, {
    id: string;
    action: "tag";
    title?: string | undefined;
    feature?: string | undefined;
    component?: string | undefined;
    tags?: string[] | undefined;
    starred?: boolean | undefined;
}>, z.ZodObject<{
    action: z.ZodLiteral<"delete">;
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    action: "delete";
}, {
    id: string;
    action: "delete";
}>, z.ZodObject<{
    action: z.ZodLiteral<"status">;
}, "strip", z.ZodTypeAny, {
    action: "status";
}, {
    action: "status";
}>, z.ZodObject<{
    tagsAny: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    tagsAll: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    feature: z.ZodOptional<z.ZodString>;
    component: z.ZodOptional<z.ZodString>;
    platform: z.ZodOptional<z.ZodEnum<["web", "macos", "ios", "watchos", "terminal", "unknown"]>>;
    type: z.ZodOptional<z.ZodEnum<["screenshot", "video", "walkthrough"]>>;
    since: z.ZodOptional<z.ZodString>;
    until: z.ZodOptional<z.ZodString>;
    starred: z.ZodOptional<z.ZodBoolean>;
    text: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodNumber>;
    action: z.ZodLiteral<"export">;
    outDir: z.ZodString;
    flatten: z.ZodOptional<z.ZodBoolean>;
    manifest: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    action: "export";
    outDir: string;
    type?: "screenshot" | "video" | "walkthrough" | undefined;
    text?: string | undefined;
    flatten?: boolean | undefined;
    platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | "unknown" | undefined;
    manifest?: boolean | undefined;
    feature?: string | undefined;
    component?: string | undefined;
    starred?: boolean | undefined;
    tagsAny?: string[] | undefined;
    tagsAll?: string[] | undefined;
    since?: string | undefined;
    until?: string | undefined;
    limit?: number | undefined;
}, {
    action: "export";
    outDir: string;
    type?: "screenshot" | "video" | "walkthrough" | undefined;
    text?: string | undefined;
    flatten?: boolean | undefined;
    platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | "unknown" | undefined;
    manifest?: boolean | undefined;
    feature?: string | undefined;
    component?: string | undefined;
    starred?: boolean | undefined;
    tagsAny?: string[] | undefined;
    tagsAll?: string[] | undefined;
    since?: string | undefined;
    until?: string | undefined;
    limit?: number | undefined;
}>, z.ZodObject<{
    action: z.ZodLiteral<"migrate-from-showcase">;
    showcasePath: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    action: "migrate-from-showcase";
    showcasePath?: string | undefined;
}, {
    action: "migrate-from-showcase";
    showcasePath?: string | undefined;
}>]>;
export declare const autoRampDemoParamsSchema: z.ZodObject<{
    input: z.ZodString;
    out: z.ZodString;
    deadSpeed: z.ZodOptional<z.ZodNumber>;
    minDeadSec: z.ZodOptional<z.ZodNumber>;
    padSec: z.ZodOptional<z.ZodNumber>;
    threshold: z.ZodOptional<z.ZodNumber>;
    maxWidth: z.ZodOptional<z.ZodNumber>;
    crf: z.ZodOptional<z.ZodNumber>;
    fps: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    input: string;
    out: string;
    fps?: number | undefined;
    threshold?: number | undefined;
    maxWidth?: number | undefined;
    crf?: number | undefined;
    deadSpeed?: number | undefined;
    minDeadSec?: number | undefined;
    padSec?: number | undefined;
}, {
    input: string;
    out: string;
    fps?: number | undefined;
    threshold?: number | undefined;
    maxWidth?: number | undefined;
    crf?: number | undefined;
    deadSpeed?: number | undefined;
    minDeadSec?: number | undefined;
    padSec?: number | undefined;
}>;
export declare const demoParamsSchema: z.ZodDiscriminatedUnion<"action", [z.ZodObject<{
    action: z.ZodLiteral<"scan">;
    input: z.ZodString;
    threshold: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    action: "scan";
    input: string;
    threshold?: number | undefined;
}, {
    action: "scan";
    input: string;
    threshold?: number | undefined;
}>, z.ZodObject<{
    action: z.ZodLiteral<"polish">;
    spec: z.ZodObject<{
        canvas: z.ZodObject<{
            w: z.ZodNumber;
            h: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            w: number;
            h: number;
        }, {
            w: number;
            h: number;
        }>;
        fps: z.ZodOptional<z.ZodNumber>;
        segments: z.ZodArray<z.ZodObject<{
            input: z.ZodString;
            startSec: z.ZodNumber;
            durationSec: z.ZodNumber;
            focal: z.ZodObject<{
                x: z.ZodNumber;
                y: z.ZodNumber;
                w: z.ZodNumber;
                h: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                x: number;
                y: number;
                w: number;
                h: number;
            }, {
                x: number;
                y: number;
                w: number;
                h: number;
            }>;
            caption: z.ZodOptional<z.ZodString>;
            captionPngPath: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            input: string;
            focal: {
                x: number;
                y: number;
                w: number;
                h: number;
            };
            durationSec: number;
            startSec: number;
            caption?: string | undefined;
            captionPngPath?: string | undefined;
        }, {
            input: string;
            focal: {
                x: number;
                y: number;
                w: number;
                h: number;
            };
            durationSec: number;
            startSec: number;
            caption?: string | undefined;
            captionPngPath?: string | undefined;
        }>, "many">;
        speed: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        canvas: {
            w: number;
            h: number;
        };
        segments: {
            input: string;
            focal: {
                x: number;
                y: number;
                w: number;
                h: number;
            };
            durationSec: number;
            startSec: number;
            caption?: string | undefined;
            captionPngPath?: string | undefined;
        }[];
        fps?: number | undefined;
        speed?: number | undefined;
    }, {
        canvas: {
            w: number;
            h: number;
        };
        segments: {
            input: string;
            focal: {
                x: number;
                y: number;
                w: number;
                h: number;
            };
            durationSec: number;
            startSec: number;
            caption?: string | undefined;
            captionPngPath?: string | undefined;
        }[];
        fps?: number | undefined;
        speed?: number | undefined;
    }>;
    out: z.ZodString;
}, "strip", z.ZodTypeAny, {
    action: "polish";
    out: string;
    spec: {
        canvas: {
            w: number;
            h: number;
        };
        segments: {
            input: string;
            focal: {
                x: number;
                y: number;
                w: number;
                h: number;
            };
            durationSec: number;
            startSec: number;
            caption?: string | undefined;
            captionPngPath?: string | undefined;
        }[];
        fps?: number | undefined;
        speed?: number | undefined;
    };
}, {
    action: "polish";
    out: string;
    spec: {
        canvas: {
            w: number;
            h: number;
        };
        segments: {
            input: string;
            focal: {
                x: number;
                y: number;
                w: number;
                h: number;
            };
            durationSec: number;
            startSec: number;
            caption?: string | undefined;
            captionPngPath?: string | undefined;
        }[];
        fps?: number | undefined;
        speed?: number | undefined;
    };
}>, z.ZodObject<{
    input: z.ZodString;
    out: z.ZodString;
    deadSpeed: z.ZodOptional<z.ZodNumber>;
    minDeadSec: z.ZodOptional<z.ZodNumber>;
    padSec: z.ZodOptional<z.ZodNumber>;
    threshold: z.ZodOptional<z.ZodNumber>;
    maxWidth: z.ZodOptional<z.ZodNumber>;
    crf: z.ZodOptional<z.ZodNumber>;
    fps: z.ZodOptional<z.ZodNumber>;
    action: z.ZodLiteral<"auto-ramp">;
}, "strip", z.ZodTypeAny, {
    action: "auto-ramp";
    input: string;
    out: string;
    fps?: number | undefined;
    threshold?: number | undefined;
    maxWidth?: number | undefined;
    crf?: number | undefined;
    deadSpeed?: number | undefined;
    minDeadSec?: number | undefined;
    padSec?: number | undefined;
}, {
    action: "auto-ramp";
    input: string;
    out: string;
    fps?: number | undefined;
    threshold?: number | undefined;
    maxWidth?: number | undefined;
    crf?: number | undefined;
    deadSpeed?: number | undefined;
    minDeadSec?: number | undefined;
    padSec?: number | undefined;
}>, z.ZodObject<{
    appA: z.ZodString;
    titleA: z.ZodOptional<z.ZodString>;
    labelA: z.ZodOptional<z.ZodString>;
    appB: z.ZodString;
    titleB: z.ZodOptional<z.ZodString>;
    labelB: z.ZodOptional<z.ZodString>;
    durationSeconds: z.ZodOptional<z.ZodNumber>;
    fps: z.ZodOptional<z.ZodNumber>;
    spotlight: z.ZodOptional<z.ZodEnum<["none", "a", "b"]>>;
    caption: z.ZodOptional<z.ZodString>;
    cursor: z.ZodOptional<z.ZodBoolean>;
    maxWidth: z.ZodOptional<z.ZodNumber>;
    crf: z.ZodOptional<z.ZodNumber>;
    outPath: z.ZodString;
    sessionId: z.ZodOptional<z.ZodString>;
    async: z.ZodOptional<z.ZodBoolean>;
    action: z.ZodLiteral<"record-composite">;
}, "strip", z.ZodTypeAny, {
    action: "record-composite";
    outPath: string;
    appA: string;
    appB: string;
    fps?: number | undefined;
    sessionId?: string | undefined;
    caption?: string | undefined;
    spotlight?: "none" | "a" | "b" | undefined;
    async?: boolean | undefined;
    titleA?: string | undefined;
    labelA?: string | undefined;
    titleB?: string | undefined;
    labelB?: string | undefined;
    durationSeconds?: number | undefined;
    cursor?: boolean | undefined;
    maxWidth?: number | undefined;
    crf?: number | undefined;
}, {
    action: "record-composite";
    outPath: string;
    appA: string;
    appB: string;
    fps?: number | undefined;
    sessionId?: string | undefined;
    caption?: string | undefined;
    spotlight?: "none" | "a" | "b" | undefined;
    async?: boolean | undefined;
    titleA?: string | undefined;
    labelA?: string | undefined;
    titleB?: string | undefined;
    labelB?: string | undefined;
    durationSeconds?: number | undefined;
    cursor?: boolean | undefined;
    maxWidth?: number | undefined;
    crf?: number | undefined;
}>, z.ZodObject<{
    action: z.ZodLiteral<"polish-clip">;
    style: z.ZodOptional<z.ZodEnum<["cool", "warm", "bold"]>>;
    autoFocus: z.ZodOptional<z.ZodUnion<[z.ZodBoolean, z.ZodObject<{
        app: z.ZodOptional<z.ZodString>;
        title: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        app?: string | undefined;
        title?: string | undefined;
    }, {
        app?: string | undefined;
        title?: string | undefined;
    }>]>>;
    input: z.ZodString;
    clicksJson: z.ZodUnion<[z.ZodString, z.ZodArray<z.ZodObject<{
        tMs: z.ZodNumber;
        cx: z.ZodNumber;
        cy: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        cx: number;
        cy: number;
        tMs: number;
    }, {
        cx: number;
        cy: number;
        tMs: number;
    }>, "many">, z.ZodObject<{
        clicks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            tMs: z.ZodNumber;
            cx: z.ZodNumber;
            cy: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            cx: number;
            cy: number;
            tMs: number;
        }, {
            cx: number;
            cy: number;
            tMs: number;
        }>, "many">>;
        cursorPath: z.ZodOptional<z.ZodArray<z.ZodObject<{
            tMs: z.ZodNumber;
            cx: z.ZodNumber;
            cy: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            cx: number;
            cy: number;
            tMs: number;
        }, {
            cx: number;
            cy: number;
            tMs: number;
        }>, "many">>;
    }, "strip", z.ZodTypeAny, {
        cursorPath?: {
            cx: number;
            cy: number;
            tMs: number;
        }[] | undefined;
        clicks?: {
            cx: number;
            cy: number;
            tMs: number;
        }[] | undefined;
    }, {
        cursorPath?: {
            cx: number;
            cy: number;
            tMs: number;
        }[] | undefined;
        clicks?: {
            cx: number;
            cy: number;
            tMs: number;
        }[] | undefined;
    }>]>;
    caption: z.ZodOptional<z.ZodString>;
    out: z.ZodString;
    fps: z.ZodOptional<z.ZodNumber>;
    spotlight: z.ZodOptional<z.ZodObject<{
        focal: z.ZodObject<{
            x: z.ZodNumber;
            y: z.ZodNumber;
            w: z.ZodNumber;
            h: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            x: number;
            y: number;
            w: number;
            h: number;
        }, {
            x: number;
            y: number;
            w: number;
            h: number;
        }>;
        dim: z.ZodOptional<z.ZodNumber>;
        blur: z.ZodOptional<z.ZodNumber>;
        feather: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        focal: {
            x: number;
            y: number;
            w: number;
            h: number;
        };
        dim?: number | undefined;
        blur?: number | undefined;
        feather?: number | undefined;
    }, {
        focal: {
            x: number;
            y: number;
            w: number;
            h: number;
        };
        dim?: number | undefined;
        blur?: number | undefined;
        feather?: number | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    action: "polish-clip";
    input: string;
    out: string;
    clicksJson: string | {
        cx: number;
        cy: number;
        tMs: number;
    }[] | {
        cursorPath?: {
            cx: number;
            cy: number;
            tMs: number;
        }[] | undefined;
        clicks?: {
            cx: number;
            cy: number;
            tMs: number;
        }[] | undefined;
    };
    fps?: number | undefined;
    caption?: string | undefined;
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
    autoFocus?: boolean | {
        app?: string | undefined;
        title?: string | undefined;
    } | undefined;
}, {
    action: "polish-clip";
    input: string;
    out: string;
    clicksJson: string | {
        cx: number;
        cy: number;
        tMs: number;
    }[] | {
        cursorPath?: {
            cx: number;
            cy: number;
            tMs: number;
        }[] | undefined;
        clicks?: {
            cx: number;
            cy: number;
            tMs: number;
        }[] | undefined;
    };
    fps?: number | undefined;
    caption?: string | undefined;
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
    autoFocus?: boolean | {
        app?: string | undefined;
        title?: string | undefined;
    } | undefined;
}>, z.ZodObject<{
    action: z.ZodLiteral<"polish-script">;
    style: z.ZodOptional<z.ZodEnum<["cool", "warm", "bold"]>>;
    autoFocus: z.ZodOptional<z.ZodUnion<[z.ZodBoolean, z.ZodObject<{
        app: z.ZodOptional<z.ZodString>;
        title: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        app?: string | undefined;
        title?: string | undefined;
    }, {
        app?: string | undefined;
        title?: string | undefined;
    }>]>>;
    spotlight: z.ZodOptional<z.ZodObject<{
        focal: z.ZodObject<{
            x: z.ZodNumber;
            y: z.ZodNumber;
            w: z.ZodNumber;
            h: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            x: number;
            y: number;
            w: number;
            h: number;
        }, {
            x: number;
            y: number;
            w: number;
            h: number;
        }>;
        dim: z.ZodOptional<z.ZodNumber>;
        blur: z.ZodOptional<z.ZodNumber>;
        feather: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        focal: {
            x: number;
            y: number;
            w: number;
            h: number;
        };
        dim?: number | undefined;
        blur?: number | undefined;
        feather?: number | undefined;
    }, {
        focal: {
            x: number;
            y: number;
            w: number;
            h: number;
        };
        dim?: number | undefined;
        blur?: number | undefined;
        feather?: number | undefined;
    }>>;
    input: z.ZodString;
    script: z.ZodObject<{
        title: z.ZodOptional<z.ZodString>;
        finalCaption: z.ZodOptional<z.ZodString>;
        beats: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            stepLabel: z.ZodOptional<z.ZodString>;
            stepText: z.ZodOptional<z.ZodString>;
            startMs: z.ZodNumber;
            endMs: z.ZodNumber;
            zoom: z.ZodOptional<z.ZodObject<{
                cx: z.ZodNumber;
                cy: z.ZodNumber;
                scale: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                cx: number;
                cy: number;
                scale: number;
            }, {
                cx: number;
                cy: number;
                scale: number;
            }>>;
            sound: z.ZodOptional<z.ZodObject<{
                file: z.ZodString;
                offsetMs: z.ZodOptional<z.ZodNumber>;
            }, "strip", z.ZodTypeAny, {
                file: string;
                offsetMs?: number | undefined;
            }, {
                file: string;
                offsetMs?: number | undefined;
            }>>;
            action: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<["search", "click", "scroll", "navigate", "hold"]>;
                target: z.ZodOptional<z.ZodString>;
                value: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            }, {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            }>>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            startMs: number;
            endMs: number;
            action?: {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            } | undefined;
            stepText?: string | undefined;
            stepLabel?: string | undefined;
            zoom?: {
                cx: number;
                cy: number;
                scale: number;
            } | undefined;
            sound?: {
                file: string;
                offsetMs?: number | undefined;
            } | undefined;
        }, {
            id: string;
            startMs: number;
            endMs: number;
            action?: {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            } | undefined;
            stepText?: string | undefined;
            stepLabel?: string | undefined;
            zoom?: {
                cx: number;
                cy: number;
                scale: number;
            } | undefined;
            sound?: {
                file: string;
                offsetMs?: number | undefined;
            } | undefined;
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        beats: {
            id: string;
            startMs: number;
            endMs: number;
            action?: {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            } | undefined;
            stepText?: string | undefined;
            stepLabel?: string | undefined;
            zoom?: {
                cx: number;
                cy: number;
                scale: number;
            } | undefined;
            sound?: {
                file: string;
                offsetMs?: number | undefined;
            } | undefined;
        }[];
        title?: string | undefined;
        finalCaption?: string | undefined;
    }, {
        beats: {
            id: string;
            startMs: number;
            endMs: number;
            action?: {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            } | undefined;
            stepText?: string | undefined;
            stepLabel?: string | undefined;
            zoom?: {
                cx: number;
                cy: number;
                scale: number;
            } | undefined;
            sound?: {
                file: string;
                offsetMs?: number | undefined;
            } | undefined;
        }[];
        title?: string | undefined;
        finalCaption?: string | undefined;
    }>;
    out: z.ZodString;
    fps: z.ZodOptional<z.ZodNumber>;
    voiceover: z.ZodOptional<z.ZodString>;
    music: z.ZodOptional<z.ZodString>;
    sfx: z.ZodOptional<z.ZodArray<z.ZodObject<{
        atMs: z.ZodNumber;
        file: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        file: string;
        atMs: number;
    }, {
        file: string;
        atMs: number;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    action: "polish-script";
    input: string;
    out: string;
    script: {
        beats: {
            id: string;
            startMs: number;
            endMs: number;
            action?: {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            } | undefined;
            stepText?: string | undefined;
            stepLabel?: string | undefined;
            zoom?: {
                cx: number;
                cy: number;
                scale: number;
            } | undefined;
            sound?: {
                file: string;
                offsetMs?: number | undefined;
            } | undefined;
        }[];
        title?: string | undefined;
        finalCaption?: string | undefined;
    };
    fps?: number | undefined;
    style?: "bold" | "cool" | "warm" | undefined;
    voiceover?: string | undefined;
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
    music?: string | undefined;
    sfx?: {
        file: string;
        atMs: number;
    }[] | undefined;
    autoFocus?: boolean | {
        app?: string | undefined;
        title?: string | undefined;
    } | undefined;
}, {
    action: "polish-script";
    input: string;
    out: string;
    script: {
        beats: {
            id: string;
            startMs: number;
            endMs: number;
            action?: {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            } | undefined;
            stepText?: string | undefined;
            stepLabel?: string | undefined;
            zoom?: {
                cx: number;
                cy: number;
                scale: number;
            } | undefined;
            sound?: {
                file: string;
                offsetMs?: number | undefined;
            } | undefined;
        }[];
        title?: string | undefined;
        finalCaption?: string | undefined;
    };
    fps?: number | undefined;
    style?: "bold" | "cool" | "warm" | undefined;
    voiceover?: string | undefined;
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
    music?: string | undefined;
    sfx?: {
        file: string;
        atMs: number;
    }[] | undefined;
    autoFocus?: boolean | {
        app?: string | undefined;
        title?: string | undefined;
    } | undefined;
}>, z.ZodObject<{
    action: z.ZodLiteral<"run-script">;
    script: z.ZodObject<{
        title: z.ZodOptional<z.ZodString>;
        finalCaption: z.ZodOptional<z.ZodString>;
        beats: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            stepLabel: z.ZodOptional<z.ZodString>;
            stepText: z.ZodOptional<z.ZodString>;
            startMs: z.ZodNumber;
            endMs: z.ZodNumber;
            zoom: z.ZodOptional<z.ZodObject<{
                cx: z.ZodNumber;
                cy: z.ZodNumber;
                scale: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                cx: number;
                cy: number;
                scale: number;
            }, {
                cx: number;
                cy: number;
                scale: number;
            }>>;
            sound: z.ZodOptional<z.ZodObject<{
                file: z.ZodString;
                offsetMs: z.ZodOptional<z.ZodNumber>;
            }, "strip", z.ZodTypeAny, {
                file: string;
                offsetMs?: number | undefined;
            }, {
                file: string;
                offsetMs?: number | undefined;
            }>>;
            action: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<["search", "click", "scroll", "navigate", "hold"]>;
                target: z.ZodOptional<z.ZodString>;
                value: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            }, {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            }>>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            startMs: number;
            endMs: number;
            action?: {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            } | undefined;
            stepText?: string | undefined;
            stepLabel?: string | undefined;
            zoom?: {
                cx: number;
                cy: number;
                scale: number;
            } | undefined;
            sound?: {
                file: string;
                offsetMs?: number | undefined;
            } | undefined;
        }, {
            id: string;
            startMs: number;
            endMs: number;
            action?: {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            } | undefined;
            stepText?: string | undefined;
            stepLabel?: string | undefined;
            zoom?: {
                cx: number;
                cy: number;
                scale: number;
            } | undefined;
            sound?: {
                file: string;
                offsetMs?: number | undefined;
            } | undefined;
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        beats: {
            id: string;
            startMs: number;
            endMs: number;
            action?: {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            } | undefined;
            stepText?: string | undefined;
            stepLabel?: string | undefined;
            zoom?: {
                cx: number;
                cy: number;
                scale: number;
            } | undefined;
            sound?: {
                file: string;
                offsetMs?: number | undefined;
            } | undefined;
        }[];
        title?: string | undefined;
        finalCaption?: string | undefined;
    }, {
        beats: {
            id: string;
            startMs: number;
            endMs: number;
            action?: {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            } | undefined;
            stepText?: string | undefined;
            stepLabel?: string | undefined;
            zoom?: {
                cx: number;
                cy: number;
                scale: number;
            } | undefined;
            sound?: {
                file: string;
                offsetMs?: number | undefined;
            } | undefined;
        }[];
        title?: string | undefined;
        finalCaption?: string | undefined;
    }>;
    cdpUrl: z.ZodString;
}, "strip", z.ZodTypeAny, {
    action: "run-script";
    script: {
        beats: {
            id: string;
            startMs: number;
            endMs: number;
            action?: {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            } | undefined;
            stepText?: string | undefined;
            stepLabel?: string | undefined;
            zoom?: {
                cx: number;
                cy: number;
                scale: number;
            } | undefined;
            sound?: {
                file: string;
                offsetMs?: number | undefined;
            } | undefined;
        }[];
        title?: string | undefined;
        finalCaption?: string | undefined;
    };
    cdpUrl: string;
}, {
    action: "run-script";
    script: {
        beats: {
            id: string;
            startMs: number;
            endMs: number;
            action?: {
                kind: "click" | "scroll" | "search" | "navigate" | "hold";
                value?: string | undefined;
                target?: string | undefined;
            } | undefined;
            stepText?: string | undefined;
            stepLabel?: string | undefined;
            zoom?: {
                cx: number;
                cy: number;
                scale: number;
            } | undefined;
            sound?: {
                file: string;
                offsetMs?: number | undefined;
            } | undefined;
        }[];
        title?: string | undefined;
        finalCaption?: string | undefined;
    };
    cdpUrl: string;
}>, z.ZodObject<{
    action: z.ZodLiteral<"compose">;
    storyPath: z.ZodEffects<z.ZodString, string, string>;
    outDir: z.ZodEffects<z.ZodString, string, string>;
}, "strict", z.ZodTypeAny, {
    action: "compose";
    outDir: string;
    storyPath: string;
}, {
    action: "compose";
    outDir: string;
    storyPath: string;
}>, z.ZodObject<{
    action: z.ZodLiteral<"compose-status">;
    outDir: z.ZodEffects<z.ZodString, string, string>;
}, "strict", z.ZodTypeAny, {
    action: "compose-status";
    outDir: string;
}, {
    action: "compose-status";
    outDir: string;
}>]>;
export declare const computerUseParamsSchema: z.ZodDiscriminatedUnion<"action", [z.ZodObject<{
    action: z.ZodLiteral<"snapshot">;
    app: z.ZodOptional<z.ZodString>;
    pid: z.ZodOptional<z.ZodNumber>;
    sessionId: z.ZodOptional<z.ZodString>;
    threshold: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    action: "snapshot";
    sessionId?: string | undefined;
    pid?: number | undefined;
    app?: string | undefined;
    threshold?: number | undefined;
}, {
    action: "snapshot";
    sessionId?: string | undefined;
    pid?: number | undefined;
    app?: string | undefined;
    threshold?: number | undefined;
}>, z.ZodObject<{
    action: z.ZodLiteral<"act">;
    app: z.ZodOptional<z.ZodString>;
    pid: z.ZodOptional<z.ZodNumber>;
    sessionId: z.ZodOptional<z.ZodString>;
    op: z.ZodDiscriminatedUnion<"kind", [z.ZodObject<{
        kind: z.ZodLiteral<"click">;
        role: z.ZodOptional<z.ZodString>;
        label: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        label: string;
        kind: "click";
        role?: string | undefined;
    }, {
        label: string;
        kind: "click";
        role?: string | undefined;
    }>, z.ZodObject<{
        kind: z.ZodLiteral<"set-value">;
        label: z.ZodString;
        value: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        label: string;
        value: string;
        kind: "set-value";
    }, {
        label: string;
        value: string;
        kind: "set-value";
    }>, z.ZodObject<{
        kind: z.ZodLiteral<"key">;
        key: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        key: string;
        kind: "key";
    }, {
        key: string;
        kind: "key";
    }>]>;
}, "strip", z.ZodTypeAny, {
    action: "act";
    op: {
        label: string;
        kind: "click";
        role?: string | undefined;
    } | {
        label: string;
        value: string;
        kind: "set-value";
    } | {
        key: string;
        kind: "key";
    };
    sessionId?: string | undefined;
    pid?: number | undefined;
    app?: string | undefined;
}, {
    action: "act";
    op: {
        label: string;
        kind: "click";
        role?: string | undefined;
    } | {
        label: string;
        value: string;
        kind: "set-value";
    } | {
        key: string;
        kind: "key";
    };
    sessionId?: string | undefined;
    pid?: number | undefined;
    app?: string | undefined;
}>, z.ZodObject<{
    action: z.ZodLiteral<"fill-form">;
    app: z.ZodOptional<z.ZodString>;
    pid: z.ZodOptional<z.ZodNumber>;
    sessionId: z.ZodOptional<z.ZodString>;
    fields: z.ZodRecord<z.ZodString, z.ZodString>;
}, "strip", z.ZodTypeAny, {
    action: "fill-form";
    fields: Record<string, string>;
    sessionId?: string | undefined;
    pid?: number | undefined;
    app?: string | undefined;
}, {
    action: "fill-form";
    fields: Record<string, string>;
    sessionId?: string | undefined;
    pid?: number | undefined;
    app?: string | undefined;
}>]>;
export declare const operationParamSchemas: {
    health: z.ZodObject<{
        includePermissions: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        includePermissions?: boolean | undefined;
    }, {
        includePermissions?: boolean | undefined;
    }>;
    getPermissions: z.ZodObject<{
        permissions: z.ZodOptional<z.ZodArray<z.ZodEnum<["accessibility", "screen-recording", "automation", "developer-tools"]>, "many">>;
    }, "strip", z.ZodTypeAny, {
        permissions?: ("accessibility" | "screen-recording" | "automation" | "developer-tools")[] | undefined;
    }, {
        permissions?: ("accessibility" | "screen-recording" | "automation" | "developer-tools")[] | undefined;
    }>;
    requestPermissions: z.ZodObject<{
        permissions: z.ZodArray<z.ZodEnum<["accessibility", "screen-recording", "automation", "developer-tools"]>, "many">;
        prompt: z.ZodOptional<z.ZodBoolean>;
        openSettings: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        permissions: ("accessibility" | "screen-recording" | "automation" | "developer-tools")[];
        prompt?: boolean | undefined;
        openSettings?: boolean | undefined;
    }, {
        permissions: ("accessibility" | "screen-recording" | "automation" | "developer-tools")[];
        prompt?: boolean | undefined;
        openSettings?: boolean | undefined;
    }>;
    listWindows: z.ZodObject<{
        app: z.ZodOptional<z.ZodString>;
        title: z.ZodOptional<z.ZodString>;
        onScreenOnly: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        app?: string | undefined;
        title?: string | undefined;
        onScreenOnly?: boolean | undefined;
    }, {
        app?: string | undefined;
        title?: string | undefined;
        onScreenOnly?: boolean | undefined;
    }>;
    createSession: z.ZodObject<{
        target: z.ZodString;
        name: z.ZodOptional<z.ZodString>;
        record: z.ZodOptional<z.ZodBoolean>;
        repoPath: z.ZodOptional<z.ZodString>;
        pid: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        target: string;
        pid?: number | undefined;
        name?: string | undefined;
        record?: boolean | undefined;
        repoPath?: string | undefined;
    }, {
        target: string;
        pid?: number | undefined;
        name?: string | undefined;
        record?: boolean | undefined;
        repoPath?: string | undefined;
    }>;
    listSessions: z.ZodObject<{
        includeClosed: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        includeClosed?: boolean | undefined;
    }, {
        includeClosed?: boolean | undefined;
    }>;
    getSession: z.ZodObject<{
        sessionId: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
    }, {
        sessionId: string;
    }>;
    getRun: z.ZodObject<{
        sessionId: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
    }, {
        sessionId: string;
    }>;
    closeSession: z.ZodObject<{
        sessionId: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
    }, {
        sessionId: string;
    }>;
    closeAllSessions: z.ZodOptional<z.ZodVoid>;
    recordLlmUsage: z.ZodObject<{
        sessionId: z.ZodString;
        usage: z.ZodType<unknown, z.ZodTypeDef, unknown>;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
        usage?: unknown;
    }, {
        sessionId: string;
        usage?: unknown;
    }>;
    snapshot: z.ZodObject<{
        sessionId: z.ZodString;
        screenshot: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
        screenshot?: boolean | undefined;
    }, {
        sessionId: string;
        screenshot?: boolean | undefined;
    }>;
    observe: z.ZodObject<{
        sessionId: z.ZodString;
        screenshot: z.ZodOptional<z.ZodBoolean>;
        analyze: z.ZodOptional<z.ZodBoolean>;
        viewport: z.ZodOptional<z.ZodObject<{
            width: z.ZodNumber;
            height: z.ZodNumber;
            devicePixelRatio: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            width: number;
            height: number;
            devicePixelRatio?: number | undefined;
        }, {
            width: number;
            height: number;
            devicePixelRatio?: number | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
        screenshot?: boolean | undefined;
        viewport?: {
            width: number;
            height: number;
            devicePixelRatio?: number | undefined;
        } | undefined;
        analyze?: boolean | undefined;
    }, {
        sessionId: string;
        screenshot?: boolean | undefined;
        viewport?: {
            width: number;
            height: number;
            devicePixelRatio?: number | undefined;
        } | undefined;
        analyze?: boolean | undefined;
    }>;
    act: z.ZodObject<{
        sessionId: z.ZodString;
        elementId: z.ZodString;
        action: z.ZodEnum<["click", "type", "clear", "select", "scroll", "hover", "focus"]>;
        value: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        action: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
        sessionId: string;
        elementId: string;
        value?: string | undefined;
    }, {
        action: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
        sessionId: string;
        elementId: string;
        value?: string | undefined;
    }>;
    step: z.ZodObject<{
        sessionId: z.ZodString;
        intent: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        intent: string;
        sessionId: string;
    }, {
        intent: string;
        sessionId: string;
    }>;
    llmStep: z.ZodObject<{
        sessionId: z.ZodString;
        actions: z.ZodArray<z.ZodObject<{
            type: z.ZodEnum<["click", "type", "clear", "select", "scroll", "hover", "focus"]>;
            elementId: z.ZodString;
            value: z.ZodOptional<z.ZodString>;
            intent: z.ZodOptional<z.ZodString>;
            waitAfterMs: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            type: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
            elementId: string;
            intent?: string | undefined;
            value?: string | undefined;
            waitAfterMs?: number | undefined;
        }, {
            type: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
            elementId: string;
            intent?: string | undefined;
            value?: string | undefined;
            waitAfterMs?: number | undefined;
        }>, "many">;
        continueOnError: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
        actions: {
            type: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
            elementId: string;
            intent?: string | undefined;
            value?: string | undefined;
            waitAfterMs?: number | undefined;
        }[];
        continueOnError?: boolean | undefined;
    }, {
        sessionId: string;
        actions: {
            type: "click" | "type" | "clear" | "select" | "scroll" | "hover" | "focus";
            elementId: string;
            intent?: string | undefined;
            value?: string | undefined;
            waitAfterMs?: number | undefined;
        }[];
        continueOnError?: boolean | undefined;
    }>;
    walkthrough: z.ZodObject<{
        sessionId: z.ZodString;
        steps: z.ZodArray<z.ZodObject<{
            intent: z.ZodString;
            capture: z.ZodOptional<z.ZodBoolean>;
            waitMs: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            intent: string;
            capture?: boolean | undefined;
            waitMs?: number | undefined;
        }, {
            intent: string;
            capture?: boolean | undefined;
            waitMs?: number | undefined;
        }>, "many">;
        clean: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
        steps: {
            intent: string;
            capture?: boolean | undefined;
            waitMs?: number | undefined;
        }[];
        clean?: boolean | undefined;
    }, {
        sessionId: string;
        steps: {
            intent: string;
            capture?: boolean | undefined;
            waitMs?: number | undefined;
        }[];
        clean?: boolean | undefined;
    }>;
    screenshot: z.ZodObject<{
        sessionId: z.ZodString;
        preset: z.ZodOptional<z.ZodEnum<["docs", "demo", "social", "app-store"]>>;
        mode: z.ZodOptional<z.ZodEnum<["full", "element", "region", "auto"]>>;
        elementId: z.ZodOptional<z.ZodString>;
        region: z.ZodOptional<z.ZodString>;
        aspectRatio: z.ZodOptional<z.ZodString>;
        clean: z.ZodOptional<z.ZodBoolean>;
        quality: z.ZodOptional<z.ZodEnum<["lossless", "high", "medium"]>>;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
        region?: string | undefined;
        mode?: "full" | "element" | "region" | "auto" | undefined;
        preset?: "docs" | "demo" | "social" | "app-store" | undefined;
        quality?: "lossless" | "high" | "medium" | undefined;
        elementId?: string | undefined;
        aspectRatio?: string | undefined;
        clean?: boolean | undefined;
    }, {
        sessionId: string;
        region?: string | undefined;
        mode?: "full" | "element" | "region" | "auto" | undefined;
        preset?: "docs" | "demo" | "social" | "app-store" | undefined;
        quality?: "lossless" | "high" | "medium" | undefined;
        elementId?: string | undefined;
        aspectRatio?: string | undefined;
        clean?: boolean | undefined;
    }>;
    startRecording: z.ZodObject<{
        sessionId: z.ZodString;
        preset: z.ZodOptional<z.ZodEnum<["docs", "demo", "social", "app-store"]>>;
        fps: z.ZodOptional<z.ZodUnion<[z.ZodLiteral<30>, z.ZodLiteral<60>]>>;
        codec: z.ZodOptional<z.ZodEnum<["h264", "hevc"]>>;
        bitrate: z.ZodOptional<z.ZodEnum<["4M", "8M"]>>;
        hardware: z.ZodOptional<z.ZodBoolean>;
        captureAudio: z.ZodOptional<z.ZodBoolean>;
        captureMicrophone: z.ZodOptional<z.ZodBoolean>;
        captureCursor: z.ZodOptional<z.ZodBoolean>;
        composite: z.ZodOptional<z.ZodObject<{
            enabled: z.ZodOptional<z.ZodBoolean>;
            displayWidth: z.ZodOptional<z.ZodNumber>;
            displayHeight: z.ZodOptional<z.ZodNumber>;
            left: z.ZodOptional<z.ZodObject<{
                x: z.ZodNumber;
                y: z.ZodNumber;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                width: number;
                height: number;
                x: number;
                y: number;
            }, {
                width: number;
                height: number;
                x: number;
                y: number;
            }>>;
            right: z.ZodOptional<z.ZodObject<{
                x: z.ZodNumber;
                y: z.ZodNumber;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                width: number;
                height: number;
                x: number;
                y: number;
            }, {
                width: number;
                height: number;
                x: number;
                y: number;
            }>>;
        }, "strip", z.ZodTypeAny, {
            left?: {
                width: number;
                height: number;
                x: number;
                y: number;
            } | undefined;
            right?: {
                width: number;
                height: number;
                x: number;
                y: number;
            } | undefined;
            enabled?: boolean | undefined;
            displayWidth?: number | undefined;
            displayHeight?: number | undefined;
        }, {
            left?: {
                width: number;
                height: number;
                x: number;
                y: number;
            } | undefined;
            right?: {
                width: number;
                height: number;
                x: number;
                y: number;
            } | undefined;
            enabled?: boolean | undefined;
            displayWidth?: number | undefined;
            displayHeight?: number | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
        preset?: "docs" | "demo" | "social" | "app-store" | undefined;
        codec?: "h264" | "hevc" | undefined;
        fps?: 60 | 30 | undefined;
        bitrate?: "4M" | "8M" | undefined;
        composite?: {
            left?: {
                width: number;
                height: number;
                x: number;
                y: number;
            } | undefined;
            right?: {
                width: number;
                height: number;
                x: number;
                y: number;
            } | undefined;
            enabled?: boolean | undefined;
            displayWidth?: number | undefined;
            displayHeight?: number | undefined;
        } | undefined;
        hardware?: boolean | undefined;
        captureAudio?: boolean | undefined;
        captureMicrophone?: boolean | undefined;
        captureCursor?: boolean | undefined;
    }, {
        sessionId: string;
        preset?: "docs" | "demo" | "social" | "app-store" | undefined;
        codec?: "h264" | "hevc" | undefined;
        fps?: 60 | 30 | undefined;
        bitrate?: "4M" | "8M" | undefined;
        composite?: {
            left?: {
                width: number;
                height: number;
                x: number;
                y: number;
            } | undefined;
            right?: {
                width: number;
                height: number;
                x: number;
                y: number;
            } | undefined;
            enabled?: boolean | undefined;
            displayWidth?: number | undefined;
            displayHeight?: number | undefined;
        } | undefined;
        hardware?: boolean | undefined;
        captureAudio?: boolean | undefined;
        captureMicrophone?: boolean | undefined;
        captureCursor?: boolean | undefined;
    }>;
    stopRecording: z.ZodObject<{
        sessionId: z.ZodString;
        preset: z.ZodOptional<z.ZodEnum<["docs", "demo", "social", "app-store"]>>;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
        preset?: "docs" | "demo" | "social" | "app-store" | undefined;
    }, {
        sessionId: string;
        preset?: "docs" | "demo" | "social" | "app-store" | undefined;
    }>;
    recordComposite: z.ZodObject<{
        appA: z.ZodString;
        titleA: z.ZodOptional<z.ZodString>;
        labelA: z.ZodOptional<z.ZodString>;
        appB: z.ZodString;
        titleB: z.ZodOptional<z.ZodString>;
        labelB: z.ZodOptional<z.ZodString>;
        durationSeconds: z.ZodOptional<z.ZodNumber>;
        fps: z.ZodOptional<z.ZodNumber>;
        spotlight: z.ZodOptional<z.ZodEnum<["none", "a", "b"]>>;
        caption: z.ZodOptional<z.ZodString>;
        cursor: z.ZodOptional<z.ZodBoolean>;
        maxWidth: z.ZodOptional<z.ZodNumber>;
        crf: z.ZodOptional<z.ZodNumber>;
        outPath: z.ZodString;
        sessionId: z.ZodOptional<z.ZodString>;
        async: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        outPath: string;
        appA: string;
        appB: string;
        fps?: number | undefined;
        sessionId?: string | undefined;
        caption?: string | undefined;
        spotlight?: "none" | "a" | "b" | undefined;
        async?: boolean | undefined;
        titleA?: string | undefined;
        labelA?: string | undefined;
        titleB?: string | undefined;
        labelB?: string | undefined;
        durationSeconds?: number | undefined;
        cursor?: boolean | undefined;
        maxWidth?: number | undefined;
        crf?: number | undefined;
    }, {
        outPath: string;
        appA: string;
        appB: string;
        fps?: number | undefined;
        sessionId?: string | undefined;
        caption?: string | undefined;
        spotlight?: "none" | "a" | "b" | undefined;
        async?: boolean | undefined;
        titleA?: string | undefined;
        labelA?: string | undefined;
        titleB?: string | undefined;
        labelB?: string | undefined;
        durationSeconds?: number | undefined;
        cursor?: boolean | undefined;
        maxWidth?: number | undefined;
        crf?: number | undefined;
    }>;
    getRecording: z.ZodObject<{
        recordingId: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        recordingId: string;
    }, {
        recordingId: string;
    }>;
    analyze: z.ZodObject<{
        sessionId: z.ZodString;
        viewport: z.ZodOptional<z.ZodObject<{
            width: z.ZodNumber;
            height: z.ZodNumber;
            devicePixelRatio: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            width: number;
            height: number;
            devicePixelRatio?: number | undefined;
        }, {
            width: number;
            height: number;
            devicePixelRatio?: number | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
        viewport?: {
            width: number;
            height: number;
            devicePixelRatio?: number | undefined;
        } | undefined;
    }, {
        sessionId: string;
        viewport?: {
            width: number;
            height: number;
            devicePixelRatio?: number | undefined;
        } | undefined;
    }>;
    discover: z.ZodObject<{
        sessionId: z.ZodString;
        maxDepth: z.ZodOptional<z.ZodNumber>;
        maxScreens: z.ZodOptional<z.ZodNumber>;
        captureStates: z.ZodOptional<z.ZodBoolean>;
        clean: z.ZodOptional<z.ZodBoolean>;
        outputDir: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        sessionId: string;
        maxDepth?: number | undefined;
        maxScreens?: number | undefined;
        clean?: boolean | undefined;
        captureStates?: boolean | undefined;
        outputDir?: string | undefined;
    }, {
        sessionId: string;
        maxDepth?: number | undefined;
        maxScreens?: number | undefined;
        clean?: boolean | undefined;
        captureStates?: boolean | undefined;
        outputDir?: string | undefined;
    }>;
    recordTerminal: z.ZodObject<{
        command: z.ZodString;
        timeout: z.ZodOptional<z.ZodNumber>;
        watch_files: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        outputDir: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        command: string;
        timeout?: number | undefined;
        outputDir?: string | undefined;
        watch_files?: string[] | undefined;
    }, {
        command: string;
        timeout?: number | undefined;
        outputDir?: string | undefined;
        watch_files?: string[] | undefined;
    }>;
    replayTerminal: z.ZodObject<{
        file: z.ZodString;
        search: z.ZodOptional<z.ZodString>;
        commands_only: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        file: string;
        search?: string | undefined;
        commands_only?: boolean | undefined;
    }, {
        file: string;
        search?: string | undefined;
        commands_only?: boolean | undefined;
    }>;
    library: z.ZodDiscriminatedUnion<"action", [z.ZodObject<{
        action: z.ZodLiteral<"add">;
        sourcePath: z.ZodString;
        type: z.ZodOptional<z.ZodEnum<["screenshot", "video", "walkthrough"]>>;
        platform: z.ZodOptional<z.ZodEnum<["web", "macos", "ios", "watchos", "terminal", "unknown"]>>;
        url: z.ZodOptional<z.ZodString>;
        viewport: z.ZodOptional<z.ZodString>;
        selector: z.ZodOptional<z.ZodString>;
        deviceName: z.ZodOptional<z.ZodString>;
        title: z.ZodOptional<z.ZodString>;
        feature: z.ZodOptional<z.ZodString>;
        component: z.ZodOptional<z.ZodString>;
        tags: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        starred: z.ZodOptional<z.ZodBoolean>;
        walkthrough: z.ZodOptional<z.ZodObject<{
            step_count: z.ZodNumber;
            steps: z.ZodArray<z.ZodString, "many">;
        }, "strip", z.ZodTypeAny, {
            steps: string[];
            step_count: number;
        }, {
            steps: string[];
            step_count: number;
        }>>;
        durationMs: z.ZodOptional<z.ZodNumber>;
        gitBranch: z.ZodOptional<z.ZodString>;
        gitCommit: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        action: "add";
        sourcePath: string;
        type?: "screenshot" | "video" | "walkthrough" | undefined;
        durationMs?: number | undefined;
        url?: string | undefined;
        platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | "unknown" | undefined;
        title?: string | undefined;
        viewport?: string | undefined;
        walkthrough?: {
            steps: string[];
            step_count: number;
        } | undefined;
        selector?: string | undefined;
        feature?: string | undefined;
        component?: string | undefined;
        tags?: string[] | undefined;
        starred?: boolean | undefined;
        deviceName?: string | undefined;
        gitBranch?: string | undefined;
        gitCommit?: string | undefined;
    }, {
        action: "add";
        sourcePath: string;
        type?: "screenshot" | "video" | "walkthrough" | undefined;
        durationMs?: number | undefined;
        url?: string | undefined;
        platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | "unknown" | undefined;
        title?: string | undefined;
        viewport?: string | undefined;
        walkthrough?: {
            steps: string[];
            step_count: number;
        } | undefined;
        selector?: string | undefined;
        feature?: string | undefined;
        component?: string | undefined;
        tags?: string[] | undefined;
        starred?: boolean | undefined;
        deviceName?: string | undefined;
        gitBranch?: string | undefined;
        gitCommit?: string | undefined;
    }>, z.ZodObject<{
        tagsAny: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        tagsAll: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        feature: z.ZodOptional<z.ZodString>;
        component: z.ZodOptional<z.ZodString>;
        platform: z.ZodOptional<z.ZodEnum<["web", "macos", "ios", "watchos", "terminal", "unknown"]>>;
        type: z.ZodOptional<z.ZodEnum<["screenshot", "video", "walkthrough"]>>;
        since: z.ZodOptional<z.ZodString>;
        until: z.ZodOptional<z.ZodString>;
        starred: z.ZodOptional<z.ZodBoolean>;
        text: z.ZodOptional<z.ZodString>;
        limit: z.ZodOptional<z.ZodNumber>;
        action: z.ZodLiteral<"find">;
    }, "strip", z.ZodTypeAny, {
        action: "find";
        type?: "screenshot" | "video" | "walkthrough" | undefined;
        text?: string | undefined;
        platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | "unknown" | undefined;
        feature?: string | undefined;
        component?: string | undefined;
        starred?: boolean | undefined;
        tagsAny?: string[] | undefined;
        tagsAll?: string[] | undefined;
        since?: string | undefined;
        until?: string | undefined;
        limit?: number | undefined;
    }, {
        action: "find";
        type?: "screenshot" | "video" | "walkthrough" | undefined;
        text?: string | undefined;
        platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | "unknown" | undefined;
        feature?: string | undefined;
        component?: string | undefined;
        starred?: boolean | undefined;
        tagsAny?: string[] | undefined;
        tagsAll?: string[] | undefined;
        since?: string | undefined;
        until?: string | undefined;
        limit?: number | undefined;
    }>, z.ZodObject<{
        action: z.ZodLiteral<"gallery">;
        groupBy: z.ZodOptional<z.ZodEnum<["feature", "date", "component", "platform", "type"]>>;
    }, "strip", z.ZodTypeAny, {
        action: "gallery";
        groupBy?: "type" | "platform" | "date" | "feature" | "component" | undefined;
    }, {
        action: "gallery";
        groupBy?: "type" | "platform" | "date" | "feature" | "component" | undefined;
    }>, z.ZodObject<{
        action: z.ZodLiteral<"get">;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        action: "get";
    }, {
        id: string;
        action: "get";
    }>, z.ZodObject<{
        action: z.ZodLiteral<"tag">;
        id: z.ZodString;
        tags: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        feature: z.ZodOptional<z.ZodString>;
        component: z.ZodOptional<z.ZodString>;
        starred: z.ZodOptional<z.ZodBoolean>;
        title: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        action: "tag";
        title?: string | undefined;
        feature?: string | undefined;
        component?: string | undefined;
        tags?: string[] | undefined;
        starred?: boolean | undefined;
    }, {
        id: string;
        action: "tag";
        title?: string | undefined;
        feature?: string | undefined;
        component?: string | undefined;
        tags?: string[] | undefined;
        starred?: boolean | undefined;
    }>, z.ZodObject<{
        action: z.ZodLiteral<"delete">;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        action: "delete";
    }, {
        id: string;
        action: "delete";
    }>, z.ZodObject<{
        action: z.ZodLiteral<"status">;
    }, "strip", z.ZodTypeAny, {
        action: "status";
    }, {
        action: "status";
    }>, z.ZodObject<{
        tagsAny: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        tagsAll: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        feature: z.ZodOptional<z.ZodString>;
        component: z.ZodOptional<z.ZodString>;
        platform: z.ZodOptional<z.ZodEnum<["web", "macos", "ios", "watchos", "terminal", "unknown"]>>;
        type: z.ZodOptional<z.ZodEnum<["screenshot", "video", "walkthrough"]>>;
        since: z.ZodOptional<z.ZodString>;
        until: z.ZodOptional<z.ZodString>;
        starred: z.ZodOptional<z.ZodBoolean>;
        text: z.ZodOptional<z.ZodString>;
        limit: z.ZodOptional<z.ZodNumber>;
        action: z.ZodLiteral<"export">;
        outDir: z.ZodString;
        flatten: z.ZodOptional<z.ZodBoolean>;
        manifest: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        action: "export";
        outDir: string;
        type?: "screenshot" | "video" | "walkthrough" | undefined;
        text?: string | undefined;
        flatten?: boolean | undefined;
        platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | "unknown" | undefined;
        manifest?: boolean | undefined;
        feature?: string | undefined;
        component?: string | undefined;
        starred?: boolean | undefined;
        tagsAny?: string[] | undefined;
        tagsAll?: string[] | undefined;
        since?: string | undefined;
        until?: string | undefined;
        limit?: number | undefined;
    }, {
        action: "export";
        outDir: string;
        type?: "screenshot" | "video" | "walkthrough" | undefined;
        text?: string | undefined;
        flatten?: boolean | undefined;
        platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | "unknown" | undefined;
        manifest?: boolean | undefined;
        feature?: string | undefined;
        component?: string | undefined;
        starred?: boolean | undefined;
        tagsAny?: string[] | undefined;
        tagsAll?: string[] | undefined;
        since?: string | undefined;
        until?: string | undefined;
        limit?: number | undefined;
    }>, z.ZodObject<{
        action: z.ZodLiteral<"migrate-from-showcase">;
        showcasePath: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        action: "migrate-from-showcase";
        showcasePath?: string | undefined;
    }, {
        action: "migrate-from-showcase";
        showcasePath?: string | undefined;
    }>]>;
    demo: z.ZodDiscriminatedUnion<"action", [z.ZodObject<{
        action: z.ZodLiteral<"scan">;
        input: z.ZodString;
        threshold: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        action: "scan";
        input: string;
        threshold?: number | undefined;
    }, {
        action: "scan";
        input: string;
        threshold?: number | undefined;
    }>, z.ZodObject<{
        action: z.ZodLiteral<"polish">;
        spec: z.ZodObject<{
            canvas: z.ZodObject<{
                w: z.ZodNumber;
                h: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                w: number;
                h: number;
            }, {
                w: number;
                h: number;
            }>;
            fps: z.ZodOptional<z.ZodNumber>;
            segments: z.ZodArray<z.ZodObject<{
                input: z.ZodString;
                startSec: z.ZodNumber;
                durationSec: z.ZodNumber;
                focal: z.ZodObject<{
                    x: z.ZodNumber;
                    y: z.ZodNumber;
                    w: z.ZodNumber;
                    h: z.ZodNumber;
                }, "strip", z.ZodTypeAny, {
                    x: number;
                    y: number;
                    w: number;
                    h: number;
                }, {
                    x: number;
                    y: number;
                    w: number;
                    h: number;
                }>;
                caption: z.ZodOptional<z.ZodString>;
                captionPngPath: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                input: string;
                focal: {
                    x: number;
                    y: number;
                    w: number;
                    h: number;
                };
                durationSec: number;
                startSec: number;
                caption?: string | undefined;
                captionPngPath?: string | undefined;
            }, {
                input: string;
                focal: {
                    x: number;
                    y: number;
                    w: number;
                    h: number;
                };
                durationSec: number;
                startSec: number;
                caption?: string | undefined;
                captionPngPath?: string | undefined;
            }>, "many">;
            speed: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            canvas: {
                w: number;
                h: number;
            };
            segments: {
                input: string;
                focal: {
                    x: number;
                    y: number;
                    w: number;
                    h: number;
                };
                durationSec: number;
                startSec: number;
                caption?: string | undefined;
                captionPngPath?: string | undefined;
            }[];
            fps?: number | undefined;
            speed?: number | undefined;
        }, {
            canvas: {
                w: number;
                h: number;
            };
            segments: {
                input: string;
                focal: {
                    x: number;
                    y: number;
                    w: number;
                    h: number;
                };
                durationSec: number;
                startSec: number;
                caption?: string | undefined;
                captionPngPath?: string | undefined;
            }[];
            fps?: number | undefined;
            speed?: number | undefined;
        }>;
        out: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        action: "polish";
        out: string;
        spec: {
            canvas: {
                w: number;
                h: number;
            };
            segments: {
                input: string;
                focal: {
                    x: number;
                    y: number;
                    w: number;
                    h: number;
                };
                durationSec: number;
                startSec: number;
                caption?: string | undefined;
                captionPngPath?: string | undefined;
            }[];
            fps?: number | undefined;
            speed?: number | undefined;
        };
    }, {
        action: "polish";
        out: string;
        spec: {
            canvas: {
                w: number;
                h: number;
            };
            segments: {
                input: string;
                focal: {
                    x: number;
                    y: number;
                    w: number;
                    h: number;
                };
                durationSec: number;
                startSec: number;
                caption?: string | undefined;
                captionPngPath?: string | undefined;
            }[];
            fps?: number | undefined;
            speed?: number | undefined;
        };
    }>, z.ZodObject<{
        input: z.ZodString;
        out: z.ZodString;
        deadSpeed: z.ZodOptional<z.ZodNumber>;
        minDeadSec: z.ZodOptional<z.ZodNumber>;
        padSec: z.ZodOptional<z.ZodNumber>;
        threshold: z.ZodOptional<z.ZodNumber>;
        maxWidth: z.ZodOptional<z.ZodNumber>;
        crf: z.ZodOptional<z.ZodNumber>;
        fps: z.ZodOptional<z.ZodNumber>;
        action: z.ZodLiteral<"auto-ramp">;
    }, "strip", z.ZodTypeAny, {
        action: "auto-ramp";
        input: string;
        out: string;
        fps?: number | undefined;
        threshold?: number | undefined;
        maxWidth?: number | undefined;
        crf?: number | undefined;
        deadSpeed?: number | undefined;
        minDeadSec?: number | undefined;
        padSec?: number | undefined;
    }, {
        action: "auto-ramp";
        input: string;
        out: string;
        fps?: number | undefined;
        threshold?: number | undefined;
        maxWidth?: number | undefined;
        crf?: number | undefined;
        deadSpeed?: number | undefined;
        minDeadSec?: number | undefined;
        padSec?: number | undefined;
    }>, z.ZodObject<{
        appA: z.ZodString;
        titleA: z.ZodOptional<z.ZodString>;
        labelA: z.ZodOptional<z.ZodString>;
        appB: z.ZodString;
        titleB: z.ZodOptional<z.ZodString>;
        labelB: z.ZodOptional<z.ZodString>;
        durationSeconds: z.ZodOptional<z.ZodNumber>;
        fps: z.ZodOptional<z.ZodNumber>;
        spotlight: z.ZodOptional<z.ZodEnum<["none", "a", "b"]>>;
        caption: z.ZodOptional<z.ZodString>;
        cursor: z.ZodOptional<z.ZodBoolean>;
        maxWidth: z.ZodOptional<z.ZodNumber>;
        crf: z.ZodOptional<z.ZodNumber>;
        outPath: z.ZodString;
        sessionId: z.ZodOptional<z.ZodString>;
        async: z.ZodOptional<z.ZodBoolean>;
        action: z.ZodLiteral<"record-composite">;
    }, "strip", z.ZodTypeAny, {
        action: "record-composite";
        outPath: string;
        appA: string;
        appB: string;
        fps?: number | undefined;
        sessionId?: string | undefined;
        caption?: string | undefined;
        spotlight?: "none" | "a" | "b" | undefined;
        async?: boolean | undefined;
        titleA?: string | undefined;
        labelA?: string | undefined;
        titleB?: string | undefined;
        labelB?: string | undefined;
        durationSeconds?: number | undefined;
        cursor?: boolean | undefined;
        maxWidth?: number | undefined;
        crf?: number | undefined;
    }, {
        action: "record-composite";
        outPath: string;
        appA: string;
        appB: string;
        fps?: number | undefined;
        sessionId?: string | undefined;
        caption?: string | undefined;
        spotlight?: "none" | "a" | "b" | undefined;
        async?: boolean | undefined;
        titleA?: string | undefined;
        labelA?: string | undefined;
        titleB?: string | undefined;
        labelB?: string | undefined;
        durationSeconds?: number | undefined;
        cursor?: boolean | undefined;
        maxWidth?: number | undefined;
        crf?: number | undefined;
    }>, z.ZodObject<{
        action: z.ZodLiteral<"polish-clip">;
        style: z.ZodOptional<z.ZodEnum<["cool", "warm", "bold"]>>;
        autoFocus: z.ZodOptional<z.ZodUnion<[z.ZodBoolean, z.ZodObject<{
            app: z.ZodOptional<z.ZodString>;
            title: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            app?: string | undefined;
            title?: string | undefined;
        }, {
            app?: string | undefined;
            title?: string | undefined;
        }>]>>;
        input: z.ZodString;
        clicksJson: z.ZodUnion<[z.ZodString, z.ZodArray<z.ZodObject<{
            tMs: z.ZodNumber;
            cx: z.ZodNumber;
            cy: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            cx: number;
            cy: number;
            tMs: number;
        }, {
            cx: number;
            cy: number;
            tMs: number;
        }>, "many">, z.ZodObject<{
            clicks: z.ZodOptional<z.ZodArray<z.ZodObject<{
                tMs: z.ZodNumber;
                cx: z.ZodNumber;
                cy: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                cx: number;
                cy: number;
                tMs: number;
            }, {
                cx: number;
                cy: number;
                tMs: number;
            }>, "many">>;
            cursorPath: z.ZodOptional<z.ZodArray<z.ZodObject<{
                tMs: z.ZodNumber;
                cx: z.ZodNumber;
                cy: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                cx: number;
                cy: number;
                tMs: number;
            }, {
                cx: number;
                cy: number;
                tMs: number;
            }>, "many">>;
        }, "strip", z.ZodTypeAny, {
            cursorPath?: {
                cx: number;
                cy: number;
                tMs: number;
            }[] | undefined;
            clicks?: {
                cx: number;
                cy: number;
                tMs: number;
            }[] | undefined;
        }, {
            cursorPath?: {
                cx: number;
                cy: number;
                tMs: number;
            }[] | undefined;
            clicks?: {
                cx: number;
                cy: number;
                tMs: number;
            }[] | undefined;
        }>]>;
        caption: z.ZodOptional<z.ZodString>;
        out: z.ZodString;
        fps: z.ZodOptional<z.ZodNumber>;
        spotlight: z.ZodOptional<z.ZodObject<{
            focal: z.ZodObject<{
                x: z.ZodNumber;
                y: z.ZodNumber;
                w: z.ZodNumber;
                h: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                x: number;
                y: number;
                w: number;
                h: number;
            }, {
                x: number;
                y: number;
                w: number;
                h: number;
            }>;
            dim: z.ZodOptional<z.ZodNumber>;
            blur: z.ZodOptional<z.ZodNumber>;
            feather: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            focal: {
                x: number;
                y: number;
                w: number;
                h: number;
            };
            dim?: number | undefined;
            blur?: number | undefined;
            feather?: number | undefined;
        }, {
            focal: {
                x: number;
                y: number;
                w: number;
                h: number;
            };
            dim?: number | undefined;
            blur?: number | undefined;
            feather?: number | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        action: "polish-clip";
        input: string;
        out: string;
        clicksJson: string | {
            cx: number;
            cy: number;
            tMs: number;
        }[] | {
            cursorPath?: {
                cx: number;
                cy: number;
                tMs: number;
            }[] | undefined;
            clicks?: {
                cx: number;
                cy: number;
                tMs: number;
            }[] | undefined;
        };
        fps?: number | undefined;
        caption?: string | undefined;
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
        autoFocus?: boolean | {
            app?: string | undefined;
            title?: string | undefined;
        } | undefined;
    }, {
        action: "polish-clip";
        input: string;
        out: string;
        clicksJson: string | {
            cx: number;
            cy: number;
            tMs: number;
        }[] | {
            cursorPath?: {
                cx: number;
                cy: number;
                tMs: number;
            }[] | undefined;
            clicks?: {
                cx: number;
                cy: number;
                tMs: number;
            }[] | undefined;
        };
        fps?: number | undefined;
        caption?: string | undefined;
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
        autoFocus?: boolean | {
            app?: string | undefined;
            title?: string | undefined;
        } | undefined;
    }>, z.ZodObject<{
        action: z.ZodLiteral<"polish-script">;
        style: z.ZodOptional<z.ZodEnum<["cool", "warm", "bold"]>>;
        autoFocus: z.ZodOptional<z.ZodUnion<[z.ZodBoolean, z.ZodObject<{
            app: z.ZodOptional<z.ZodString>;
            title: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            app?: string | undefined;
            title?: string | undefined;
        }, {
            app?: string | undefined;
            title?: string | undefined;
        }>]>>;
        spotlight: z.ZodOptional<z.ZodObject<{
            focal: z.ZodObject<{
                x: z.ZodNumber;
                y: z.ZodNumber;
                w: z.ZodNumber;
                h: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                x: number;
                y: number;
                w: number;
                h: number;
            }, {
                x: number;
                y: number;
                w: number;
                h: number;
            }>;
            dim: z.ZodOptional<z.ZodNumber>;
            blur: z.ZodOptional<z.ZodNumber>;
            feather: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            focal: {
                x: number;
                y: number;
                w: number;
                h: number;
            };
            dim?: number | undefined;
            blur?: number | undefined;
            feather?: number | undefined;
        }, {
            focal: {
                x: number;
                y: number;
                w: number;
                h: number;
            };
            dim?: number | undefined;
            blur?: number | undefined;
            feather?: number | undefined;
        }>>;
        input: z.ZodString;
        script: z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            finalCaption: z.ZodOptional<z.ZodString>;
            beats: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                stepLabel: z.ZodOptional<z.ZodString>;
                stepText: z.ZodOptional<z.ZodString>;
                startMs: z.ZodNumber;
                endMs: z.ZodNumber;
                zoom: z.ZodOptional<z.ZodObject<{
                    cx: z.ZodNumber;
                    cy: z.ZodNumber;
                    scale: z.ZodNumber;
                }, "strip", z.ZodTypeAny, {
                    cx: number;
                    cy: number;
                    scale: number;
                }, {
                    cx: number;
                    cy: number;
                    scale: number;
                }>>;
                sound: z.ZodOptional<z.ZodObject<{
                    file: z.ZodString;
                    offsetMs: z.ZodOptional<z.ZodNumber>;
                }, "strip", z.ZodTypeAny, {
                    file: string;
                    offsetMs?: number | undefined;
                }, {
                    file: string;
                    offsetMs?: number | undefined;
                }>>;
                action: z.ZodOptional<z.ZodObject<{
                    kind: z.ZodEnum<["search", "click", "scroll", "navigate", "hold"]>;
                    target: z.ZodOptional<z.ZodString>;
                    value: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                }, {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                }>>;
            }, "strip", z.ZodTypeAny, {
                id: string;
                startMs: number;
                endMs: number;
                action?: {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                } | undefined;
                stepText?: string | undefined;
                stepLabel?: string | undefined;
                zoom?: {
                    cx: number;
                    cy: number;
                    scale: number;
                } | undefined;
                sound?: {
                    file: string;
                    offsetMs?: number | undefined;
                } | undefined;
            }, {
                id: string;
                startMs: number;
                endMs: number;
                action?: {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                } | undefined;
                stepText?: string | undefined;
                stepLabel?: string | undefined;
                zoom?: {
                    cx: number;
                    cy: number;
                    scale: number;
                } | undefined;
                sound?: {
                    file: string;
                    offsetMs?: number | undefined;
                } | undefined;
            }>, "many">;
        }, "strip", z.ZodTypeAny, {
            beats: {
                id: string;
                startMs: number;
                endMs: number;
                action?: {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                } | undefined;
                stepText?: string | undefined;
                stepLabel?: string | undefined;
                zoom?: {
                    cx: number;
                    cy: number;
                    scale: number;
                } | undefined;
                sound?: {
                    file: string;
                    offsetMs?: number | undefined;
                } | undefined;
            }[];
            title?: string | undefined;
            finalCaption?: string | undefined;
        }, {
            beats: {
                id: string;
                startMs: number;
                endMs: number;
                action?: {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                } | undefined;
                stepText?: string | undefined;
                stepLabel?: string | undefined;
                zoom?: {
                    cx: number;
                    cy: number;
                    scale: number;
                } | undefined;
                sound?: {
                    file: string;
                    offsetMs?: number | undefined;
                } | undefined;
            }[];
            title?: string | undefined;
            finalCaption?: string | undefined;
        }>;
        out: z.ZodString;
        fps: z.ZodOptional<z.ZodNumber>;
        voiceover: z.ZodOptional<z.ZodString>;
        music: z.ZodOptional<z.ZodString>;
        sfx: z.ZodOptional<z.ZodArray<z.ZodObject<{
            atMs: z.ZodNumber;
            file: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            file: string;
            atMs: number;
        }, {
            file: string;
            atMs: number;
        }>, "many">>;
    }, "strip", z.ZodTypeAny, {
        action: "polish-script";
        input: string;
        out: string;
        script: {
            beats: {
                id: string;
                startMs: number;
                endMs: number;
                action?: {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                } | undefined;
                stepText?: string | undefined;
                stepLabel?: string | undefined;
                zoom?: {
                    cx: number;
                    cy: number;
                    scale: number;
                } | undefined;
                sound?: {
                    file: string;
                    offsetMs?: number | undefined;
                } | undefined;
            }[];
            title?: string | undefined;
            finalCaption?: string | undefined;
        };
        fps?: number | undefined;
        style?: "bold" | "cool" | "warm" | undefined;
        voiceover?: string | undefined;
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
        music?: string | undefined;
        sfx?: {
            file: string;
            atMs: number;
        }[] | undefined;
        autoFocus?: boolean | {
            app?: string | undefined;
            title?: string | undefined;
        } | undefined;
    }, {
        action: "polish-script";
        input: string;
        out: string;
        script: {
            beats: {
                id: string;
                startMs: number;
                endMs: number;
                action?: {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                } | undefined;
                stepText?: string | undefined;
                stepLabel?: string | undefined;
                zoom?: {
                    cx: number;
                    cy: number;
                    scale: number;
                } | undefined;
                sound?: {
                    file: string;
                    offsetMs?: number | undefined;
                } | undefined;
            }[];
            title?: string | undefined;
            finalCaption?: string | undefined;
        };
        fps?: number | undefined;
        style?: "bold" | "cool" | "warm" | undefined;
        voiceover?: string | undefined;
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
        music?: string | undefined;
        sfx?: {
            file: string;
            atMs: number;
        }[] | undefined;
        autoFocus?: boolean | {
            app?: string | undefined;
            title?: string | undefined;
        } | undefined;
    }>, z.ZodObject<{
        action: z.ZodLiteral<"run-script">;
        script: z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            finalCaption: z.ZodOptional<z.ZodString>;
            beats: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                stepLabel: z.ZodOptional<z.ZodString>;
                stepText: z.ZodOptional<z.ZodString>;
                startMs: z.ZodNumber;
                endMs: z.ZodNumber;
                zoom: z.ZodOptional<z.ZodObject<{
                    cx: z.ZodNumber;
                    cy: z.ZodNumber;
                    scale: z.ZodNumber;
                }, "strip", z.ZodTypeAny, {
                    cx: number;
                    cy: number;
                    scale: number;
                }, {
                    cx: number;
                    cy: number;
                    scale: number;
                }>>;
                sound: z.ZodOptional<z.ZodObject<{
                    file: z.ZodString;
                    offsetMs: z.ZodOptional<z.ZodNumber>;
                }, "strip", z.ZodTypeAny, {
                    file: string;
                    offsetMs?: number | undefined;
                }, {
                    file: string;
                    offsetMs?: number | undefined;
                }>>;
                action: z.ZodOptional<z.ZodObject<{
                    kind: z.ZodEnum<["search", "click", "scroll", "navigate", "hold"]>;
                    target: z.ZodOptional<z.ZodString>;
                    value: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                }, {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                }>>;
            }, "strip", z.ZodTypeAny, {
                id: string;
                startMs: number;
                endMs: number;
                action?: {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                } | undefined;
                stepText?: string | undefined;
                stepLabel?: string | undefined;
                zoom?: {
                    cx: number;
                    cy: number;
                    scale: number;
                } | undefined;
                sound?: {
                    file: string;
                    offsetMs?: number | undefined;
                } | undefined;
            }, {
                id: string;
                startMs: number;
                endMs: number;
                action?: {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                } | undefined;
                stepText?: string | undefined;
                stepLabel?: string | undefined;
                zoom?: {
                    cx: number;
                    cy: number;
                    scale: number;
                } | undefined;
                sound?: {
                    file: string;
                    offsetMs?: number | undefined;
                } | undefined;
            }>, "many">;
        }, "strip", z.ZodTypeAny, {
            beats: {
                id: string;
                startMs: number;
                endMs: number;
                action?: {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                } | undefined;
                stepText?: string | undefined;
                stepLabel?: string | undefined;
                zoom?: {
                    cx: number;
                    cy: number;
                    scale: number;
                } | undefined;
                sound?: {
                    file: string;
                    offsetMs?: number | undefined;
                } | undefined;
            }[];
            title?: string | undefined;
            finalCaption?: string | undefined;
        }, {
            beats: {
                id: string;
                startMs: number;
                endMs: number;
                action?: {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                } | undefined;
                stepText?: string | undefined;
                stepLabel?: string | undefined;
                zoom?: {
                    cx: number;
                    cy: number;
                    scale: number;
                } | undefined;
                sound?: {
                    file: string;
                    offsetMs?: number | undefined;
                } | undefined;
            }[];
            title?: string | undefined;
            finalCaption?: string | undefined;
        }>;
        cdpUrl: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        action: "run-script";
        script: {
            beats: {
                id: string;
                startMs: number;
                endMs: number;
                action?: {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                } | undefined;
                stepText?: string | undefined;
                stepLabel?: string | undefined;
                zoom?: {
                    cx: number;
                    cy: number;
                    scale: number;
                } | undefined;
                sound?: {
                    file: string;
                    offsetMs?: number | undefined;
                } | undefined;
            }[];
            title?: string | undefined;
            finalCaption?: string | undefined;
        };
        cdpUrl: string;
    }, {
        action: "run-script";
        script: {
            beats: {
                id: string;
                startMs: number;
                endMs: number;
                action?: {
                    kind: "click" | "scroll" | "search" | "navigate" | "hold";
                    value?: string | undefined;
                    target?: string | undefined;
                } | undefined;
                stepText?: string | undefined;
                stepLabel?: string | undefined;
                zoom?: {
                    cx: number;
                    cy: number;
                    scale: number;
                } | undefined;
                sound?: {
                    file: string;
                    offsetMs?: number | undefined;
                } | undefined;
            }[];
            title?: string | undefined;
            finalCaption?: string | undefined;
        };
        cdpUrl: string;
    }>, z.ZodObject<{
        action: z.ZodLiteral<"compose">;
        storyPath: z.ZodEffects<z.ZodString, string, string>;
        outDir: z.ZodEffects<z.ZodString, string, string>;
    }, "strict", z.ZodTypeAny, {
        action: "compose";
        outDir: string;
        storyPath: string;
    }, {
        action: "compose";
        outDir: string;
        storyPath: string;
    }>, z.ZodObject<{
        action: z.ZodLiteral<"compose-status">;
        outDir: z.ZodEffects<z.ZodString, string, string>;
    }, "strict", z.ZodTypeAny, {
        action: "compose-status";
        outDir: string;
    }, {
        action: "compose-status";
        outDir: string;
    }>]>;
    autoRampDemo: z.ZodObject<{
        input: z.ZodString;
        out: z.ZodString;
        deadSpeed: z.ZodOptional<z.ZodNumber>;
        minDeadSec: z.ZodOptional<z.ZodNumber>;
        padSec: z.ZodOptional<z.ZodNumber>;
        threshold: z.ZodOptional<z.ZodNumber>;
        maxWidth: z.ZodOptional<z.ZodNumber>;
        crf: z.ZodOptional<z.ZodNumber>;
        fps: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        input: string;
        out: string;
        fps?: number | undefined;
        threshold?: number | undefined;
        maxWidth?: number | undefined;
        crf?: number | undefined;
        deadSpeed?: number | undefined;
        minDeadSec?: number | undefined;
        padSec?: number | undefined;
    }, {
        input: string;
        out: string;
        fps?: number | undefined;
        threshold?: number | undefined;
        maxWidth?: number | undefined;
        crf?: number | undefined;
        deadSpeed?: number | undefined;
        minDeadSec?: number | undefined;
        padSec?: number | undefined;
    }>;
    computerUse: z.ZodDiscriminatedUnion<"action", [z.ZodObject<{
        action: z.ZodLiteral<"snapshot">;
        app: z.ZodOptional<z.ZodString>;
        pid: z.ZodOptional<z.ZodNumber>;
        sessionId: z.ZodOptional<z.ZodString>;
        threshold: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        action: "snapshot";
        sessionId?: string | undefined;
        pid?: number | undefined;
        app?: string | undefined;
        threshold?: number | undefined;
    }, {
        action: "snapshot";
        sessionId?: string | undefined;
        pid?: number | undefined;
        app?: string | undefined;
        threshold?: number | undefined;
    }>, z.ZodObject<{
        action: z.ZodLiteral<"act">;
        app: z.ZodOptional<z.ZodString>;
        pid: z.ZodOptional<z.ZodNumber>;
        sessionId: z.ZodOptional<z.ZodString>;
        op: z.ZodDiscriminatedUnion<"kind", [z.ZodObject<{
            kind: z.ZodLiteral<"click">;
            role: z.ZodOptional<z.ZodString>;
            label: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            label: string;
            kind: "click";
            role?: string | undefined;
        }, {
            label: string;
            kind: "click";
            role?: string | undefined;
        }>, z.ZodObject<{
            kind: z.ZodLiteral<"set-value">;
            label: z.ZodString;
            value: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            label: string;
            value: string;
            kind: "set-value";
        }, {
            label: string;
            value: string;
            kind: "set-value";
        }>, z.ZodObject<{
            kind: z.ZodLiteral<"key">;
            key: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            key: string;
            kind: "key";
        }, {
            key: string;
            kind: "key";
        }>]>;
    }, "strip", z.ZodTypeAny, {
        action: "act";
        op: {
            label: string;
            kind: "click";
            role?: string | undefined;
        } | {
            label: string;
            value: string;
            kind: "set-value";
        } | {
            key: string;
            kind: "key";
        };
        sessionId?: string | undefined;
        pid?: number | undefined;
        app?: string | undefined;
    }, {
        action: "act";
        op: {
            label: string;
            kind: "click";
            role?: string | undefined;
        } | {
            label: string;
            value: string;
            kind: "set-value";
        } | {
            key: string;
            kind: "key";
        };
        sessionId?: string | undefined;
        pid?: number | undefined;
        app?: string | undefined;
    }>, z.ZodObject<{
        action: z.ZodLiteral<"fill-form">;
        app: z.ZodOptional<z.ZodString>;
        pid: z.ZodOptional<z.ZodNumber>;
        sessionId: z.ZodOptional<z.ZodString>;
        fields: z.ZodRecord<z.ZodString, z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        action: "fill-form";
        fields: Record<string, string>;
        sessionId?: string | undefined;
        pid?: number | undefined;
        app?: string | undefined;
    }, {
        action: "fill-form";
        fields: Record<string, string>;
        sessionId?: string | undefined;
        pid?: number | undefined;
        app?: string | undefined;
    }>]>;
};
export declare const apiOperations: CoreApiOperation[];
export declare const clientSurfaces: readonly ["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"];
export declare const capabilities: readonly ["daemon:read", "permissions:read", "permissions:request", "windows:read", "sessions:read", "sessions:write", "ui:read", "ui:act", "analysis:read", "discover:write", "media:capture", "media:record", "terminal:read", "terminal:record", "library:read", "library:write", "demo:write"];
export declare const apiErrorCodes: readonly ["bad_request", "unauthorized", "forbidden", "not_found", "conflict", "unsupported_api_version", "permission_denied", "capability_denied", "capture_failed", "recording_failed", "daemon_unhealthy", "internal_error"];
export declare const daemonEventTypes: readonly ["daemon.ready", "daemon.health", "permission.changed", "windows.changed", "session.created", "session.closed", "snapshot.observed", "decision.recorded", "action.completed", "artifact.added", "recording.status", "library.changed", "error"];
export declare const callerHintSchema: z.ZodObject<{
    surface: z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>;
    name: z.ZodOptional<z.ZodString>;
    pid: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
    pid?: number | undefined;
    name?: string | undefined;
}, {
    surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
    pid?: number | undefined;
    name?: string | undefined;
}>;
export declare const apiErrorBodySchema: z.ZodObject<{
    code: z.ZodEnum<["bad_request", "unauthorized", "forbidden", "not_found", "conflict", "unsupported_api_version", "permission_denied", "capability_denied", "capture_failed", "recording_failed", "daemon_unhealthy", "internal_error"]>;
    message: z.ZodString;
    hint: z.ZodOptional<z.ZodString>;
    details: z.ZodOptional<z.ZodType<unknown, z.ZodTypeDef, unknown>>;
    retryable: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    message: string;
    code: "bad_request" | "unauthorized" | "forbidden" | "not_found" | "conflict" | "unsupported_api_version" | "permission_denied" | "capability_denied" | "capture_failed" | "recording_failed" | "daemon_unhealthy" | "internal_error";
    hint?: string | undefined;
    details?: unknown;
    retryable?: boolean | undefined;
}, {
    message: string;
    code: "bad_request" | "unauthorized" | "forbidden" | "not_found" | "conflict" | "unsupported_api_version" | "permission_denied" | "capability_denied" | "capture_failed" | "recording_failed" | "daemon_unhealthy" | "internal_error";
    hint?: string | undefined;
    details?: unknown;
    retryable?: boolean | undefined;
}>;
export declare const verifiedCallerSchema: z.ZodObject<{
    surface: z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>;
    verifiedBy: z.ZodEnum<["unix-peer", "bearer-token"]>;
    capabilities: z.ZodArray<z.ZodEnum<["daemon:read", "permissions:read", "permissions:request", "windows:read", "sessions:read", "sessions:write", "ui:read", "ui:act", "analysis:read", "discover:write", "media:capture", "media:record", "terminal:read", "terminal:record", "library:read", "library:write", "demo:write"]>, "many">;
    uid: z.ZodOptional<z.ZodNumber>;
    gid: z.ZodOptional<z.ZodNumber>;
    pid: z.ZodOptional<z.ZodNumber>;
    tokenId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
    verifiedBy: "bearer-token" | "unix-peer";
    capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
    pid?: number | undefined;
    uid?: number | undefined;
    gid?: number | undefined;
    tokenId?: string | undefined;
}, {
    surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
    verifiedBy: "bearer-token" | "unix-peer";
    capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
    pid?: number | undefined;
    uid?: number | undefined;
    gid?: number | undefined;
    tokenId?: string | undefined;
}>;
export declare const apiRequestEnvelopeSchema: z.ZodObject<{
    apiVersion: z.ZodLiteral<2>;
    requestId: z.ZodString;
    operation: z.ZodEnum<[CoreApiOperation, ...CoreApiOperation[]]>;
    caller: z.ZodOptional<z.ZodObject<{
        surface: z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>;
        name: z.ZodOptional<z.ZodString>;
        pid: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        pid?: number | undefined;
        name?: string | undefined;
    }, {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        pid?: number | undefined;
        name?: string | undefined;
    }>>;
    params: z.ZodOptional<z.ZodUnknown>;
}, "strip", z.ZodTypeAny, {
    requestId: string;
    apiVersion: 2;
    operation: CoreApiOperation;
    params?: unknown;
    caller?: {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        pid?: number | undefined;
        name?: string | undefined;
    } | undefined;
}, {
    requestId: string;
    apiVersion: 2;
    operation: CoreApiOperation;
    params?: unknown;
    caller?: {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        pid?: number | undefined;
        name?: string | undefined;
    } | undefined;
}>;
export declare const apiSuccessEnvelopeSchema: z.ZodObject<{
    apiVersion: z.ZodLiteral<2>;
    requestId: z.ZodString;
    ok: z.ZodLiteral<true>;
    result: z.ZodUnknown;
    timestamp: z.ZodNumber;
    caller: z.ZodOptional<z.ZodObject<{
        surface: z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>;
        verifiedBy: z.ZodEnum<["unix-peer", "bearer-token"]>;
        capabilities: z.ZodArray<z.ZodEnum<["daemon:read", "permissions:read", "permissions:request", "windows:read", "sessions:read", "sessions:write", "ui:read", "ui:act", "analysis:read", "discover:write", "media:capture", "media:record", "terminal:read", "terminal:record", "library:read", "library:write", "demo:write"]>, "many">;
        uid: z.ZodOptional<z.ZodNumber>;
        gid: z.ZodOptional<z.ZodNumber>;
        pid: z.ZodOptional<z.ZodNumber>;
        tokenId: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    }, {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    }>>;
    deliveryPath: z.ZodOptional<z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>>;
}, "strip", z.ZodTypeAny, {
    timestamp: number;
    ok: true;
    requestId: string;
    apiVersion: 2;
    result?: unknown;
    caller?: {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    } | undefined;
    deliveryPath?: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test" | undefined;
}, {
    timestamp: number;
    ok: true;
    requestId: string;
    apiVersion: 2;
    result?: unknown;
    caller?: {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    } | undefined;
    deliveryPath?: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test" | undefined;
}>;
export declare const apiErrorEnvelopeSchema: z.ZodObject<{
    apiVersion: z.ZodLiteral<2>;
    requestId: z.ZodOptional<z.ZodString>;
    ok: z.ZodLiteral<false>;
    error: z.ZodObject<{
        code: z.ZodEnum<["bad_request", "unauthorized", "forbidden", "not_found", "conflict", "unsupported_api_version", "permission_denied", "capability_denied", "capture_failed", "recording_failed", "daemon_unhealthy", "internal_error"]>;
        message: z.ZodString;
        hint: z.ZodOptional<z.ZodString>;
        details: z.ZodOptional<z.ZodType<unknown, z.ZodTypeDef, unknown>>;
        retryable: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        message: string;
        code: "bad_request" | "unauthorized" | "forbidden" | "not_found" | "conflict" | "unsupported_api_version" | "permission_denied" | "capability_denied" | "capture_failed" | "recording_failed" | "daemon_unhealthy" | "internal_error";
        hint?: string | undefined;
        details?: unknown;
        retryable?: boolean | undefined;
    }, {
        message: string;
        code: "bad_request" | "unauthorized" | "forbidden" | "not_found" | "conflict" | "unsupported_api_version" | "permission_denied" | "capability_denied" | "capture_failed" | "recording_failed" | "daemon_unhealthy" | "internal_error";
        hint?: string | undefined;
        details?: unknown;
        retryable?: boolean | undefined;
    }>;
    timestamp: z.ZodNumber;
    caller: z.ZodOptional<z.ZodObject<{
        surface: z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>;
        verifiedBy: z.ZodEnum<["unix-peer", "bearer-token"]>;
        capabilities: z.ZodArray<z.ZodEnum<["daemon:read", "permissions:read", "permissions:request", "windows:read", "sessions:read", "sessions:write", "ui:read", "ui:act", "analysis:read", "discover:write", "media:capture", "media:record", "terminal:read", "terminal:record", "library:read", "library:write", "demo:write"]>, "many">;
        uid: z.ZodOptional<z.ZodNumber>;
        gid: z.ZodOptional<z.ZodNumber>;
        pid: z.ZodOptional<z.ZodNumber>;
        tokenId: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    }, {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    }>>;
    deliveryPath: z.ZodOptional<z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>>;
}, "strip", z.ZodTypeAny, {
    timestamp: number;
    error: {
        message: string;
        code: "bad_request" | "unauthorized" | "forbidden" | "not_found" | "conflict" | "unsupported_api_version" | "permission_denied" | "capability_denied" | "capture_failed" | "recording_failed" | "daemon_unhealthy" | "internal_error";
        hint?: string | undefined;
        details?: unknown;
        retryable?: boolean | undefined;
    };
    ok: false;
    apiVersion: 2;
    requestId?: string | undefined;
    caller?: {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    } | undefined;
    deliveryPath?: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test" | undefined;
}, {
    timestamp: number;
    error: {
        message: string;
        code: "bad_request" | "unauthorized" | "forbidden" | "not_found" | "conflict" | "unsupported_api_version" | "permission_denied" | "capability_denied" | "capture_failed" | "recording_failed" | "daemon_unhealthy" | "internal_error";
        hint?: string | undefined;
        details?: unknown;
        retryable?: boolean | undefined;
    };
    ok: false;
    apiVersion: 2;
    requestId?: string | undefined;
    caller?: {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    } | undefined;
    deliveryPath?: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test" | undefined;
}>;
export declare const apiResponseEnvelopeSchema: z.ZodDiscriminatedUnion<"ok", [z.ZodObject<{
    apiVersion: z.ZodLiteral<2>;
    requestId: z.ZodString;
    ok: z.ZodLiteral<true>;
    result: z.ZodUnknown;
    timestamp: z.ZodNumber;
    caller: z.ZodOptional<z.ZodObject<{
        surface: z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>;
        verifiedBy: z.ZodEnum<["unix-peer", "bearer-token"]>;
        capabilities: z.ZodArray<z.ZodEnum<["daemon:read", "permissions:read", "permissions:request", "windows:read", "sessions:read", "sessions:write", "ui:read", "ui:act", "analysis:read", "discover:write", "media:capture", "media:record", "terminal:read", "terminal:record", "library:read", "library:write", "demo:write"]>, "many">;
        uid: z.ZodOptional<z.ZodNumber>;
        gid: z.ZodOptional<z.ZodNumber>;
        pid: z.ZodOptional<z.ZodNumber>;
        tokenId: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    }, {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    }>>;
    deliveryPath: z.ZodOptional<z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>>;
}, "strip", z.ZodTypeAny, {
    timestamp: number;
    ok: true;
    requestId: string;
    apiVersion: 2;
    result?: unknown;
    caller?: {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    } | undefined;
    deliveryPath?: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test" | undefined;
}, {
    timestamp: number;
    ok: true;
    requestId: string;
    apiVersion: 2;
    result?: unknown;
    caller?: {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    } | undefined;
    deliveryPath?: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test" | undefined;
}>, z.ZodObject<{
    apiVersion: z.ZodLiteral<2>;
    requestId: z.ZodOptional<z.ZodString>;
    ok: z.ZodLiteral<false>;
    error: z.ZodObject<{
        code: z.ZodEnum<["bad_request", "unauthorized", "forbidden", "not_found", "conflict", "unsupported_api_version", "permission_denied", "capability_denied", "capture_failed", "recording_failed", "daemon_unhealthy", "internal_error"]>;
        message: z.ZodString;
        hint: z.ZodOptional<z.ZodString>;
        details: z.ZodOptional<z.ZodType<unknown, z.ZodTypeDef, unknown>>;
        retryable: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        message: string;
        code: "bad_request" | "unauthorized" | "forbidden" | "not_found" | "conflict" | "unsupported_api_version" | "permission_denied" | "capability_denied" | "capture_failed" | "recording_failed" | "daemon_unhealthy" | "internal_error";
        hint?: string | undefined;
        details?: unknown;
        retryable?: boolean | undefined;
    }, {
        message: string;
        code: "bad_request" | "unauthorized" | "forbidden" | "not_found" | "conflict" | "unsupported_api_version" | "permission_denied" | "capability_denied" | "capture_failed" | "recording_failed" | "daemon_unhealthy" | "internal_error";
        hint?: string | undefined;
        details?: unknown;
        retryable?: boolean | undefined;
    }>;
    timestamp: z.ZodNumber;
    caller: z.ZodOptional<z.ZodObject<{
        surface: z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>;
        verifiedBy: z.ZodEnum<["unix-peer", "bearer-token"]>;
        capabilities: z.ZodArray<z.ZodEnum<["daemon:read", "permissions:read", "permissions:request", "windows:read", "sessions:read", "sessions:write", "ui:read", "ui:act", "analysis:read", "discover:write", "media:capture", "media:record", "terminal:read", "terminal:record", "library:read", "library:write", "demo:write"]>, "many">;
        uid: z.ZodOptional<z.ZodNumber>;
        gid: z.ZodOptional<z.ZodNumber>;
        pid: z.ZodOptional<z.ZodNumber>;
        tokenId: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    }, {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    }>>;
    deliveryPath: z.ZodOptional<z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>>;
}, "strip", z.ZodTypeAny, {
    timestamp: number;
    error: {
        message: string;
        code: "bad_request" | "unauthorized" | "forbidden" | "not_found" | "conflict" | "unsupported_api_version" | "permission_denied" | "capability_denied" | "capture_failed" | "recording_failed" | "daemon_unhealthy" | "internal_error";
        hint?: string | undefined;
        details?: unknown;
        retryable?: boolean | undefined;
    };
    ok: false;
    apiVersion: 2;
    requestId?: string | undefined;
    caller?: {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    } | undefined;
    deliveryPath?: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test" | undefined;
}, {
    timestamp: number;
    error: {
        message: string;
        code: "bad_request" | "unauthorized" | "forbidden" | "not_found" | "conflict" | "unsupported_api_version" | "permission_denied" | "capability_denied" | "capture_failed" | "recording_failed" | "daemon_unhealthy" | "internal_error";
        hint?: string | undefined;
        details?: unknown;
        retryable?: boolean | undefined;
    };
    ok: false;
    apiVersion: 2;
    requestId?: string | undefined;
    caller?: {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    } | undefined;
    deliveryPath?: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test" | undefined;
}>]>;
export declare const daemonEventEnvelopeSchema: z.ZodObject<{
    apiVersion: z.ZodLiteral<2>;
    eventId: z.ZodString;
    type: z.ZodEnum<["daemon.ready", "daemon.health", "permission.changed", "windows.changed", "session.created", "session.closed", "snapshot.observed", "decision.recorded", "action.completed", "artifact.added", "recording.status", "library.changed", "error"]>;
    emittedAt: z.ZodNumber;
    sessionId: z.ZodOptional<z.ZodString>;
    caller: z.ZodOptional<z.ZodObject<{
        surface: z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>;
        verifiedBy: z.ZodEnum<["unix-peer", "bearer-token"]>;
        capabilities: z.ZodArray<z.ZodEnum<["daemon:read", "permissions:read", "permissions:request", "windows:read", "sessions:read", "sessions:write", "ui:read", "ui:act", "analysis:read", "discover:write", "media:capture", "media:record", "terminal:read", "terminal:record", "library:read", "library:write", "demo:write"]>, "many">;
        uid: z.ZodOptional<z.ZodNumber>;
        gid: z.ZodOptional<z.ZodNumber>;
        pid: z.ZodOptional<z.ZodNumber>;
        tokenId: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    }, {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    }>>;
    deliveryPath: z.ZodOptional<z.ZodEnum<["stdio-mcp", "cli", "menubar", "slash-command", "http-mcp", "test", "unknown"]>>;
    data: z.ZodUnknown;
}, "strip", z.ZodTypeAny, {
    type: "error" | "session.created" | "decision.recorded" | "artifact.added" | "recording.status" | "session.closed" | "action.completed" | "daemon.ready" | "daemon.health" | "permission.changed" | "windows.changed" | "snapshot.observed" | "library.changed";
    apiVersion: 2;
    eventId: string;
    emittedAt: number;
    sessionId?: string | undefined;
    data?: unknown;
    caller?: {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    } | undefined;
    deliveryPath?: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test" | undefined;
}, {
    type: "error" | "session.created" | "decision.recorded" | "artifact.added" | "recording.status" | "session.closed" | "action.completed" | "daemon.ready" | "daemon.health" | "permission.changed" | "windows.changed" | "snapshot.observed" | "library.changed";
    apiVersion: 2;
    eventId: string;
    emittedAt: number;
    sessionId?: string | undefined;
    data?: unknown;
    caller?: {
        surface: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test";
        verifiedBy: "bearer-token" | "unix-peer";
        capabilities: ("daemon:read" | "permissions:read" | "permissions:request" | "windows:read" | "sessions:read" | "sessions:write" | "ui:read" | "ui:act" | "analysis:read" | "discover:write" | "media:capture" | "media:record" | "terminal:read" | "terminal:record" | "library:read" | "library:write" | "demo:write")[];
        pid?: number | undefined;
        uid?: number | undefined;
        gid?: number | undefined;
        tokenId?: string | undefined;
    } | undefined;
    deliveryPath?: "unknown" | "cli" | "stdio-mcp" | "menubar" | "slash-command" | "http-mcp" | "test" | undefined;
}>;
export interface ContractSurface {
    apiVersion: number;
    operations: string[];
    capabilities: string[];
    errorCodes: string[];
    clientSurfaces: string[];
    eventTypes: string[];
    operationParams: Record<string, string[]>;
    routes: {
        socketPath: string;
        socketMode: string;
        events: string;
        mcp: string;
    };
    envelopes: {
        request: string[];
        success: string[];
        error: string[];
        event: string[];
    };
}
export declare function contractSurface(): ContractSurface;
//# sourceMappingURL=schemas.d.ts.map