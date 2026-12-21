// ─── Session management ─────────────────────────────────────
export { SessionManager } from './core/session.js';
// ─── Storage ────────────────────────────────────────────────
export { getStoragePath, findProjectRoot } from './core/storage.js';
// ─── Resolution ─────────────────────────────────────────────
export { resolve, jaroWinkler } from './core/resolve.js';
// ─── Drivers ────────────────────────────────────────────────
export { CdpDriver } from './cdp/driver.js';
export { NativeDriver } from './native/driver.js';
export { SimDriver } from './native/sim.js';
// ─── Computer Use (AX-first, focused-window scoped) ─────────
export { ComputerUse, NativeAxBridgePort, NativeVisionFallback, StubVisionFallback } from './computer-use/index.js';
// ─── Utilities ──────────────────────────────────────────────
export { normalizeRole } from './core/normalize.js';
export { serializeSnapshot, serializeElement } from './core/serialize.js';
// ─── Intelligence ───────────────────────────────────────────
export { scoreElements, findRegions } from './intelligence/importance.js';
export { perceptualHash, hashDistance, diffSnapshots, detectChange } from './intelligence/change.js';
export { detectState, createStateTriggers } from './intelligence/states.js';
export { edgeDistance, regionLabel, boundingBox, clusterElements } from './intelligence/spatial.js';
export { frame, autoFrame } from './intelligence/framing.js';
export { crawl, discoverByScroll } from './intelligence/navigation.js';
// ─── Media (enhanced) ───────────────────────────────────────
export { prepareForCapture, restoreAfterCapture } from './media/clean.js';
export { buildPosterFrameArgs, buildProbeArgs, extractPosterFrame, probeVideo, } from './media/pipeline.js';
export { CAPTURE_PRESETS, getCapturePresetDefinition, resolveRecordingCaptureOptions, resolveScreenshotCaptureOptions, } from './media/presets.js';
export { createProductionBundle } from './media/production.js';
export { createAppleEditorHandoff } from './media/apple-editor-handoff.js';
export { compileEditPlan, editPlanBeatSchema, editPlanClaimSchema, editPlanNarrationSchema, editPlanSchema, narrationCacheKey, parseEditPlan, } from './media/edit-plan.js';
export { decodePng, encodePng, cropImage, resizeNearest, toGrayscale } from './media/png.js';
export { DEFAULT_SECRET_PATTERNS, FfmpegUnavailableError, FrameScanInputError, TesseractOcrEngine, applyOcrConfusionMap, normalizeOcrText, sampleFrames, scanFrames, scanOcrText, scanText, } from './media/frame-secret-scan.js';
// Host-neutral hybrid composition; MCP/CLI expose async compose + compose-status.
export { composeStory, startStoryJob, getStoryStatus } from './pipeline/story.js';
export { storySchema, storyTimeline } from './pipeline/story-schema.js';
// Audience / goal / channel -> direction profile (pacing, zoom, style, canvas,
// captions, audio targets) and a script lint against it. Pure, host-neutral.
export { detectBrief, resolveDirection, resolveDirectionFor, lintScript, CHANNEL_PROFILES, AUDIENCE_PROFILES, GOAL_PROFILES, } from './direction/index.js';
//# sourceMappingURL=index.js.map