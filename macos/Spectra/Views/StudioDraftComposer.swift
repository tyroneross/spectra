import SwiftUI
import AppKit

@MainActor struct StudioDraftComposer: View {
    @Bindable var model: StudioDraftModel
    let brief: StudioBrief
    let document: (StudioDraftKind) -> String
    let apply: (StudioDraft) -> Void
    @Environment(\.dismiss) private var dismiss
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.scenePhase) private var scenePhase
    @State private var showConnectionDetails = false
    @State private var feedback: String?
    @State private var showJSON = false

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                SpectraBrandMark(size: 32)
                VStack(alignment: .leading, spacing: 3) {
                    Text("Draft with AI").font(.title2.weight(.semibold))
                    Text("Generate, review, then apply to your campaign.").foregroundStyle(.secondary)
                }
                Spacer()
                Button("Close") { dismiss() }.keyboardShortcut(.cancelAction).disabled(model.isRunning)
            }.padding(22)
            Divider()
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    Picker("Provider", selection: $model.provider) {
                        ForEach(StudioAIProvider.allCases) { Text($0.title).tag($0) }
                    }.pickerStyle(.segmented).disabled(model.isRunning)
                    connectionRow
                    Picker("Draft type", selection: $model.kind) {
                        ForEach(StudioDraftKind.allCases) { Text($0.title).tag($0) }
                    }.disabled(model.isRunning)
                    VStack(alignment: .leading, spacing: 7) {
                        Text("Direction").font(.headline)
                        TextField("What should this draft say or improve?", text: $model.direction, axis: .vertical)
                            .lineLimit(3...6).textFieldStyle(.roundedBorder).accessibilityLabel("Draft direction").disabled(model.isRunning)
                    }
                    Text("The request includes your current brief and selected document text. Review facts and claims before saving.").font(StudioText.support).foregroundStyle(.secondary)
                    HStack {
                        if model.isRunning {
                            ProgressView().controlSize(.small)
                            Text(model.activity == .generating ? "Generating draft…" : model.activity == .connecting ? "Connecting…" : "Checking connection…").foregroundStyle(.secondary)
                            Button("Cancel") { model.cancel() }
                        } else {
                            Button(model.provider == .codex ? "Generate draft" : "Copy request") { request() }
                                .buttonStyle(.borderedProminent)
                                .disabled(model.provider == .codex && model.connection != .signedIn)
                            if model.provider != .codex {
                                Button("Open \(model.provider.title)") { openProvider() }
                            }
                        }
                    }
                    if let message = feedback ?? model.message { Text(message).font(StudioText.body).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true) }
                    Divider()
                    HStack {
                        Text("Draft preview").font(.headline)
                        Spacer()
                        Button("Paste response") {
                            if let text = NSPasteboard.general.string(forType: .string) {
                                if text.utf8.count <= 128 * 1024 { model.response = text; feedback = nil }
                                else { feedback = "Response exceeds 128 KiB. Shorten it before pasting." }
                            }
                        }.disabled(model.isRunning)
                    }
                    if let draft = try? StudioDraft.parse(model.response, expected: model.kind) {
                        draftPreview(draft)
                    } else {
                        Text(model.response.isEmpty ? "Your draft will appear here." : "This response needs correction. Open Response JSON below, or select the matching draft type.")
                            .foregroundStyle(.secondary).frame(maxWidth: .infinity, minHeight: 80, alignment: .leading)
                    }
                    DisclosureGroup("Response JSON", isExpanded: $showJSON) {
                        TextEditor(text: $model.response).font(StudioText.body.monospaced()).frame(minHeight: 170).padding(8)
                            .background(Color(nsColor: .textBackgroundColor), in: RoundedRectangle(cornerRadius: 8))
                            .overlay(RoundedRectangle(cornerRadius: 8).stroke(.separator))
                            .accessibilityLabel("AI draft response").disabled(model.isRunning)
                    }
                    Text("Apply replaces this draft type in the editor. Save writes the campaign files; workflow approval stays separate.")
                        .font(StudioText.support).foregroundStyle(.secondary)
                }.padding(22)
            }
            Divider()
            HStack {
                Button("Clear draft") { model.clear(); feedback = nil }.disabled(model.isRunning || model.response.isEmpty)
                Spacer()
                Button("Apply to editor") {
                    do { let draft = try StudioDraft.parse(model.response, expected: model.kind); apply(draft); model.clear(); dismiss() }
                    catch { feedback = error.localizedDescription }
                }.buttonStyle(.borderedProminent).disabled(model.isRunning || model.response.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
            }.padding(18)
        }
        .onChange(of: model.provider) { _, value in feedback = nil; model.message = nil; if value == .codex { model.refreshConnection() } }
        .task { if model.provider == .codex { model.refreshConnection() } }
        .onChange(of: scenePhase) { _, phase in if phase == .active && model.provider == .codex { model.refreshConnection() } }
        .onChange(of: model.kind) { _, _ in feedback = nil }
        .frame(minWidth: 600, idealWidth: 660, maxWidth: 720, minHeight: 540, idealHeight: 700)
        .font(StudioText.body)
        .tint(SpectraAccent.primary(for: colorScheme))
    }
    private var connectionRow: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                if model.provider == .codex {
                    Label(connectionTitle, systemImage: model.connection == .signedIn ? "checkmark.circle.fill" : "person.crop.circle")
                        .foregroundStyle(model.connection == .signedIn ? Color.primary : .secondary)
                    Spacer()
                    if model.connection == .needsConnection {
                        Button("Connect Codex") { model.connect() }.disabled(model.isRunning)
                    } else {
                        Button { model.refreshConnection() } label: { Image(systemName: "arrow.clockwise") }
                            .help("Refresh Codex connection").accessibilityLabel("Refresh Codex connection").disabled(model.isRunning)
                    }
                } else {
                    Label("Continue in \(model.provider.title)", systemImage: "arrow.up.forward.app")
                    Spacer()
                    Text("Session handoff").font(StudioText.support).foregroundStyle(.secondary)
                }
            }
            if model.provider != .codex {
                Text("Copy your request into \(model.provider.title), using your sign-in there. Bring the response back to review and apply.")
                    .font(StudioText.support).foregroundStyle(.secondary)
            }
            DisclosureGroup("Connection details", isExpanded: $showConnectionDetails) {
                VStack(alignment: .leading, spacing: 8) {
                    if model.provider == .codex {
                        Text("Uses the installed Codex CLI and your ChatGPT account. Your plan limits apply. Connect opens the official browser sign-in.")
                        if StudioDraftModel.executable() == nil {
                            Link("Install Codex CLI", destination: URL(string: "https://developers.openai.com/codex/cli")!)
                        }
                    } else {
                        Text("Spectra does not verify sign-in in this app. Authentication stays in your provider session. Automatic connection needs an approved provider integration and credential path.")
                    }
                }.font(StudioText.support).foregroundStyle(.secondary).padding(.top, 7)
            }.font(StudioText.support)
        }
    }
    private var connectionTitle: String {
        if model.activity == .checking { return "Checking connection…" }
        if model.activity == .connecting { return "Finish sign-in in your browser" }
        switch model.connection {
        case .signedIn: return "Signed in · ChatGPT"
        case .needsConnection: return "Not connected"
        case .unknown: return "Connection not checked"
        case .unavailable: return "Connection unavailable"
        }
    }
    private func openProvider() {
        let provider = model.provider
        guard let app = NSWorkspace.shared.urlForApplication(withBundleIdentifier: provider.bundleID) else {
            feedback = "\(provider.title) is not installed. You can paste the copied request into its web app or an existing CLI session."
            return
        }
        NSWorkspace.shared.openApplication(at: app, configuration: .init()) { _, error in
            if error != nil { Task { @MainActor in feedback = "Could not open \(provider.title). Open it manually and paste the copied request." } }
        }
    }
    private func draftPreview(_ draft: StudioDraft) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(draft.title).font(.title3.weight(.semibold))
            if draft.kind == .brief {
                ForEach(Array(zip(StudioDraft.briefKeys, StudioBrief.fields.map(\.0))), id: \.0) { key, title in
                    VStack(alignment: .leading, spacing: 4) {
                        Text(title).font(StudioText.support.weight(.semibold)).foregroundStyle(.secondary)
                        Text(draft.fields[key] ?? "").textSelection(.enabled)
                    }
                }
            } else if draft.kind == .storyboard {
                ForEach(Array(draft.beats.enumerated()), id: \.offset) { _, beat in
                    VStack(alignment: .leading, spacing: 5) {
                        Text("\(beat.role) · \(beat.time)").font(StudioText.support).foregroundStyle(.secondary)
                        Text(beat.message).font(.headline)
                        Text(beat.description)
                        Text(beat.purpose).font(StudioText.body).foregroundStyle(.secondary)
                    }.textSelection(.enabled)
                    Divider()
                }
            } else { Text(draft.markdown).textSelection(.enabled) }
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
    private func request() {
        do {
            let prompt = try StudioDraft.prompt(kind: model.kind, direction: model.direction, brief: brief, document: document(model.kind))
            feedback = nil
            if model.provider != .codex {
                NSPasteboard.general.clearContents(); NSPasteboard.general.setString(prompt, forType: .string)
                feedback = "Request copied. Paste it into \(model.provider.title), then paste its JSON response here."
            } else { model.generate(prompt: prompt) }
        } catch { feedback = error.localizedDescription }
    }
}
