// ─── Core types ─────────────────────────────────────────────
export type {
  Platform,
  Element,
  Snapshot,
  SnapshotMetadata,
  Action,
  ActionType,
  ActResult,
  Driver,
  DriverTarget,
  Session,
  Step,
  CaptureMode,
  CapturePreset,
  CaptureRunStatus,
  CaptureRunPlannerSource,
  CaptureRunDecisionOutcome,
  CaptureRunRecordingState,
  CaptureRunCandidate,
  CaptureRunDecision,
  CaptureRunAction,
  CaptureRunArtifact,
  CaptureRunRecording,
  CaptureRunEvent,
  CaptureRunManifest,
  ResolveOptions,
  ResolveResult,
} from './core/types.js'

// ─── Session management ─────────────────────────────────────
export { SessionManager } from './core/session.js'
export type { CreateSessionOptions, AddStepOptions } from './core/session.js'

// ─── Storage ────────────────────────────────────────────────
export { getStoragePath, findProjectRoot } from './core/storage.js'

// ─── Resolution ─────────────────────────────────────────────
export { resolve, jaroWinkler } from './core/resolve.js'

// ─── Drivers ────────────────────────────────────────────────
export { CdpDriver } from './cdp/driver.js'
export type { CdpDriverOptions } from './cdp/driver.js'
export { NativeDriver } from './native/driver.js'
export { SimDriver } from './native/sim.js'

// ─── Computer Use (AX-first, focused-window scoped) ─────────
export { ComputerUse, NativeAxBridgePort, NativeVisionFallback, StubVisionFallback } from './computer-use/index.js'
export type {
  ComputerUseOptions,
  AxBridgePort,
  RawAxSnapshot,
  RawActRequest,
  RawActResult,
  RawClickAtRequest,
  RawKeyRequest,
  RawTypeTextRequest,
  RawVisionAvailability,
  RawVisionGrounding,
  VisionFallback,
  VisionContext,
  AxNode,
  AxWindow,
  AxStatus,
  AxSnapshot,
  AxTarget,
  ComputerUseAction,
  ActOutcome,
  FieldResult,
  FillFormResult,
} from './computer-use/index.js'

// ─── Utilities ──────────────────────────────────────────────
export { normalizeRole } from './core/normalize.js'
export { serializeSnapshot, serializeElement } from './core/serialize.js'

// ─── Intelligence ───────────────────────────────────────────
export { scoreElements, findRegions } from './intelligence/importance.js'
export { perceptualHash, hashDistance, diffSnapshots, detectChange } from './intelligence/change.js'
export { detectState, createStateTriggers } from './intelligence/states.js'
export type { StateTrigger, StateTriggerOptions } from './intelligence/states.js'
export { edgeDistance, regionLabel, boundingBox, clusterElements } from './intelligence/spatial.js'
export { frame, autoFrame } from './intelligence/framing.js'
export { crawl, discoverByScroll } from './intelligence/navigation.js'
export type {
  Viewport,
  UIState,
  ImportanceScore,
  ScoreFactor,
  RegionOfInterest,
  ChangeResult,
  ChangeDetail,
  StateDetection,
  NavigationGraph,
  ScreenNode,
  NavigationEdge,
  CrawlOptions,
  FrameOptions,
  FrameResult,
  CaptureIntent,
  CaptureManifest,
  CaptureEntry,
} from './intelligence/types.js'

// ─── Media (enhanced) ───────────────────────────────────────
export { prepareForCapture, restoreAfterCapture } from './media/clean.js'
export type { CleanOptions, CleanState } from './media/clean.js'
export {
  buildPosterFrameArgs,
  buildProbeArgs,
  extractPosterFrame,
  probeVideo,
} from './media/pipeline.js'
export type {
  PosterFrameOptions,
  VideoOptions,
  VideoProbeResult,
} from './media/pipeline.js'
export {
  CAPTURE_PRESETS,
  getCapturePresetDefinition,
  resolveRecordingCaptureOptions,
  resolveScreenshotCaptureOptions,
} from './media/presets.js'
export type {
  CapturePresetDefinition,
  RecordingCaptureDefaults,
  RecordingPresetInput,
  ResolvedScreenshotCaptureOptions,
  ScreenshotCaptureDefaults,
  ScreenshotPresetInput,
} from './media/presets.js'
export { createProductionBundle } from './media/production.js'
export type {
  ProductionAsset,
  ProductionAssetKind,
  ProductionBundleManifest,
  ProductionBundleOptions,
  ProductionBundleResult,
  ProductionBundleSource,
  ProductionQualityCheck,
  ProductionQualityLevel,
  ProductionQualityReport,
  ProductionQualityStatus,
  ProductionSourceType,
} from './media/production.js'
export { createAppleEditorHandoff } from './media/apple-editor-handoff.js'
export type {
  AppleEditorAsset,
  AppleEditorAssetRole,
  AppleEditorHandoffFile,
  AppleEditorHandoffManifest,
  AppleEditorHandoffOptions,
  AppleEditorHandoffResult,
} from './media/apple-editor-handoff.js'
export {
  compileEditPlan,
  editPlanBeatSchema,
  editPlanClaimSchema,
  editPlanNarrationSchema,
  editPlanSchema,
  narrationCacheKey,
  parseEditPlan,
} from './media/edit-plan.js'
export type {
  CompiledEditPlan,
  CompiledNarrationJob,
  EditPlan,
  EditPlanBeat,
  EditPlanClaim,
  EditPlanInput,
  EditPlanManifest,
  EditPlanNarration,
} from './media/edit-plan.js'
export { decodePng, encodePng, cropImage, resizeNearest, toGrayscale } from './media/png.js'
export type { RawImage } from './media/png.js'
export {
  DEFAULT_SECRET_PATTERNS,
  FfmpegUnavailableError,
  FrameScanInputError,
  TesseractOcrEngine,
  applyOcrConfusionMap,
  normalizeOcrText,
  sampleFrames,
  scanFrames,
  scanOcrText,
  scanText,
} from './media/frame-secret-scan.js'
export type {
  FrameFinding,
  FrameScanRange,
  FrameScanReport,
  FrameScanVerdict,
  OcrEngine,
  SampledFrame,
  SecretPattern,
  SecretSeverity,
  TextFinding,
} from './media/frame-secret-scan.js'

// Host-neutral hybrid composition; MCP/CLI expose async compose + compose-status.
export { composeStory, startStoryJob, getStoryStatus } from './pipeline/story.js'
export type { StoryResult, StoryStatus } from './pipeline/story.js'
export { storySchema, storyTimeline } from './pipeline/story-schema.js'
export type { Story, StoryInput, StoryScene } from './pipeline/story-schema.js'

// Audience / goal / channel -> direction profile (pacing, zoom, style, canvas,
// captions, audio targets) and a script lint against it. Pure, host-neutral.
export {
  detectBrief,
  resolveDirection,
  resolveDirectionFor,
  lintScript,
  CHANNEL_PROFILES,
  AUDIENCE_PROFILES,
  GOAL_PROFILES,
} from './direction/index.js'
export type {
  Audience,
  Goal,
  Channel,
  DirectionInput,
  DirectionBrief,
  DirectionProfile,
  DirectionFinding,
} from './direction/index.js'
