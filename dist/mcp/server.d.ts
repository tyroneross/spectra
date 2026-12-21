import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { DaemonClient } from '../client/daemon-client.js';
/**
 * Flat ZodRawShape for the `spectra_demo` tool input — exported (rather than
 * inlined into the `server.tool(...)` call) so tests can validate the EXACT
 * shape the MCP SDK enforces at the public boundary, instead of only
 * exercising the daemon-side handleDemo handler (which a prior pass did,
 * masking the fact that the SDK rejected polish-clip/polish-script before
 * forward() ever ran). Keep this a flat object of zod fields (not a
 * discriminatedUnion) — that's what server.tool()'s SDK signature requires.
 */
export declare const spectraDemoInputShape: {
    storyPath: z.ZodOptional<z.ZodString>;
    outDir: z.ZodOptional<z.ZodString>;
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
    action: z.ZodEnum<["direct", "scan", "polish", "auto-ramp", "record-composite", "polish-clip", "polish-script", "run-script", "compose", "compose-status"]>;
    direction: z.ZodOptional<z.ZodObject<{
        text: z.ZodOptional<z.ZodString>;
        audience: z.ZodOptional<z.ZodEnum<["developer", "enterprise", "investor", "smb", "consumer"]>>;
        goal: z.ZodOptional<z.ZodEnum<["awareness", "evaluation", "conversion", "onboarding", "retention"]>>;
        channel: z.ZodOptional<z.ZodEnum<["short-vertical", "paid-social", "linkedin", "product-hunt", "app-store", "website-hero", "youtube-demo", "youtube-tutorial", "docs", "sales-deck"]>>;
        platform: z.ZodOptional<z.ZodEnum<["web", "macos", "ios", "watchos", "terminal"]>>;
        durationSec: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        text?: string | undefined;
        platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | undefined;
        audience?: "developer" | "enterprise" | "investor" | "smb" | "consumer" | undefined;
        goal?: "awareness" | "evaluation" | "conversion" | "onboarding" | "retention" | undefined;
        channel?: "docs" | "app-store" | "short-vertical" | "paid-social" | "linkedin" | "product-hunt" | "website-hero" | "youtube-demo" | "youtube-tutorial" | "sales-deck" | undefined;
        durationSec?: number | undefined;
    }, {
        text?: string | undefined;
        platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | undefined;
        audience?: "developer" | "enterprise" | "investor" | "smb" | "consumer" | undefined;
        goal?: "awareness" | "evaluation" | "conversion" | "onboarding" | "retention" | undefined;
        channel?: "docs" | "app-store" | "short-vertical" | "paid-social" | "linkedin" | "product-hunt" | "website-hero" | "youtube-demo" | "youtube-tutorial" | "sales-deck" | undefined;
        durationSec?: number | undefined;
    }>>;
    input: z.ZodOptional<z.ZodString>;
    threshold: z.ZodOptional<z.ZodNumber>;
    deadSpeed: z.ZodOptional<z.ZodNumber>;
    minDeadSec: z.ZodOptional<z.ZodNumber>;
    maxWidth: z.ZodOptional<z.ZodNumber>;
    crf: z.ZodOptional<z.ZodNumber>;
    fps: z.ZodOptional<z.ZodNumber>;
    spec: z.ZodOptional<z.ZodObject<{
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
    }>>;
    out: z.ZodOptional<z.ZodString>;
    appA: z.ZodOptional<z.ZodString>;
    titleA: z.ZodOptional<z.ZodString>;
    labelA: z.ZodOptional<z.ZodString>;
    appB: z.ZodOptional<z.ZodString>;
    titleB: z.ZodOptional<z.ZodString>;
    labelB: z.ZodOptional<z.ZodString>;
    durationSeconds: z.ZodOptional<z.ZodNumber>;
    caption: z.ZodOptional<z.ZodString>;
    spotlight: z.ZodOptional<z.ZodUnion<[z.ZodEnum<["none", "a", "b"]>, z.ZodObject<{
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
    }>]>>;
    cursor: z.ZodOptional<z.ZodBoolean>;
    outPath: z.ZodOptional<z.ZodString>;
    sessionId: z.ZodOptional<z.ZodString>;
    async: z.ZodOptional<z.ZodBoolean>;
    clicksJson: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodArray<z.ZodObject<{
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
    }>]>>;
    script: z.ZodOptional<z.ZodObject<{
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
    }>>;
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
    cdpUrl: z.ZodOptional<z.ZodString>;
};
export declare const spectraComputerUseInputShape: {
    action: z.ZodEnum<["snapshot", "act", "fill-form"]>;
    app: z.ZodOptional<z.ZodString>;
    pid: z.ZodOptional<z.ZodNumber>;
    sessionId: z.ZodOptional<z.ZodString>;
    threshold: z.ZodOptional<z.ZodNumber>;
    op: z.ZodOptional<z.ZodObject<{
        kind: z.ZodEnum<["click", "set-value", "key"]>;
        role: z.ZodOptional<z.ZodString>;
        label: z.ZodOptional<z.ZodString>;
        value: z.ZodOptional<z.ZodString>;
        key: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        kind: "click" | "key" | "set-value";
        label?: string | undefined;
        role?: string | undefined;
        key?: string | undefined;
        value?: string | undefined;
    }, {
        kind: "click" | "key" | "set-value";
        label?: string | undefined;
        role?: string | undefined;
        key?: string | undefined;
        value?: string | undefined;
    }>>;
    fields: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
};
/**
 * Build a coreless Spectra MCP server bound to the given daemon client. The
 * client is injectable so tests can point it at a mock daemon.
 */
export declare function createSpectraServer(client: DaemonClient): McpServer;
/** Default stdio entry — the path Claude Code spawns (coreless daemon proxy). */
export declare function startStdio(): Promise<void>;
//# sourceMappingURL=server.d.ts.map