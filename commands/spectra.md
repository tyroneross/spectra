---
name: spectra
description: Route a Spectra request to capture, connection, library, marketing, storyline editing, recording, sessions, or walkthrough workflows
argument-hint: "[what you want to do]"
---

# /spectra — router

Route the raw request to the most specific existing subcommand or Spectra skill.

**Raw user input:** `$ARGUMENTS`

## Routes

| Intent | Route |
|---|---|
| screenshot, capture current state, short video of active session | `/spectra:capture` |
| connect/open a URL, app, or simulator target | `/spectra:connect` |
| find, tag, preserve, export, or migrate captures | `/spectra:library` |
| show, draft, edit, or reorder a storyline or narrative beat list | Load `spectra:story-builder`; use its default Storyline Workbench workflow |
| plan, produce, improve, or audit marketing content/video | `/spectra:marketing` |
| record two macOS windows as a composite | `/spectra:record` |
| list, inspect, or close sessions | `/spectra:sessions` |
| navigate and capture a UI flow | `/spectra:walk` |

If the request names a more specific Spectra skill, load it. If a workflow spans routes, use the smallest ordered sequence that completes it; do not invent a subcommand.

When `$ARGUMENTS` is empty, list the eight routes with one-line descriptions. If no route fits, state what is unsupported and show the list.

A request to show or edit a storyline opens the editor and stops there. Do not start capture or composition unless the user requests production.

Prefer direct execution when the target and intent are clear. Ask only for missing information that prevents safe routing or changes the requested outcome.
