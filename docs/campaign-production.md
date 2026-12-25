# From a reviewed story to release files

Use `spectra campaign` to make a new render, review the encoded movie and copy approved assets into a local project. Each action accepts one JSON object or `@file.json`. Run from the project directory. Source paths in stories must be absolute. Use new output directories and keep originals private.

The commands use local files. Only the recording check needs the daemon. Install FFmpeg and ffprobe for rendering, Tesseract for frame checks and Chrome for local web replay. A missing or failed scan blocks approval. Exit code 2 indicates a failed readiness check, invalid compiler preview or non-clean standalone scan. Inspect the review before distribution even when rendering succeeds.

## 1. Check the recording service

```sh
spectra campaign doctor
spectra campaign doctor '{"target":"Safari","actions":true}'
```

For Mac apps, check the logged-in session, serving launcher and Screen Recording. Automated actions also require Accessibility. Web and simulator results cover service health only. To record a two-second sample, choose a specific target and pass `testRecording: true` and the project's `cwd`. This creates a silent recording, checks duration and decodes a frame. Open the returned path to confirm the correct window. The command leaves system permissions alone.

## 2. Refresh a shot or compile a story

Save an explicit recipe for a web screenshot in this project's library. Use a trusted local fixture with synthetic data. Keep credentials out of URLs and selectors.

```sh
spectra campaign recipe '{"assetId":"cap_example","recipe":{"url":"http://127.0.0.1:3000/demo","viewport":{"width":1280,"height":720},"steps":[{"selector":"main"}],"landmarks":["Overview"],"masks":[".clock"],"sourcePaths":["src/Overview.tsx"]}}'
spectra campaign freshness
spectra campaign recapture '{"assetId":"cap_example"}'
spectra campaign suggest '{"beats":[{"id":"intro","feature":"overview","platform":"web"}]}'
```

Replay checks selectors and landmarks in a fresh browser profile. It only permits local HTTP recipes and checks same-origin GET and HEAD requests on the page. Use a static test page. Steps are assertions. Comparison masks ignore changing areas such as clocks. **They do not hide pixels in saved media.** The first replay establishes a text baseline. Compare the before and after paths, then select a proposed capture by its new asset ID. The original stays in the library. Mapped Git changes flag a shot for inspection. A missing baseline returns unknown.

For [Storyline Workbench](story-studio.md), select footage by beat ID. This command saves a new production plan and leaves the narrative untouched.

```sh
spectra campaign bind '{"narrativePath":"narrative.json","outputPath":"production.json","selections":{"intro":"cap_example"},"cache":true}'
```

For a replacement, pass the previous `productionPath`, a new `outputPath` and only the changed selections. For finer control, author a separate `production.json`. Match each binding to a stable beat ID. Resolve unclear timing with `durationMs`. Supply a library ID or a story source object. Keep authored captions and message edits in `overrides`.

```json
{
  "canvas": {"width":1280,"height":720},
  "cache": true,
  "bindings": {
    "intro": {"assetId":"cap_example","durationMs":2000,"overrides":{"caption":"Open Overview"}},
    "detail": {"source":{"kind":"capture","input":"/absolute/detail.mp4","evidence":"Recorded walkthrough"},"durationMs":3000}
  }
}
```

```sh
spectra campaign compile '{"narrativePath":"narrative.json","productionPath":"production.json"}'
```

Inspect the proposed scenes and resolve all errors. Repeat with the same paths, `write: true`, a fresh `outputPath` and the returned `revision`, `productionRevision` and `sourceRevision` as `expectedRevision`, `expectedProductionRevision` and `expectedSourceRevision`. Changes require a new preview. Use a dedicated local folder for each HTML scene with at most 512 entries and 256 MiB. Keep renders and plans outside that folder.

## 3. Render and make channel versions

Render a compiled story with `spectra campaign render '{"storyPath":"story.json","outDir":"renders/v1"}'`. For a short edit, skip compilation and save the following as `edit.json`.

```json
{
  "title":"Find an item",
  "outDir":"renders/v1",
  "preview":true,
  "cache":true,
  "segments":[
    {"id":"list","input":"list.mp4","message":"Open the list","durationMs":2000},
    {"id":"detail","input":"detail.mp4","message":"Inspect the result","startMs":500,"durationMs":2500,
     "evidence":"Recorded in the test account",
     "focus":[{"startMs":200,"endMs":1900,"cx":0.6,"cy":0.4,"scale":1.4,"confidence":0.95}]}
  ],
  "outro":{"id":"finish","input":"end.png","still":true,"message":"Try it","durationMs":1000}
}
```

Run `spectra campaign assemble @edit.json`. Review the timeline, set `preview` to false and run again. Focus uses normalized coordinates and times relative to the trimmed clip. Confidence below 0.8 or `reducedMotion: true` keeps the frame wide. Imported clips fit the canvas with letterboxing. Captions appear in the SRT file. Narration replaces source audio and lowers music during speech. Use `duckMusic: false` to disable this. Direction profiles set peak targets for narration and music with a maximum 24 dB boost.

The opt-in cache reuses verified clips under the output parent for up to seven days, 64 entries or 1 GiB. HTML and polished captures render afresh. Use a private per-project output parent. To retry, use the same parent and a fresh output directory.

```sh
spectra campaign variants '{"storyPath":"renders/v1/story.json","outDir":"versions","preview":true,"targets":[{"channel":"docs"},{"channel":"short-vertical","overrides":{"detail":{"caption":"Inspect this item"}}}]}'
```

Review the channel findings. Change the caption, duration or source by scene ID when an alternative framing works better. Remove `preview` to render each channel in its own directory. Review and approve each version separately.

## 4. Review, correct and distribute

```sh
spectra campaign review '{"outDir":"renders/v1"}'
spectra campaign scan '{"outDir":"renders/v1","fps":2}'
spectra campaign redact '{"outDir":"renders/v1","destination":"renders/masked","masks":[{"x":10,"y":20,"width":200,"height":80,"startMs":0,"endMs":1500}]}'
```

Automatic OCR checks the first frame of each scene and targets one sample per second. Longer movies use wider intervals to keep the scan within 600 frames. Inspect `scan.selection.indices` for the exact coverage. Check the full movie, audio, captions, claims and cut strips yourself. OCR can miss private information. Timed masks cover pixels in a new movie. Edit audio and subtitles at the source. Review the new copy after the rescan.

Studio can load the cuts and accept a review for its completed render. With the CLI, use `decide` with `outDir`, the current `revision`, `reviewer`, a `comment` and optional `sceneId`. A new comment reopens review. Only a human who has completed the checks should submit `approve`, `claimsChecked` and `playbackChecked` as true. Approval is a local review record. Keep the project and its decisions in a trusted folder.

```sh
spectra campaign sync '{"outDir":"renders/v1","root":"docs","placements":[{"asset":"master.mp4","path":"demo.mp4"},{"asset":"poster.png","path":"demo.png"}]}'
```

Preview first. Use an existing local root with existing subdirectories. Keep the render and its private backups outside that root on the same volume. Replacements require hard-link support. For replacements, check the original and set `previousSha256` to its expected hash. To apply, add `apply: true` and the approved `revision`. The receipt records hashes and backup paths. Restore from the backup only after checking the destination for later edits. For Apple editors, use `handoff` with `outDir`, the approved `revision` and a new `destination`. Verify the local movie and captions before importing or publishing. Neither command publishes online.
