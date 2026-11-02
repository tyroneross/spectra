import SwiftUI
import AppKit

@MainActor struct StudioDraftComposer: View {
    @Bindable var model: StudioDraftModel
    let brief: StudioBrief
    let document: (StudioDraftKind) -> String
    let apply: (StudioDraft) -> Void
    @Environment(\.dismiss) private var dismiss
    @Environment(\.colorScheme) private var colorScheme
    @State private var claude = false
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
                    Picker("Provider", selection: $claude) {
                        Text("Codex · ChatGPT plan").tag(false)
                        Text("Claude Code · handoff").tag(true)
                    }.pickerStyle(.segmented).disabled(model.isRunning)
                    if claude {
                        Text("Continue in your own Claude Code session. Copy the request, generate there using your subscription, then paste the JSON response here.").font(.callout).foregroundStyle(.secondary)
                        Link("Why Claude uses a handoff", destination: URL(string: "https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use")!).font(.caption)
                    } else {
                        HStack {
                            Text(model.signedIn ? "ChatGPT sign-in detected" : "Uses your Codex CLI’s ChatGPT sign-in").font(.callout).foregroundStyle(.secondary)
                            Spacer()
                            Button("Check sign-in") { model.checkSignIn() }.disabled(model.isRunning)
                        }
                    }
                    Picker("Draft type", selection: $model.kind) {
                        ForEach(StudioDraftKind.allCases) { Text($0.title).tag($0) }
                    }.disabled(model.isRunning)
                    VStack(alignment: .leading, spacing: 7) {
                        Text("Direction").font(.headline)
                        TextField("What should this draft say or improve?", text: $model.direction, axis: .vertical)
                            .lineLimit(3...6).textFieldStyle(.roundedBorder).accessibilityLabel("Draft direction").disabled(model.isRunning)
                    }
                    Text("The request includes your current brief and selected document text. Review facts and claims before saving.").font(.caption).foregroundStyle(.secondary)
                    HStack {
                        if model.isRunning {
                            ProgressView().controlSize(.small)
                            Text("Waiting for Codex…").foregroundStyle(.secondary)
                            Button("Cancel generation") { model.cancel() }
                        } else {
                            Button(claude ? "Copy request for Claude Code" : "Generate draft") { request() }
                                .buttonStyle(.borderedProminent)
                            if claude { Button("Open Claude Code docs") { NSWorkspace.shared.open(URL(string: "https://code.claude.com/docs/en/overview")!) } }
                        }
                    }
                    if let message = feedback ?? model.message { Text(message).font(.callout).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true) }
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
                        TextEditor(text: $model.response).font(.body.monospaced()).frame(minHeight: 170).padding(8)
                            .background(Color(nsColor: .textBackgroundColor), in: RoundedRectangle(cornerRadius: 8))
                            .overlay(RoundedRectangle(cornerRadius: 8).stroke(.separator))
                            .accessibilityLabel("AI draft response").disabled(model.isRunning)
                    }
                    Text("Apply replaces this draft type in the editor. Save writes the campaign files; workflow approval stays separate.")
                        .font(.caption).foregroundStyle(.secondary)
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
        .onChange(of: claude) { _, _ in feedback = nil }
        .onChange(of: model.kind) { _, _ in feedback = nil }
        .frame(minWidth: 600, idealWidth: 660, maxWidth: 720, minHeight: 540, idealHeight: 700)
        .tint(SpectraAccent.primary(for: colorScheme))
    }
    private func draftPreview(_ draft: StudioDraft) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(draft.title).font(.title3.weight(.semibold))
            if draft.kind == .brief {
                ForEach(Array(zip(StudioDraft.briefKeys, StudioBrief.fields.map(\.0))), id: \.0) { key, title in
                    VStack(alignment: .leading, spacing: 4) {
                        Text(title).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                        Text(draft.fields[key] ?? "").textSelection(.enabled)
                    }
                }
            } else if draft.kind == .storyboard {
                ForEach(Array(draft.beats.enumerated()), id: \.offset) { _, beat in
                    VStack(alignment: .leading, spacing: 5) {
                        Text("\(beat.role) · \(beat.time)").font(.caption).foregroundStyle(.secondary)
                        Text(beat.message).font(.headline)
                        Text(beat.description)
                        Text(beat.purpose).font(.callout).foregroundStyle(.secondary)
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
            if claude {
                NSPasteboard.general.clearContents(); NSPasteboard.general.setString(prompt, forType: .string)
                feedback = "Request copied. Paste it into your own Claude Code session, then bring its JSON response back here."
            } else { model.generate(prompt: prompt) }
        } catch { feedback = error.localizedDescription }
    }
}
