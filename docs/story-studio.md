# Compose captured and generated video

Spectra can combine app recordings, authored HTML motion, and imported renders into one video. Capture still uses the real app. Generated scenes explain concepts or add openings and transitions. The same `spectra_demo` tool and `spectra demo` CLI work in Claude, Codex and other MCP/CLI agents.

## Show and edit a storyline

The default storyline editor is the shipped Storyline Workbench:

```sh
spectra storyline .spectra/campaigns/my-video
```

Open the printed loopback URL in your browser (or `et view open <url>` in Easy Terminal). The server stays in the foreground; stop it with Ctrl+C. It needs no daemon, credentials, or external service. It serves only the editor and that campaign's narrative API, not the campaign directory or footage.

From a source checkout, use `node bin/spectra storyline <campaign-directory>` after building if the `spectra` executable is not on PATH.

Each card shows a narrative beat's message, role, and timing. Drag to reorder or use the arrow buttons, expand details to edit the message/description/purpose, and add or remove beats. Save writes `narrative.json` and its Markdown copy. New campaigns start empty. Existing narratives retain their content and additional metadata. Compare shows the version loaded at editor open against the last saved version. Reset restores the last saved working draft; download preserves unsaved work. Save conflicts keep the draft rather than overwriting a newer file.

The shared template is `templates/storyline-workbench.html`; agents should use it instead of creating campaign-specific editors. `narrative.json` uses `schemaVersion: 1`, `campaign`, `title`, optional `savedAt`, and ordered `beats` containing `id`, `role`, `time`, `message`, `description`, and `purpose`. IDs must be unique. Saved beats require a message; an empty beat list is valid. Additional fields are preserved.

Capture instructions are a separate, optional step before production. The workbench edits the narrative; it does not record or render. Story Builder translates the reviewed narrative into the executable `story.json` scene format described below.

### Where it fits and how agents open it

For marketing campaigns: Strategy → Concepts → Proof → **Storyboard (Storyline Workbench)** → optional capture instructions → Produce → Quality. Educational or already-written stories can enter directly at storyline review. Editing a storyline alone never starts production.

Claude Code's `/spectra` router sends storyline requests to the `story-builder` skill. Codex discovers that same skill through the plugin's `skills/` directory; no slash-command support is required. Both use the same local Node CLI, browser editor, and narrative files. The browser editor is a CLI workflow, not an MCP action. The [native Campaign Studio](campaign-studio.md) also edits these shared narrative files and provides recording and rendering controls. Composition remains a separate CLI/MCP operation.

An installed plugin must contain the new template and compiled storyline server. Older cached versions cannot launch the editor even if their skill is named `story-builder`; use the current source checkout or an updated package. Package compatibility and shared CLI tests do not establish that an already-running host has reloaded its plugin.

Run `npm run build`, then `node examples/hybrid-story/render.mjs /absolute/new-output`. Append a recording path to insert a three-second real-app shot. The example is generated from source, requires FFmpeg and Chrome, and uses no credentials. The npm package ships `examples/` and this product document so the skill links also work after installation.

## Minimal story

```json
{
  "schemaVersion": 1,
  "id": "explanation",
  "title": "Explain one idea",
  "canvas": { "width": 1280, "height": 720 },
  "fps": 30,
  "scenes": [{
    "id": "idea",
    "keyMessage": "State the point this scene teaches",
    "durationMs": 4000,
    "source": { "kind": "html", "entry": "/absolute/scene/scene.html", "seed": 7, "props": { "heading": "One idea" } }
  }]
}
```

The authoritative parser is `src/pipeline/story-schema.ts` (built as `dist/pipeline/story-schema.js`). Unknown story fields reject rather than silently disappearing. Canvas dimensions are even, 64–4096 pixels; fps is 1–60; stories are at most 30 minutes. Each scene rounds its duration to an integer frame count once. Captions, narration, review frames and the manifest use those boundaries.

Other sources:

```json
{"kind":"capture","input":"/absolute/capture.mp4","startMs":0,"evidence":"Session / capture evidence locator","keepAudio":false}
{"kind":"media","input":"/absolute/render.mp4","startMs":0,"producer":"HyperFrames, Remotion or another renderer","sourcePath":"/absolute/original-project.json","keepAudio":false}
```

Inputs must be absolute regular local files. Video imports normalize fps and scale with letterboxing, never stretching. Use `media` for external generated videos; media imports are labeled illustrations. Stills and overlapping crossfades are not supported in version1. Animate a still in HTML or import an encoded render. Cuts preserve each scene's full allocation; smooth continuity comes from authored entry/exit motion.

A capture source may add `polish: {script: {beats: [...]}, style: "cool", spotlight: {...}}`. It reuses Spectra's framing, captions and zoom. Nested scripts reject `title` to prevent implicit intro timing shifts; use an explicit story opening. Each beat must fit its scene. The existing standalone `polish-clip` and `polish-script` actions also accept the existing `style`, `spotlight`, and `autoFocus` options through MCP/CLI.

`claims` reuse edit-plan claim records (`id`, `text`, `status`, `evidence`). Scenes refer to them using `claimIds`. Unknown, blocked, or evidence-free used claims reject. An evidence locator is an author-supplied basis, not independently verified product proof.

## Motion contract

```js
window.renderFrame = async (ms, {width, height, props}) => {
  // Assign the complete state from ms; never increment the old state.
  document.querySelector('h1').textContent = props.heading;
  document.querySelector('h1').style.opacity = String(Math.min(1, ms / 500));
};
```

Spectra seeks each frame explicitly and waits for the returned promise, fonts and images. CSS animations pause and seek to the same time. Date/performance use scene time; random resets from the scene seed and time. A zero→end→zero check rejects common stateful renderers, allowing at most one 8-bit color level of Chrome gradient dithering per channel. Authors must still avoid wall-clock timers, media playback and state accumulated across frames. Cross-machine font/browser differences can change pixels; bundle fonts and retain versions when exact reproduction matters.

HTML runs in an isolated temporary Chrome profile. A restricted HTTP server exposes supported asset types only within the scene's real directory; symlink escapes reject. CSP and request interception block outside requests, popups, workers and remote dependencies. Use a dedicated folder with only intended assets. Trusted authored content only: these restrictions are not a security boundary for hostile HTML. No user Chrome profile or account credentials are used.

## Voice and audio

Optional `narration` entries are `{sceneId, offsetMs, file, text}`. Every clip's measured duration must fit the assigned scene without overlapping another narration clip. Captions use those measured spans unless a scene sets `caption`. Supply intentional narration through your existing voice workflow; the composer neither chooses a TTS vendor nor changes Spectra's voice.

Optional `music` is an audio path; `sfx` is `[{atMs,file}]` on the master timeline. Existing Spectra mixing keeps audio pinned to video duration. Music ducks under SFX; music is not automatically ducked under voice, so pre-level it. Capture audio is muted by default. If narration exists it replaces source audio across the master; otherwise explicit `keepAudio` preserves it.

## Render and review

```sh
spectra demo '{"action":"compose","storyPath":"/absolute/story.json","outDir":"/absolute/new-output"}'
spectra demo '{"action":"compose-status","outDir":"/absolute/new-output"}'
```

`compose` is async-only over MCP/CLI and returns a job ID and `running` status after its snapshot/status are saved. Poll until `completed`, `failed` or `interrupted`. Outputs must use a new directory, so concurrent jobs cannot overwrite one another. Jobs do not auto-resume after daemon restart; poll marks unfinished jobs interrupted and an explicit retry uses a new directory. Graceful daemon shutdown cancels active rendering. Library callers can await `composeStory(story, outDir)` directly.

Completed outputs: `master.mp4` (H.264/AAC), `story.json`, `captions.srt`, `manifest.json`, `poster.png`, `reviews/contact-sheet.png`, and six-frame `reviews/cut-N.png` strips around each cut. Source hashes/provenance and measured narration remain in the manifest. Keep the original source directories: the story snapshot references inputs and does not copy the full asset tree.

Inspect encoded reviews and sound before sharing, repair the largest defects, and render a new version. Run `spectra scan-frames <master.mp4>` on captured content and resolve privacy findings. The manifest starts at `needs-review` with privacy scanning `not-run`: render completion proves media generation, not privacy approval, factual correctness or viewer comprehension.

Video-production requests and FFmpeg rendering have no fixed tool/encoding deadline (timeout `0`). Script/capture duration controls media length; explicit cancellation and process failures still stop work. MCP idle cleanup pauses while a forwarded request is active. Short control calls and individual browser health/seek operations retain their separate failure detection. A host can impose its own MCP deadline; async compose/status keeps long renders independent of that caller limit.

## Text and essay output

The storyline workbench also writes text and essays. Select **Text** or **Essay** in Output, then edit the full draft or explicitly build it from the ordered beats. Rebuilding a nonempty draft requires confirmation. Beat edits never silently replace authored prose.

`narrative.json` remains authoritative. Optional `outputFormat` is `video`, `text` or `essay`; optional `draft` holds authored prose. Older files remain valid and open in video mode. Save writes Markdown plus plain text for text/essay output; Download output exports the current working draft without requiring a project save. Browser recovery retains the output choice and prose. The existing before/after comparison covers beat cards. No capture daemon, model, API key or video render is required.


### Page editor

The storyline workbench also supports `outputFormat: "page"` with optional `pages` data: `{id,title,sections:[{id,level,heading,body}]}`. A page title is H1; sections use H2–H4 in preorder without skipping parents. Page and section IDs must be unique. The limits are 20 pages and 100 sections per page within the existing 256 KiB save limit.

The page editor keeps content in separate editable areas and carries descendants when a section moves. Sibling moves stay within the same parent. Nest/Unnest change the hierarchy explicitly. Page output saves the same authoritative JSON and exports the page structure to Markdown/plain text; it does not rewrite the independent essay or video beats. Markdown H1–H4 imports are explicit and confirmed. Browser recovery and stale-save protection include page data.
