# Storyline Workbench packaging options

Keep Storyline Workbench in the Spectra repository and make it a separately installable package and plugin when the writing workflow is ready. Spectra should use the same implementation. A separate repository is unnecessary at this stage.

The workbench now edits ordered beats and authored text, with video, text and essay outputs. Its server currently needs Node HTTP/filesystem APIs, Zod and one template. It starts without the capture daemon, native helper, model connection or video renderer. Spectra's full package also contains capture and production features, so there is a useful distribution boundary even when source ownership stays together.

| Option | Advantages | Costs | Fit |
|---|---|---|---|
| One Spectra package | One install, version and documentation set; simplest maintenance | People looking for an essay/story editor also receive a capture-oriented package and naming | Good while the writing UI is still changing quickly |
| Separate package/plugin in the same repository | Focused install and discovery; one editor implementation; shared tests and contract; Spectra can depend on the editor package | Requires package exports, release coordination and a lean entry point | Recommended next packaging step |
| Separate repository | Independent maintainers, roadmap, releases and identity | More coordination across the schema, template, fixes and native Spectra integration; greater risk of copying the UI and letting the two versions drift | Useful after ownership or release cadence actually diverges |

## Proposed boundary

A lean package would own the versioned narrative schema, beat editing, authored prose, browser recovery, conflict-aware file saves and Markdown/plain-text exports. Spectra would own app capture, evidence/media integration, executable video stories, composition and publishing integrations. The authoring schema and an executable video `story.json` remain distinct.

The standalone CLI and plugin could use a medium-neutral name such as **Storyline Workbench**. That is a naming proposal, not a published package. Spectra's existing `spectra storyline` command should keep working and call the shared package. Do not maintain two copied templates.

## Before separating distribution

Finish the text/essay editing and save flows, test a lean package from an unrelated directory, and verify that it imports no native capture startup path. Pin a versioned schema and preserve old narrative files. Package the template with the server and provide one small export/API for Spectra to consume. Independent publishing should follow the repository's release process; no new repository or package has been published by this change.
