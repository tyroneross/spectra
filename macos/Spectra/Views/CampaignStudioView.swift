import SwiftUI
import AppKit
import UniformTypeIdentifiers
import CryptoKit

/// Native editor over the shared campaign contract. Planning remains an explicit
/// host-agent handoff; editing a document never advances the campaign state.
@MainActor struct CampaignStudioView: View {
    @Bindable var recorder: SpectraViewModel
    @Environment(\.colorScheme) private var colorScheme
    @State private var workspace: CampaignWorkspace
    @State private var production = StudioProductionModel()
    @State private var ai = StudioDraftModel()
    @State private var showAI = false
    @State private var stage: StudioStage = .strategy
    @State private var artifact = ""
    @State private var drafts: [String: String] = [:]
    @State private var savedDrafts: [String: String] = [:]
    @State private var narrative = StudioNarrative()
    @State private var savedNarrative = StudioNarrative()
    @State private var savedBrief = StudioBrief()
    @State private var error: String?
    @State private var notice: String?
    @State private var showNew = false
    @State private var newTitle = ""
    @State private var showContext = false
    @State private var showMoreBrief = false
    @State private var showRender = false
    @State private var scriptedCapture = false
    @State private var showPlanningTools = false
    @State private var showInstructions = false
    @State private var storyboardDocuments = false
    @AppStorage("studio.projectPath") private var lastProjectPath = ""
    @State private var showDiscard = false
    @State private var pendingAction: (() -> Void)?
    @State private var selectionLoaded = false
    @State private var pendingImportPath: String?
    @State private var studioSession: String?
    private let preview: Bool

    init(recorder: SpectraViewModel, workspace: CampaignWorkspace? = nil, preview: Bool = false, previewAgentCapture: Bool = false) {
        self.recorder = recorder
        _workspace = State(initialValue: workspace ?? CampaignWorkspace())
        self.preview = preview
        _scriptedCapture = State(initialValue: preview && previewAgentCapture)
    }
    private var dirty: Bool { workspace.brief != savedBrief || narrative != savedNarrative || drafts != savedDrafts }
    private var busy: Bool { recorder.activeSessionId != nil || recorder.recordingTransition || production.isBusy || production.renderInProgress || pendingImportPath != nil || ai.isRunning || ai.hasClaudeActivity }
    private var feature: String { workspace.selected?.id ?? "" }
    private var accent: Color { SpectraAccent.primary(for: colorScheme) }

    var body: some View {
        GeometryReader { geometry in
            let compact = geometry.size.width < 820
            VStack(spacing: 0) {
                campaignBar
                Divider()
                if compact {
                    Picker("Stage", selection: $stage) {
                        ForEach(StudioStage.allCases) { Text($0.title).tag($0) }
                    }.padding(.horizontal, 22).padding(.vertical, 12)
                    Divider()
                }
                HStack(spacing: 0) {
                    if !compact { sidebar.frame(width: 198); Divider() }
                    if workspace.selected == nil { emptyState.frame(maxWidth: .infinity, maxHeight: .infinity) }
                    else {
                        ScrollView {
                            VStack(alignment: .leading, spacing: 24) {
                                stageHeader
                                if let error { feedback(error, symbol: "exclamationmark.triangle", color: .orange) }
                                if let notice { feedback(notice, symbol: "checkmark.circle", color: .secondary) }
                                if selectionLoaded { stageContent }
                                if showContext && geometry.size.width < 1100 { contextContent }
                            }.padding(28).frame(maxWidth: 860, alignment: .leading).frame(maxWidth: .infinity)
                        }
                        if showContext && geometry.size.width >= 1100 {
                            Divider()
                            ScrollView { contextContent.padding(22) }.frame(width: 270).background(.regularMaterial)
                        }
                    }
                }
            }
            .background(Color(nsColor: .windowBackgroundColor))
        }
        .frame(minWidth: 680, minHeight: 540)
        .font(StudioText.body)
        .tint(accent)
        .toolbar {
            ToolbarItemGroup(placement: .primaryAction) {
                Button { guarded { chooseProject() } } label: { Label("Open project", systemImage: "folder") }
                    .keyboardShortcut("o").disabled(busy)
                Button { guarded { newTitle = ""; showNew = true } } label: { Label("New campaign", systemImage: "plus") }
                    .keyboardShortcut("n").disabled(workspace.projectURL == nil || busy)
                Button { openDraftComposer() } label: { Label("Draft with AI", systemImage: "sparkles") }
                    .disabled(workspace.selected == nil || !selectionLoaded || ai.isRunning)
                Button { save() } label: { Label("Save", systemImage: "square.and.arrow.down") }
                    .keyboardShortcut("s").disabled(!dirty || workspace.selected == nil)
                Button { showContext.toggle() } label: { Label("Campaign details", systemImage: "sidebar.right") }
                    .help("Show campaign details")
            }
        }
        .background(StudioWindowGuard(dirty: dirty || !ai.response.isEmpty || ai.isRunning, blocked: ai.hasClaudeActivity))
        .navigationTitle("Spectra Campaign Studio")
        .sheet(isPresented: $showAI) {
            StudioDraftComposer(model: ai, brief: workspace.brief, document: draftDocument, apply: applyDraft)
        }
        .sheet(isPresented: $showNew) { newCampaignSheet }
        .confirmationDialog("Discard unsaved campaign edits?", isPresented: $showDiscard) {
            Button("Discard edits", role: .destructive) { let action = pendingAction; pendingAction = nil; ai.clear(); action?() }
            Button("Keep editing", role: .cancel) { pendingAction = nil }
        } message: { Text("Save your changes before switching projects or campaigns to keep them.") }
        .onAppear { loadSelection(); if preview && scriptedCapture { stage = .produce } }
        .onDisappear { ai.cancel() }
        .onChange(of: stage) { _, value in artifact = value.artifactNames.first ?? "" }
        .onChange(of: production.renderInProgress) { _, value in if value { showRender = true } }
        .onChange(of: dirty) { _, value in if value { notice = nil } }
        .task {
            guard !preview else { return }
            #if DEBUG
            // The hidden normal scene must not restore owner files while the
            // isolated preview/test window is being created.
            let environment = ProcessInfo.processInfo.environment
            if environment["SPECTRA_STUDIO_PREVIEW"] == "1" || environment["XCTestConfigurationFilePath"] != nil
                || environment["SPECTRA_SCREENSHOT"] != nil || NSClassFromString("XCTestCase") != nil { return }
            #endif
            if workspace.projectURL == nil && !lastProjectPath.isEmpty {
                perform { try workspace.openProject(URL(fileURLWithPath: lastProjectPath)); loadSelection() }
            }
            await recorder.checkDaemon()
        }
        .task(id: workspace.selected?.directory.path) {
            guard !feature.isEmpty, !preview, let project = workspace.projectURL else { return }
            production.projectScope = SHA256.hash(data: Data(project.path.utf8)).map { String(format: "%02x", $0) }.joined()
            await production.loadLibrary(feature: feature)
        }
        .task(id: production.renderInProgress) {
            while production.renderInProgress && !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1))
                guard !Task.isCancelled else { return }
                await production.refreshRenderStatus()
            }
        }
        .task(id: pendingImportPath) {
            guard let path = pendingImportPath else { return }
            while production.isBusy && !Task.isCancelled { try? await Task.sleep(for: .milliseconds(200)) }
            guard !Task.isCancelled else { return }
            await production.importMedia(URL(fileURLWithPath: path), feature: feature)
            pendingImportPath = nil
        }

    }

    private var campaignBar: some View {
        HStack(spacing: 12) {
            SpectraBrandMark(size: 32)
            VStack(alignment: .leading, spacing: 3) {
                Text(workspace.selected?.title ?? "Campaign Studio").font(.headline).lineLimit(1)
                Text(preview ? "Example project · local preview" : workspace.projectURL?.lastPathComponent ?? "Choose a project to begin").font(StudioText.support).foregroundStyle(.secondary).lineLimit(1)
            }
            Spacer(minLength: 12)
            if dirty { Label("Unsaved", systemImage: "circle.fill").font(StudioText.support).foregroundStyle(.secondary) }
            if !workspace.campaigns.isEmpty {
                Menu {
                    ForEach(workspace.campaigns) { campaign in
                        Button(campaign.title) { guarded { perform { try workspace.select(campaign); loadSelection() } } }
                    }
                } label: { Label("Campaigns", systemImage: "square.stack") }.disabled(busy)
            }
        }.padding(.horizontal, 22).padding(.vertical, 14)
    }
    private var sidebar: some View {
        VStack(alignment: .leading, spacing: 24) {
            Text("WORKSPACE").font(StudioText.support.weight(.semibold)).tracking(1.5).foregroundStyle(.secondary)
            stages(compact: false)
            Spacer()
            Button { revealCampaign() } label: { Label("Campaign files", systemImage: "folder") }.buttonStyle(.plain).disabled(workspace.selected == nil)
            Text("Shared with Spectra’s planning workflow").font(StudioText.support).foregroundStyle(.secondary)
        }.padding(20).background(.regularMaterial)
    }
    private func stages(compact: Bool) -> some View {
        let columns = compact ? [GridItem(.flexible()), GridItem(.flexible()), GridItem(.flexible())] : [GridItem(.flexible())]
        return LazyVGrid(columns: columns, alignment: .leading, spacing: compact ? 8 : 12) {
            ForEach(Array(StudioStage.allCases.enumerated()), id: \.element.id) { index, item in
                Button { stage = item; artifact = item.artifactNames.first ?? "" } label: {
                    HStack(spacing: 9) {
                        Text("\(index + 1)").font(StudioText.support.monospacedDigit()).frame(width: 22, height: 22)
                            .background(stage == item ? accent.opacity(0.18) : Color.secondary.opacity(0.08), in: Circle())
                        Text(item.title).font(StudioText.body.weight(stage == item ? .semibold : .regular))
                        Spacer(minLength: 0)
                    }.padding(8).background(stage == item ? accent.opacity(0.12) : .clear, in: RoundedRectangle(cornerRadius: 8))
                        .contentShape(Rectangle())
                }.buttonStyle(.plain).accessibilityAddTraits(stage == item ? .isSelected : [])
            }
        }
    }
    private var stageHeader: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("\(stage.title.uppercased()) · \((StudioStage.allCases.firstIndex(of: stage) ?? 0) + 1) OF 6")
                .font(StudioText.support.weight(.semibold)).tracking(1.5).foregroundStyle(accent)
            Text(stage == .strategy ? "Give your story a clear direction." : stage.title)
                .font(.largeTitle.weight(.semibold)).fixedSize(horizontal: false, vertical: true)
            Text(stage.subtitle).foregroundStyle(.secondary)
        }
    }
    @ViewBuilder private var stageContent: some View {
        switch stage {
        case .strategy: briefEditor
        case .storyboard:
            VStack(alignment: .leading, spacing: 18) {
                Picker("Storyboard editor", selection: $storyboardDocuments) {
                    Text("Story beats").tag(false)
                    Text("Campaign documents").tag(true)
                }.pickerStyle(.segmented)
                if storyboardDocuments { artifactEditor } else { storyboardEditor }
            }
        case .produce: produceView
        default: artifactEditor
        }
    }
    private var briefEditor: some View {
        VStack(alignment: .leading, spacing: 20) {
            briefFields(StudioBrief.fields.filter { ["Product", "Primary audience", "Desired action"].contains($0.0) })
            DisclosureGroup("More brief details", isExpanded: $showMoreBrief) {
                briefFields(StudioBrief.fields.filter { !["Product", "Primary audience", "Desired action"].contains($0.0) }).padding(.top, 14)
            }
            Divider()
            planningAction
        }
    }
    private func briefFields(_ fields: [(String, WritableKeyPath<StudioBrief, String>)]) -> some View {
        VStack(alignment: .leading, spacing: 20) {
            ForEach(fields, id: \.0) { title, keyPath in
                VStack(alignment: .leading, spacing: 7) {
                    Text(title).font(StudioText.body.weight(.semibold))
                    TextField(placeholder(keyPath), text: Binding(get: { workspace.brief[keyPath: keyPath] }, set: { workspace.brief[keyPath: keyPath] = $0 }), axis: .vertical)
                        .textFieldStyle(.roundedBorder).lineLimit(2...4).accessibilityLabel(title)
                }
            }
        }
    }
    private func placeholder(_ keyPath: WritableKeyPath<StudioBrief, String>) -> String {
        switch keyPath {
        case \.product: return "What product or feature are you showing?"
        case \.audience: return "Who needs this, and what are they trying to do?"
        case \.trigger: return "What makes this problem urgent?"
        case \.alternative: return "How do they solve it today?"
        case \.desiredAction: return "What should the viewer do next?"
        case \.placement: return "Where will the video appear?"
        case \.viewerQuestion: return "What must the video answer?"
        default: return "How will you know the video worked?"
        }
    }
    private var editableDocuments: [String] { stage.artifactNames.filter { $0 != "narrative.md" && $0 != "creative-brief.md" } }
    private var artifactEditor: some View {
        VStack(alignment: .leading, spacing: 14) {
            if editableDocuments.count > 1 {
                Picker("Document", selection: $artifact) { ForEach(editableDocuments, id: \.self) { Text($0).tag($0) } }
            } else { Text(artifact).font(.subheadline.monospaced()).foregroundStyle(.secondary) }
            TextEditor(text: Binding(get: { drafts[artifact] ?? "" }, set: { drafts[artifact] = $0 }))
                .font(StudioText.body.monospaced()).frame(minHeight: 320).padding(8)
                .background(Color(nsColor: .textBackgroundColor), in: RoundedRectangle(cornerRadius: 8))
                .overlay(RoundedRectangle(cornerRadius: 8).stroke(.separator))
                .accessibilityLabel("\(artifact) editor")
            Text("Edit the shared campaign document. Save writes this file; campaign approval stays with the planning workflow.")
                .font(StudioText.support).foregroundStyle(.secondary)
            planningAction
        }
    }
    private var storyboardEditor: some View {
        VStack(alignment: .leading, spacing: 18) {
            TextField("Story title", text: $narrative.title).font(.title3).textFieldStyle(.roundedBorder)
            if narrative.beats.isEmpty { Text("Add beats to shape the story before recording.").foregroundStyle(.secondary) }
            ForEach($narrative.beats) { $beat in
                VStack(alignment: .leading, spacing: 12) {
                    HStack {
                        TextField("Role, e.g. Hook", text: $beat.role)
                        TextField("Time, e.g. 0–5s", text: $beat.time).frame(maxWidth: 110)
                        Button { moveBeat(beat.id, by: -1) } label: { Image(systemName: "arrow.up") }.help("Move beat earlier")
                            .disabled(narrative.beats.first?.id == beat.id)
                        Button { moveBeat(beat.id, by: 1) } label: { Image(systemName: "arrow.down") }.help("Move beat later")
                            .disabled(narrative.beats.last?.id == beat.id)
                        Button(role: .destructive) { narrative.beats.removeAll { $0.id == beat.id } } label: { Image(systemName: "trash") }.help("Remove beat")
                    }
                    labeledField("Message", text: $beat.message, prompt: "What does the viewer hear or read?")
                    labeledField("Visual", text: $beat.description, prompt: "What appears on screen?")
                    labeledField("Purpose", text: $beat.purpose, prompt: "Why does this beat belong in the story?")
                }.textFieldStyle(.roundedBorder).padding(16)
                    .background(.quaternary.opacity(0.4), in: RoundedRectangle(cornerRadius: 10))
            }
            Button { narrative.beats.append(StudioBeat()) } label: { Label("Add beat", systemImage: "plus") }.disabled(narrative.beats.count >= 50)
            Divider()
            Text("Capture instructions can be added during production. You can start recording without them.").font(StudioText.body).foregroundStyle(.secondary)
            planningAction
        }
    }
    private func labeledField(_ label: String, text: Binding<String>, prompt: String) -> some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(label).font(StudioText.support.weight(.semibold)).foregroundStyle(.secondary)
            TextField(prompt, text: text, axis: .vertical).lineLimit(2...5).accessibilityLabel(label)
        }
    }
    private func moveBeat(_ id: String, by offset: Int) {
        guard let index = narrative.beats.firstIndex(where: { $0.id == id }), narrative.beats.indices.contains(index + offset) else { return }
        narrative.beats.swapAt(index, index + offset)
    }
    private var produceView: some View {
        VStack(alignment: .leading, spacing: 22) {
            Picker("Capture mode", selection: $scriptedCapture) {
                Text("Record manually").tag(false)
                Text("Capture with an agent").tag(true)
            }.pickerStyle(.segmented).disabled(recorder.activeSessionId != nil)
            if scriptedCapture && recorder.activeSessionId == nil {
                VStack(alignment: .leading, spacing: 14) {
                    Text("Describe the steps; your agent drives the app.").font(.headline)
                    Text("IBR drives and verifies the steps. Spectra records the video.").foregroundStyle(.secondary)
                    TextField("App name, URL, or pid:1234", text: $recorder.recordingTarget).textFieldStyle(.roundedBorder).accessibilityLabel("Agent capture target")
                    Toggle("Microphone · include my voice", isOn: $recorder.captureMicrophone).disabled(!recorder.microphoneSupported)
                    Toggle("App audio", isOn: $recorder.captureAudio)
                    DisclosureGroup("Capture steps (optional)", isExpanded: $showInstructions) {
                        TextEditor(text: Binding(get: { drafts["production-plan.md"] ?? "" }, set: { drafts["production-plan.md"] = $0 }))
                            .font(StudioText.body).frame(minHeight: 160).padding(.top, 10).accessibilityLabel("Capture instructions")
                    }
                    Button("Copy agent capture request") {
                        do {
                            let request = try StudioCaptureRequest.make(target: recorder.recordingTarget, instructions: drafts["production-plan.md"] ?? "", project: workspace.projectURL?.path ?? "", campaign: workspace.selected?.directory.path ?? "", microphone: recorder.captureMicrophone, appAudio: recorder.captureAudio)
                            NSPasteboard.general.clearContents(); NSPasteboard.general.setString(request, forType: .string)
                            notice = "Capture request copied. Paste it into your agent session to review and run."
                        } catch { self.error = error.localizedDescription }
                    }.buttonStyle(.borderedProminent).disabled(recorder.recordingTarget.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    Text("Copies a request for you to review and run in your agent.").font(StudioText.support).foregroundStyle(.secondary)
                }
            } else {
                StudioRecorderView(recorder: recorder, studioSession: $studioSession, preview: preview, prepareRecording: {
                    if let project = workspace.projectURL { recorder.pickRepo(path: project.path) }
                }, recordingSaved: { url in pendingImportPath = url.path })
                DisclosureGroup("Capture notes (optional)", isExpanded: $showInstructions) {
                    TextEditor(text: Binding(get: { drafts["production-plan.md"] ?? "" }, set: { drafts["production-plan.md"] = $0 }))
                        .font(StudioText.body).frame(minHeight: 160).padding(.top, 10).accessibilityLabel("Capture instructions")
                }
            }
            Divider()
            HStack {
                Text("Campaign media").font(.headline)
                Spacer()
                if let session = recorder.activeSessionId {
                    Button("Screenshot") { Task { await production.captureScreenshot(sessionID: session, feature: feature) } }
                        .disabled(production.isBusy || recorder.recordingTransition || preview)
                }
                Button("Import…") { importMedia() }.disabled(production.isBusy || preview)
                Button { Task { await production.loadLibrary(feature: feature) } } label: { Image(systemName: "arrow.clockwise") }.help("Refresh campaign media").disabled(production.isBusy || preview)
            }
            if production.captures.isEmpty { Text("Record a take or import existing media for this campaign.").foregroundStyle(.secondary) }
            ForEach(production.captures) { capture in
                HStack {
                    Image(systemName: capture.type == "video" ? "film" : "photo").foregroundStyle(accent)
                    Text(capture.title).lineLimit(1)
                    Spacer()
                    Button("Preview") { NSWorkspace.shared.open(capture.url) }
                    Button { NSWorkspace.shared.activateFileViewerSelecting([capture.url]) } label: { Image(systemName: "folder") }.help("Reveal capture")
                }
            }
            if let message = production.errorMessage { feedback(message, symbol: "exclamationmark.triangle", color: .orange) }
            if let message = production.statusMessage { Text(message).font(StudioText.support).foregroundStyle(.secondary) }
            Divider()
            DisclosureGroup("Render tools", isExpanded: $showRender) {
                VStack(alignment: .leading, spacing: 14) {
                    Text("Render a story").font(.headline)
                    Text("Choose a Spectra story.json with scene sources and timing. Story beats above remain your editorial plan.").font(StudioText.body).foregroundStyle(.secondary)
                    Button("Choose story plan and render…") { chooseRender() }.disabled(production.isBusy || production.renderInProgress || recorder.activeSessionId != nil || preview)
                    if production.renderState != "idle",
                       let active = workspace.selected?.directory.resolvingSymlinksInPath().standardizedFileURL,
                       production.renderOutputDirectory?.deletingLastPathComponent().deletingLastPathComponent().standardizedFileURL.path == active.path {
                        Text("Render: \(production.renderState.capitalized)").font(StudioText.body.weight(.medium))
                        if production.renderInProgress {
                            ProgressView(value: Double(production.renderCompletedScenes), total: Double(max(1, production.renderTotalScenes)))
                            Text("\(production.renderCompletedScenes) of \(production.renderTotalScenes) scenes").font(StudioText.support).foregroundStyle(.secondary)
                        }
                        Button("Check render status") { Task { await production.refreshRenderStatus() } }.disabled(production.isBusy)
                        if let url = production.renderVideoURL { Button("Preview rendered video") { NSWorkspace.shared.open(url) }; Text("Ready for human review").foregroundStyle(.secondary) }
                        if let url = production.renderOutputDirectory {
                            Button("Show render files") { NSWorkspace.shared.open(url) }
                            if production.renderVideoURL != nil { StudioReviewPanel(directory: url).id(url) }
                        }
                    }
                }.padding(.top, 12)
            }

        }
    }
    private var contextContent: some View {
        VStack(alignment: .leading, spacing: 20) {
            Text("Campaign details").font(.headline)
            VStack(alignment: .leading, spacing: 8) {
                Text("Workflow state").font(StudioText.support).foregroundStyle(.secondary)
                Text(workspace.selected?.state.replacingOccurrences(of: "_", with: " ") ?? "DEFINE").font(StudioText.body.weight(.semibold))
                Text("Viewing a stage does not mark it complete.").font(StudioText.support).foregroundStyle(.secondary)
            }
            Divider()
            VStack(alignment: .leading, spacing: 8) {
                Text("Brief coverage").font(StudioText.body.weight(.semibold))
                Text("\(8 - workspace.brief.missingFields.count) of 8 fields filled").foregroundStyle(.secondary)
                ProgressView(value: Double(8 - workspace.brief.missingFields.count), total: 8).accessibilityLabel("Brief fields filled")
                ForEach(workspace.brief.missingFields, id: \.self) { Text("○ \($0)").font(StudioText.support).foregroundStyle(.secondary) }
            }
            Divider()
            Text("Review").font(StudioText.body.weight(.semibold))
            if let score = workspace.selected?.score { Text("Recorded audit score: \(score, specifier: "%.0f")") }
            if let blockers = workspace.selected?.blockers, !blockers.isEmpty {
                ForEach(blockers, id: \.self) { Text($0).font(StudioText.body).foregroundStyle(.orange) }
            } else { Text("No blockers recorded. Run the campaign review before release.").font(StudioText.body).foregroundStyle(.secondary) }
            Button("Refresh files") { guarded { perform { try workspace.refresh(); if let selected = workspace.selected { try workspace.select(selected) }; loadSelection() } } }.disabled(busy)
            Button("Show campaign folder") { revealCampaign() }
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
    private var planningAction: some View {
        VStack(alignment: .leading, spacing: 9) {
            Button { openDraftComposer() } label: { Label("Draft with AI…", systemImage: "sparkles") }.buttonStyle(.borderedProminent).disabled(ai.isRunning)
            DisclosureGroup("More planning tools", isExpanded: $showPlanningTools) {
                Button { NSPasteboard.general.clearContents(); NSPasteboard.general.setString(workspace.planningPrompt(stage: stage), forType: .string); notice = "Planning request copied. Paste it into your Spectra host-agent chat." } label: {
                    Label("Copy planning request", systemImage: "doc.on.doc")
                }.disabled(dirty)
                Text(dirty ? "Save your changes before copying the planning request." : "Use your host-agent chat to generate concepts, connect evidence, or run the campaign review.")
                    .font(StudioText.support).foregroundStyle(.secondary)
            }
        }
    }
    private var emptyState: some View {
        VStack(spacing: 16) {
            SpectraBrandMark(size: 72)
            Text(workspace.projectURL == nil ? "Plan and record a product story." : "Create your first campaign.").font(.title2.weight(.semibold))
            Text("Plan the story, record the product, and review the result in one workspace.").foregroundStyle(.secondary).multilineTextAlignment(.center).frame(maxWidth: 370)
            Button(workspace.projectURL == nil ? "Choose project folder…" : "New campaign…") { if workspace.projectURL == nil { chooseProject() } else { showNew = true } }.buttonStyle(.borderedProminent)
            if let error { Text(error).foregroundStyle(.orange).frame(maxWidth: 420) }
        }.padding(30)
    }
    private var newCampaignSheet: some View {
        VStack(alignment: .leading, spacing: 18) {
            Text("New campaign").font(.title2.weight(.semibold))
            TextField("Campaign title", text: $newTitle).textFieldStyle(.roundedBorder).onSubmit { createCampaign() }
            Text("Saved inside this project’s .spectra/campaigns folder.").font(StudioText.support).foregroundStyle(.secondary)
            if let error { Text(error).font(StudioText.support).foregroundStyle(.orange) }
            HStack { Spacer(); Button("Cancel") { showNew = false }; Button("Create") { createCampaign() }.buttonStyle(.borderedProminent).disabled(newTitle.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty) }
        }.padding(24).frame(width: 420)
    }
    private func feedback(_ text: String, symbol: String, color: Color) -> some View { Label(text, systemImage: symbol).font(StudioText.body).foregroundStyle(color).fixedSize(horizontal: false, vertical: true) }
    private func perform(_ action: () throws -> Void) { do { try action(); error = nil } catch { notice = nil; self.error = error.localizedDescription } }
    private func guarded(_ action: @escaping () -> Void) { if dirty || !ai.response.isEmpty { pendingAction = action; showDiscard = true } else { action() } }
    private func openDraftComposer() {
        ai.projectDirectory = workspace.projectURL
        #if DEBUG
        if preview, let project = ProcessInfo.processInfo.environment["SPECTRA_STUDIO_RALLY_PROJECT"] {
            ai.projectDirectory = URL(fileURLWithPath: project).standardizedFileURL
        }
        #endif
        if ai.response.isEmpty {
            switch stage {
            case .strategy: ai.kind = .brief
            case .storyboard: ai.kind = .storyboard
            case .proof, .produce, .quality: ai.kind = .script
            default: ai.kind = .concepts
            }
        }
        showAI = true
    }
    private func draftDocument(_ kind: StudioDraftKind) -> String {
        switch kind {
        case .brief: return ""
        case .concepts: return drafts["concepts.md"] ?? ""
        case .script: return drafts["script.md"] ?? ""
        case .storyboard: return narrative.beats.map { "\($0.role) \($0.time): \($0.message) | \($0.description) | \($0.purpose)" }.joined(separator: "\n")
        }
    }
    private func applyDraft(_ value: StudioDraft) {
        switch value.kind {
        case .brief:
            for (index, field) in StudioBrief.fields.enumerated() { workspace.brief[keyPath: field.1] = value.fields[StudioDraft.briefKeys[index]] ?? "" }
            stage = .strategy
        case .concepts: drafts["concepts.md"] = value.markdown; stage = .concepts; artifact = "concepts.md"
        case .script: drafts["script.md"] = value.markdown; stage = .storyboard; storyboardDocuments = true; artifact = "script.md"
        case .storyboard:
            narrative.title = value.title
            narrative.beats = value.beats.map { StudioBeat(role: $0.role, time: $0.time, message: $0.message, description: $0.description, purpose: $0.purpose) }
            stage = .storyboard; storyboardDocuments = false
        }
        error = nil; notice = "AI draft applied to the editor. Review it, then Save to keep the changes."
    }
    private func chooseProject() {
        let panel = NSOpenPanel(); panel.canChooseDirectories = true; panel.canChooseFiles = false; panel.prompt = "Open project"
        if panel.runModal() == .OK, let url = panel.url { perform { try workspace.openProject(url); lastProjectPath = url.path; recorder.pickRepo(path: url.path); loadSelection() } }
    }
    private func createCampaign() { perform { try workspace.createCampaign(title: newTitle); loadSelection(); showNew = false } }
    private func loadSelection() {
        selectionLoaded = false
        drafts = [:]; savedDrafts = [:]; narrative = StudioNarrative(); savedNarrative = narrative; savedBrief = workspace.brief
        guard workspace.selected != nil else { drafts = [:]; savedDrafts = [:]; savedBrief = workspace.brief; return }
        perform {
            var loaded: [String: String] = [:]
            for name in Set(StudioStage.allCases.flatMap(\.artifactNames)).subtracting(["creative-brief.md", "narrative.md"]) { loaded[name] = try workspace.loadArtifact(name: name) }
            narrative = try workspace.loadNarrative(); savedNarrative = narrative
            drafts = loaded; savedDrafts = loaded; savedBrief = workspace.brief
            stage = workspace.selected?.stage ?? .strategy; artifact = stage.artifactNames.first ?? ""
            notice = nil
            selectionLoaded = true
            if let project = workspace.projectURL, !preview { recorder.pickRepo(path: project.path) }
        }
    }
    private func save() {
        perform {
            if workspace.brief != savedBrief { try workspace.saveBrief(); savedBrief = workspace.brief }
            if narrative != savedNarrative { try workspace.saveNarrative(narrative); savedNarrative = narrative }
            for name in drafts.keys.sorted() where drafts[name] != savedDrafts[name] {
                try workspace.saveArtifact(name: name, text: drafts[name] ?? ""); savedDrafts[name] = drafts[name]
            }
            notice = workspace.saveWarning ?? "Campaign saved."
        }
    }
    private func revealCampaign() { if let url = workspace.selected?.directory { NSWorkspace.shared.open(url) } }
    private func importMedia() {
        let panel = NSOpenPanel(); panel.allowedContentTypes = [.movie, .image]; panel.allowsMultipleSelection = false
        if panel.runModal() == .OK, let url = panel.url { Task { await production.importMedia(url, feature: feature) } }
    }
    private func chooseRender() {
        let panel = NSOpenPanel(); panel.allowedContentTypes = [.json]; panel.message = "Choose a Spectra story.json to render."
        if panel.runModal() == .OK, let url = panel.url, let directory = workspace.selected?.directory { Task { await production.renderStory(url, campaignDirectory: directory) } }
    }
}

private struct StudioRecorderView: View {
    @Bindable var recorder: SpectraViewModel
    @Binding var studioSession: String?
    let preview: Bool
    let prepareRecording: () -> Void
    let recordingSaved: (URL) -> Void
    @State private var showDiagnostics = false
    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack { Text("Record the product").font(.headline); Spacer(); Label(recorder.headerStatus, systemImage: recorder.isRecording ? "record.circle.fill" : "circle").font(StudioText.support).foregroundStyle(recorder.isRecording ? .red : .secondary) }
            TextField("App name, URL, or pid:1234", text: $recorder.recordingTarget).textFieldStyle(.roundedBorder).disabled(recorder.activeSessionId != nil).accessibilityLabel("Recording target")
            Toggle("Microphone · record your voice", isOn: $recorder.captureMicrophone).disabled(!recorder.microphoneSupported || recorder.activeSessionId != nil)
            if !recorder.microphoneSupported { Text("Microphone capture requires macOS 15 or later.").font(StudioText.support).foregroundStyle(.secondary) }
            Toggle("App audio · include sound from the app", isOn: $recorder.captureAudio).disabled(recorder.activeSessionId != nil)
            HStack {
                Button {
                    Task {
                        if recorder.activeSessionId == nil {
                            prepareRecording()
                            await recorder.checkDaemon(); await recorder.startSession()
                            if recorder.isRecording { studioSession = recorder.activeSessionId }
                        } else {
                            let ownTake = studioSession != nil && studioSession == recorder.activeSessionId
                            let oldPath = recorder.lastSavedRecordingPath
                            await recorder.stopSession()
                            if ownTake, let path = recorder.lastSavedRecordingPath, path != oldPath { recordingSaved(URL(fileURLWithPath: path)) }
                            if !recorder.isRecording { studioSession = nil }
                        }
                    }
                } label: { Label(recorder.isRecording ? "Stop and save" : recorder.activeSessionId != nil ? "Close session" : "Start recording", systemImage: recorder.activeSessionId == nil ? "record.circle" : "stop.fill") }
                .buttonStyle(.borderedProminent).disabled(preview || (recorder.activeSessionId == nil ? !recorder.canStart : !recorder.canStop))
                .keyboardShortcut("r", modifiers: [.command, .shift])
                if recorder.recordingTransition { ProgressView().controlSize(.small) }
                Spacer()

            }
            if let recovery = recorder.recoveryError { Text("\(recovery.title)\n\(recovery.suggestion)").font(StudioText.body).foregroundStyle(.orange) }
            DisclosureGroup("Recording details", isExpanded: $showDiagnostics) {
                Button("Recheck recording setup") { Task { await recorder.checkDaemon(); await recorder.checkCaptureReadiness() } }
                    .disabled(recorder.recordingTransition || preview)
                Button("Open Screen Recording settings") {
                    if let url = URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture") { NSWorkspace.shared.open(url) }
                }.disabled(preview)
                Text("Microphone access is requested when you start recording with voice enabled.").font(StudioText.support).foregroundStyle(.secondary)
            }
            Text("Record your actions, then stop to save the take.").font(StudioText.support).foregroundStyle(.secondary)
        }
    }
}

struct StudioReviewPanel: View {
    let directory: URL
    @State private var review: StudioReview?

    init(directory: URL, initialReview: StudioReview? = nil) {
        self.directory = directory
        _review = State(initialValue: initialReview)
    }

    @State private var error: String?
    @State private var busy = false
    @State private var playback = false
    @State private var claims = false

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Button("Load cuts and privacy review") { Task { await load() } }
            if busy { ProgressView().controlSize(.small) }
            if let error { Text(error).foregroundStyle(.orange) }
            if let review {
                Text("Privacy scan · \(review.scan?.verdict ?? "unavailable") · \(review.scan?.frameCount ?? 0) frames checked")
                Text("Check the movie for private details the scan may have missed.").foregroundStyle(.secondary)
                ForEach(review.issues, id: \.self) { Text($0).foregroundStyle(.orange) }
                ForEach(review.scenes) { scene in
                    VStack(alignment: .leading) {
                        Text(scene.message).font(.headline)
                        if let caption = scene.caption { Text(caption) }
                        Button("Inspect frames at \(Double(scene.startMs) / 1000, specifier: "%.1f") s") {
                            NSWorkspace.shared.open(URL(fileURLWithPath: scene.strip))
                        }
                    }
                }
                ForEach(review.claims) { claim in
                    Text(claim.text).font(.headline)
                    Text(claim.evidence.joined(separator: "\n")).textSelection(.enabled)
                }
                if review.approved {
                    Label("Approved revision", systemImage: "checkmark.circle")
                } else if review.issues.isEmpty {
                    Toggle("I checked playback and privacy", isOn: $playback)
                    Toggle("I verified the claims and evidence", isOn: $claims)
                    Button("Approve this export") { Task { await load(approving: review.revision) } }
                        .disabled(!claims || !playback)
                }
            }
        }.disabled(busy).fixedSize(horizontal: false, vertical: true)
    }

    private func load(approving revision: String? = nil) async {
        guard !busy else { return }
        busy = true
        defer { busy = false }
        review = nil; error = nil; playback = false; claims = false
        do { review = try await StudioReview.load(directory: directory, approving: revision) }
        catch { self.error = error.localizedDescription }
    }
}
