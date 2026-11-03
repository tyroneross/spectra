# Native connections, capture and typography assessment

Recommendation: retain one campaign/media pipeline with two capture entry paths. Manual capture should work without a script. Agent capture should hand a reviewed request to an external action owner; do not embed a second app driver in the recording UI.

## Source-backed connections

RossLabs Architect scanned revision 7bcc07b with LSP off into /tmp/spectra-provider-architecture-1101/graph.json (525 files). A bounded connections query traced StudioDraftModel. This is static evidence, not proof of provider traffic. The scan reported unresolved calls and parse gaps; manual tracing covered the changed path.

| Path | Existing connection | Decision |
|---|---|---|
| Composer → DraftModel → DraftProcess → Codex | Installed CLI, restricted arguments/env, ChatGPT file-auth status, typed JSON | Auto-refresh on entry/return; browser Connect only after a click |
| Composer → Claude/Cursor | No direct provider connector or approved credential path | Copy request, open provider app, paste response; never label installation as verified sign-in |
| Studio recorder → SpectraViewModel → DaemonClient → recording service | Existing start/stop, microphone/app audio, returned saved path | Preserve manual controls; diagnostics disclosed |
| Agent capture → IBR | External host-owned action/validation tools; no native IBR dependency/executor | Copy a bounded reviewed request with target, steps, audio, project and campaign scope; no execution claim |
| Recording → campaign library → render job | Existing verified-path import, project-scoped media, asynchronous render status | Keep one owner for media; disclose render tools |

IBR's native-session CLI supports start/read/action with JSON validator results. It can drive a running native app; Spectra owns recording. Avoid simultaneous IBR and Spectra navigation calls. A copy action cannot establish that a capture ran. End-to-end recording with IBR actions still requires a user-approved target/flow and runtime permissions; this iteration validates the native UI and request contract only.

## Comparison of established approaches

| Product | Documented approach | Applied to Spectra |
|---|---|---|
| Screen Studio | Explicit start/finish and global recording shortcut | Keep a clear Start/Stop action and existing shortcut |
| CleanShot X | Microphone and computer audio recorded with the screen | Keep separate visible audio opt-ins |
| Loom | Pick screen/window/area and microphone before recording | Keep target and voice options before Start; do not bury them in advanced settings |

Sources checked November 1, 2026:
- https://screen.studio/guide/starting-finishing-the-recording
- https://cleanshot.com/screen-recording
- https://www.atlassian.com/software/loom/resources/guides/steps-to-get-started-in-loom
- https://cursor.com/docs/cli/reference/authentication
- https://code.claude.com/docs/en/legal-and-compliance

These comparisons are a feature/workflow assessment, not a measured usability study or claim of feature parity.

## Typography and progressive disclosure

Studio content now uses 14pt text and 13pt supporting copy, replacing 10–11pt captions in its reading surfaces. The compact menu-bar utility keeps its existing scale. Native window titles retain semantic title styles. This is a native-point scale, not CSS pixels; fixed text sizes do not claim Dynamic Type support.

Default brief: Product, Primary audience, Desired action. Other fields stay under More brief details. Compact navigation uses one stage picker. Campaign details, provider details, response JSON, planning tools, recording diagnostics, capture notes and render tools are disclosed. Active recording controls and errors remain visible; disclosures never reset drafts. Every brief field, stage and media/render feature remains reachable.

## Credential boundary

No direct Claude/Cursor credential checks, login, migration, token reads or Keychain calls were run. Cursor's installed distribution contains a default credential-store path and a Keychain probe; forcing a file backend would replace secure storage and is not an approved workaround. Claude's native subscription sign-in remains in the user's own session. Enabling automatic Claude/Cursor CLI connections requires a separately approved credential path. Opening an installed app is a user-triggered normal application launch, not credential automation.

## Runtime checks and IBR limitations

The compact native preview showed automatic Signed in · ChatGPT without a manual check. Cursor Copy request produced a typed request; agent Copy capture request preserved the real target, audio choices and project/campaign scope. The 680×640 light preview exposed Stop while Agent capture remained selected, using a DEBUG-only active-session fixture with all capture actions disabled. No live microphone capture was started.

IBR's scrollToVisible returned success without moving this SwiftUI scroll view. A PageDown validator also reported an AX change while the relevant bounds remained unchanged. These results do not prove navigation. Codex Computer Use's exposed Scroll Down action moved the scrollbar from 0 to 1; IBR then read Render tools at y=665 inside the 475pt scroll region (previously y=857 offscreen). Scroll Up restored the recording controls. An external-action envelope was recorded by IBR. For reliable scripts, validate target bounds or pixels after each action and use one host-owned fallback when IBR lacks the required native action. Do not rely on element-count changes alone.


## November 2 connection update

The owner superseded the earlier blanket Keychain restriction: normal configured provider helpers may incidentally use existing credentials. Direct credential inspection, extraction, migration, unlock, reset and repeated failed authentication remain prohibited. Claude now uses the documented Rally managed interactive session with normal CLI authentication and private typed result validation. The first live session reached workspace trust and stopped cleanly; completed live generation still needs owner approval in Claude. Cursor remains a user-session handoff. Earlier November 1 credential conclusions above describe that snapshot, not the current Claude implementation. See campaign-studio.md for current lifecycle and recovery contracts.
