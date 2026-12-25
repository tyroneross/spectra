---
name: story-builder
description: Show, draft, edit, or reorder a storyline for video, text, or essays in Spectra's default Storyline Workbench, or build a video from captured footage, authored motion scenes, and imported renders. Use for narrative beat lists, educational explainers, generated videos, or hybrid product stories. Claude and Codex use the same editor CLI and composition CLI/MCP.
user-invocable: false
---

# Story builder

Create and edit the storyline and its sources. Text and essays end with writing exports; render and inspect encoded media only when a video is requested. Spectra keeps its real-app capture, voiceover, design presets, zoom, spotlight and audio tools. The composer adds a common clock and flexible generated scenes. No fixed scene template or external animation dependency is required.

## Default storyline presentation and editing

Use Spectra's shipped **Storyline Workbench** whenever showing or editing a storyline. Start `spectra storyline <campaign-directory>` and open the returned loopback URL in the host's browser or Canvas. Use `et view open <url>` in Easy Terminal. Keep the server running while the user edits; stop it when the editing session ends. Do not generate a replacement editor or copy a prior campaign's HTML.

For show/edit/reorder requests, stop at the editor. Do not begin recording or rendering. For a request to draft a new story, write the campaign-specific narrative data first, then open it for review; do not replace an existing narrative without reading it.

If `spectra` is not on PATH, invoke `node <Spectra-package-root>/bin/spectra storyline <absolute-campaign-directory>` from the installed package or source checkout. Resolve that package root from this skill's location; do not assume the current project is the Spectra repository.

The canonical presentation template is `templates/storyline-workbench.html`. It shows draggable numbered beats with a visible key message and expandable role, timing, description and purpose fields; arrow controls support keyboard reordering. It also supports add/remove, reset to the last saved version, draft download, and comparison with the storyline loaded at editor open.

Read `<campaign-directory>/narrative.json` before starting when it exists. Preserve its campaign-specific text and additional metadata. New campaigns open empty; never seed another product's story. The narrative contract is `{schemaVersion:1,campaign,title,savedAt,beats:[{id,role,time,message,description,purpose}]}`. Each ID is unique and each saved beat needs a key message. Saving writes authoritative `narrative.json` and a derived `narrative.md`; browser recovery is explicitly separate from project saves. A conflicting external edit keeps the working draft for download and comparison.

After storyline review, offer capture instructions as an optional pre-production step. The user may skip them. Narrative beats describe the story; capture instructions describe actions in the app. The editor does not start recording or rendering. Translate the reviewed narrative into the executable `story.json` contract below; `narrative.json` is not a compose input.

## Text and essay workflows

The same workbench supports **Video storyline**, **Text**, and **Essay** outputs. For writing, set `outputFormat` to `text` or `essay` and put the authored prose in `draft`; preserve the existing beats as its editable outline. The output and draft fields are optional so older narrative files still open.

In the UI, write directly or explicitly build from the ordered beats. Replacing a nonempty writing draft requires confirmation. Save retains `narrative.json` and writes Markdown/plain-text outputs; Download output exports the current working copy. Browser recovery includes prose and output choice. Beat changes never silently rewrite authored prose. No capture or video render is needed.

## Pages and heading hierarchy

Choose **Page editor** to work with pages, H2 sections and H3/H4 subsections. Each heading has its own content field. Reorder sibling sections by grip or arrows; the whole subtree moves together. Nest and Unnest explicitly change the parent. The page outline and heading styles show the same hierarchy. Page titles are H1.

Optional `pages` retains ordered `{id,title,sections:[{id,level,heading,body}]}` objects in the narrative JSON. IDs are unique across pages and sections; headings cannot skip a parent. Page output exports that structure as Markdown and plain text. The original `draft` and video `beats` remain independent. Use writing draft explicitly replaces page structure after confirmation; plain prose becomes one section rather than guessing headings. Undo, reset, browser recovery and download include the page layout.

## Production workflow

1. State audience, learning goal, one governing message, facts and evidence. Define each scene's purpose, claim boundary, entry state, exit state, duration and source. Keep real product facts distinct from illustrative film choices. Use `product-marketing` for marketing strategy and `video-design` for pacing/design; educational structure follows the learning goal.
2. Capture real behavior using `content-capture` / `host-walkthrough`. Use existing `polish-script` to frame, zoom and caption app footage. A story capture scene can also contain `source.polish` with a beat script and `cool`, `warm` or `bold` preset. Its script has no title, actions or sound: create explicit opening scenes and use master SFX instead. Never recreate a product UI and label it captured proof.
3. Author arbitrary offline HTML/CSS/SVG/canvas in a dedicated scene folder. Expose `window.renderFrame(ms, {width, height, props})`; set the complete visible state on every call. It may return a promise. Use only the supplied time, not timers, playback, live fetches or accumulated deltas. Spectra freezes Date/performance, seeds random per time, waits for fonts/images and checks a repeated seek. The check catches common mistakes; it does not certify every frame. Bundle fonts/assets locally for reproducibility.
4. Write a version-1 story JSON following [the current contract](../../docs/story-studio.md). Use absolute input paths. Sources: `html` with entry/seed/props; `capture` with recording/evidence; `media` with video/producer/sourcePath. Import HyperFrames, Remotion or other render outputs as `media`; do not require those engines for core Spectra. `canvas` is authored per format; make separate vertical/square layouts rather than silently cropping.
5. For narration, supply intentional audio clips with `sceneId`, `offsetMs`, `file`, `text`. Measure each clip: Spectra rejects overrun/overlap. No TTS provider is selected or credentialed automatically. Existing voice-generation workflow supplies audio files. Narration replaces source audio; music/SFX mix on master time. Pre-level music below speech, using `audio-cues`. Source audio defaults muted; `keepAudio` is explicit.
6. Call `spectra_demo {"action":"compose","storyPath":"/absolute/story.json","outDir":"/absolute/new-output"}`. It acknowledges a durable job immediately. Poll `compose-status` with `outDir` until completed/failed/interrupted. CLI uses the identical JSON: `spectra demo '<json>'`. No shell-specific or model-specific wrapper is needed.
7. Inspect master MP4, captions, poster, contact sheet and every cut strip. Check spoken/visual alignment, readability, entry/exit continuity, factual support and capture privacy. Fix the biggest concrete defects locally and render to a new output directory. Run `spectra scan-frames <master.mp4>` and review its findings before sharing. A completed render remains `needs-review`; it is not automatic privacy approval or learning-effectiveness proof.

HTML runs in a fresh Chrome profile with restricted local assets and blocked network. Only trusted authored content is supported; this is not a hostile-code sandbox. Never access credentials or reuse a personal browser profile. No Keychain or service connection is required for composition.

Outputs retain a validated story snapshot, input hashes, source provenance and references. Keep the original scene folders and captured inputs alongside the bundle; the snapshot does not copy every source asset. On daemon restart unfinished jobs become interrupted; retry in a new directory. Existing results are never overwritten.

## Campaign production

For multiple recordings, stills, channel variants or local distribution, follow [campaign production](../../docs/campaign-production.md). Preview with `spectra campaign compile` or `assemble`. Show the output, cuts and privacy findings to the reviewer. Leave approval and playback attestations to the human reviewer. Preview local placements before applying an authorized replacement.
