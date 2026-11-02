# Native Campaign Studio

Spectra now opens a SwiftUI Campaign Studio window, with quick recording still available in the menu bar. The native window follows the existing Aurora Glass direction and uses the shared `.spectra/campaigns/<campaign-id>` files.

Choose a project folder, then create or select a campaign. The app remembers the last chosen project. Strategy edits the eight creative-brief fields. Concepts, Proof and Quality edit the campaign Markdown documents. Storyboard offers ordered story beats and the original script, storyboard and production-plan documents. Save uses Command-S; recording uses Command-Shift-R.

Story beats save to `narrative.json` and regenerate `narrative.md`, using the same revision checks and lock as the browser Storyline Workbench. Unknown metadata survives edits. Concurrent saves reject overwrite and retain the native draft. Unsaved edits are protected on campaign/project switches, window close and app quit. Closing a window while recording does not stop the shared recorder; stop it from the menu bar.

Produce records a running Mac app, URL or PID through Spectra's existing service. Microphone and app audio are separate opt-ins. Voice capture requires macOS 15. Permission is requested only when starting a recording with Microphone enabled. Optional capture instructions precede media production and can be skipped. A recording started and stopped from Studio is added to that campaign's library after a verified saved path is returned. Recordings controlled entirely from the menu bar remain in their chosen project and can be imported explicitly.

Media import and screenshots use the existing library API. Campaign media keeps its canonical feature ID plus a project-path hash tag so equal campaign slugs in different projects stay separate. Library previews use actual returned files or verified cache copies. Project and campaign switching pauses while a recording, media operation or render is active.

Rendering takes an existing executable `story.json`; narrative beats remain the editorial plan. The native app submits the existing asynchronous compose operation, polls scene progress, and opens the verified output movie. Check Render Status recovers visibility after a transport failure. Each render gets a fresh output directory inside the campaign; symlinked render directories are rejected. Completion means the media needs human review, with approval and privacy checks still recorded in campaign artifacts.

Draft with AI generates briefs, concepts, scripts and story beats through the installed Codex CLI using ChatGPT sign-in. The composer shows readable draft content before Apply to Editor. Apply changes only the working draft; Save writes canonical campaign files. Existing unsaved editor text is included in the request. Evidence collection and campaign approval remain with the host-agent workflow.

Codex generation runs in a private temporary directory with ignored user configuration/rules, no daemon, a read-only sandbox, and shell, hooks, plugins, apps, image and multi-agent features disabled. Authentication is restricted to ChatGPT and the file credential store; provider API keys and agent/runtime injection variables are excluded from the child environment. The app does not extract credentials, use Keychain, or fall back to API billing. Existing default-home CLI ChatGPT sign-in is required. Check Sign-in reports availability; plan limits and network failures retain the current draft. Cancel stops the owned process. Requests are limited to 48 KiB and draft responses to 128 KiB. Only brief/document text and direction are included; captures are not attached.

Claude Code uses an explicit copy-request/paste-response handoff to the user's own session. Spectra does not route Claude subscription credentials, invoke Claude authentication, or automate its Keychain. This follows [Anthropic's current credential policy](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use). Codex behavior follows the installed CLI help and [OpenAI's non-interactive documentation](https://developers.openai.com/codex/noninteractive) and [configuration reference](https://developers.openai.com/codex/config-reference). These provider rules were checked November 1, 2026.

Response JSON is available under an expandable control for import or correction. Validation requires the selected draft type, complete brief fields or nonempty document/beat content. Invalid responses never apply. Closing the composer retains its draft for reopening; project switches, window close and quit protect unapplied drafts. No generated proposal advances a campaign workflow state or establishes factual approval.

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

## Draft iteration verification — November 1, 2026

- 36 deterministic checks passed across the draft, campaign workspace, media adapter and daemon client suites. The opt-in live Codex test also passed using ChatGPT sign-in; a separate native composer generated a brief successfully.
- IBR inspected the composer in a 680-point-wide native preview. It verified provider switching, Claude request copy, response paste, readable preview and Apply. Imported test content was a real Codex-generated example, not a claim that Claude generated it.
- Apply left concepts.md absent and manifest state DEFINE. Explicit Save then wrote exactly the reviewed Markdown and retained DEFINE. An unchanged generated brief correctly kept Save disabled.
- Claude subscription execution is intentionally outside Spectra; its handoff was exercised without invoking Claude credentials. Tests and draft evidence are under artifacts/ai-drafts/.

## Connections and simpler capture (November 1 update)

The composer verifies Codex sign-in automatically on entry and when returning to the app. It displays Signed in · ChatGPT, Not connected with Connect Codex, or an unavailable state with retry. Connect runs official browser sign-in with the existing file credential store after the user clicks; it never initiates sign-in on opening the sheet. A new login was not needed during validation.

Claude and Cursor have Copy request, Open app and Paste response controls. These are user-session handoffs, not verified native connections. No Claude/Cursor credential or Keychain probes run. Automatic CLI connections need an approved provider integration and credential path; Keychain permission alone does not establish provider-policy eligibility.

Studio text uses 14pt content and 13pt supporting copy. The brief initially shows product, audience and desired action; other fields, campaign details, provider details, JSON, diagnostics and rendering remain reachable through disclosures. Compact windows use a stage picker. Active shared recording always exposes Stop, including when agent capture was selected.

Produce offers Record manually and Capture with an agent. The agent option copies a bounded request with target, optional steps, audio choices and project/campaign scope. The request assigns IBR interaction/verification and Spectra recording/media ownership, requires review before actions and verified output before success, and provides manual fallback. This is a host-agent handoff; the native app does not embed or execute IBR scripts. The manual recorder and existing library/render pipeline remain intact.

Architecture and product comparison: [connection and capture assessment](connection-capture-assessment.md). Evidence and local builds are under artifacts/connections-ui; the system installation is unchanged.
