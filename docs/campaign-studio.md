# Native Campaign Studio

Spectra now opens a SwiftUI Campaign Studio window, with quick recording still available in the menu bar. The native window follows the existing Aurora Glass direction and uses the shared `.spectra/campaigns/<campaign-id>` files.

Choose a project folder, then create or select a campaign. The app remembers the last chosen project. Strategy edits the eight creative-brief fields. Concepts, Proof and Quality edit the campaign Markdown documents. Storyboard offers ordered story beats and the original script, storyboard and production-plan documents. Save uses Command-S; recording uses Command-Shift-R.

Story beats save to `narrative.json` and regenerate `narrative.md`, using the same revision checks and lock as the browser Storyline Workbench. Unknown metadata survives edits. Concurrent saves reject overwrite and retain the native draft. Unsaved edits are protected on campaign/project switches, window close and app quit. Closing a window while recording does not stop the shared recorder; stop it from the menu bar.

Produce records a running Mac app, URL or PID through Spectra's existing service. Microphone and app audio are separate opt-ins. Voice capture requires macOS 15. Permission is requested only when starting a recording with Microphone enabled. Optional capture instructions precede media production and can be skipped. A recording started and stopped from Studio is added to that campaign's library after a verified saved path is returned. Recordings controlled entirely from the menu bar remain in their chosen project and can be imported explicitly.

Media import and screenshots use the existing library API. Campaign media keeps its canonical feature ID plus a project-path hash tag so equal campaign slugs in different projects stay separate. Library previews use actual returned files or verified cache copies. Project and campaign switching pauses while a recording, media operation or render is active.

Rendering takes an existing executable `story.json`; narrative beats remain the editorial plan. The native app submits the existing asynchronous compose operation, polls scene progress, and opens the verified output movie. Check Render Status recovers visibility after a transport failure. Each render gets a fresh output directory inside the campaign; symlinked render directories are rejected. Completion means the media needs human review, with approval and privacy checks still recorded in campaign artifacts.

Concept generation, evidence collection and campaign review run through the host-agent planning workflow. Save edits, then use Copy Planning Request to paste a source-backed request into the host chat. The native app does not simulate generation or advance manifest states from field coverage.

## Layout and brand

The default window is 1140 × 780 points. Below 820 points, the six stages move into two rows above the editor. Below 1100 points, campaign details appear below the main content; the toolbar can hide them. The supported minimum is 680 × 540. Native text, materials, controls and semantic colors follow system appearance. Indigo identifies the active stage; a deeper indigo preserves text contrast in light appearance.

The spectral-ribbon S is available in `assets/brand/spectra-ribbon-master.png`, the SpectraMark asset and the complete macOS AppIcon catalog. The generation prompt is retained with the brand source.

## Verification — November 1, 2026

- Debug and Apple Silicon Release app builds passed with ad-hoc signing and eight bundled helpers. The assembled Release app passed deep, strict signature verification.
- 28 selected XCTest cases passed: 5 campaign workspace, 10 production adapter and 13 daemon client.
- IBR inspected the running native preview at 1140 × 792, 760 × 720 and 680 × 640 outer window sizes. Resizing was confirmed by exact AXWindow readback; stage reflow and the microphone/app-audio controls were inspected in rendered pixels. Dark and light native appearances were inspected.
- Native interaction edited and saved a brief to its canonical Markdown file; native keyboard input and Save wrote a narrative and its Markdown copy. AX value replacement alone does not reliably update SwiftUI multiline bindings; keyboard input was required for that check.
- Closing with an unsaved beat opened the native discard warning; Keep Editing retained the window and draft.
- Preview fixtures live in isolated temporary project folders. They never seed a real project. Preview Start is disabled and its recorder points at an unavailable socket.
- Live hardware microphone capture, permission acceptance and a new end-to-end story render were not exercised in this UI iteration. Previous recording-backend verification remains separate from this native-window check.

Built artifacts and IBR screenshots are under `artifacts/studio/`; the system-installed application and LaunchAgents are unchanged.
