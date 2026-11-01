// MenuBarPopover.swift
//
// The popover content shown when the user clicks the menu-bar icon.
// Thin render layer: all state lives in SpectraViewModel. Calm Precision
// rules applied throughout — single borders, three-line hierarchy, content
// over chrome, plain language.
//
// SPDX-License-Identifier: Apache-2.0
// © 2026 Tyrone Ross, Jr <46267523+tyroneross@users.noreply.github.com>

import AVKit
import SwiftUI

struct MenuBarPopover: View {
    @Bindable var vm: SpectraViewModel
    var snapshot = false
    var preview = false
    @State private var contentHeight: CGFloat = 0
    @State private var walkthroughExpanded = false

    init(vm: SpectraViewModel, snapshot: Bool = false, walkthroughExpanded: Bool = false, preview: Bool = false) {
        self.vm = vm
        self.snapshot = snapshot
        self.preview = preview
        self._walkthroughExpanded = State(initialValue: walkthroughExpanded)
    }

    var body: some View {
        Group {
            if snapshot { content }
            else {
                ScrollView {
                    content.background(GeometryReader { geometry in
                        Color.clear.preference(key: PopoverContentHeight.self, value: geometry.size.height)
                    })
                }
                .onPreferenceChange(PopoverContentHeight.self) { contentHeight = $0 }
                .frame(height: contentHeight > 0 ? min(contentHeight, availableHeight) : availableHeight)
            }
        }
        .onAppear { if !snapshot && !preview { vm.onPopoverShow() } }
        .onDisappear { if !snapshot && !preview { vm.onPopoverHide() } }
        .sheet(isPresented: $vm.showSettings) { settingsSheet }
    }

    private var availableHeight: CGFloat {
        max(400, (NSScreen.main?.visibleFrame.height ?? 800) - 100)
    }

    private var content: some View {
        VStack(alignment: .leading, spacing: SpectraSpacing.lg) {

            // ─── Header ──────────────────────────────────────
            HStack {
                Text("Spectra")
                    .font(SpectraText.title)
                    .accessibilityAddTraits(.isHeader)
                Spacer()
                statusPill
                settingsButton
            }

            Divider()

            // ─── Permission panels (conditional, sequenced) ───
            // Accessibility first; once handled, Screen Recording surfaces if
            // still needed — so the two never stack in the popover.
            if vm.showAccessibilityPanel {
                AccessibilityPanel(vm: vm)
            } else if vm.showScreenRecordingPanel {
                ScreenRecordingPanel(vm: vm)
            }

            // ─── Helper-offline CTA (conditional) ────────────
            if case .unreachable = vm.daemonStatus {
                helperOfflineCard
            }

            recordingTarget
            RepoPicker(vm: vm)
                .disabled(vm.activeSessionId != nil || vm.recordingTransition)
            recordingAudio

            if let err = vm.recoveryError { errorToast(err) }
            primaryActions

            Divider()
            DisclosureGroup(isExpanded: $walkthroughExpanded) {
                VStack(alignment: .leading, spacing: SpectraSpacing.md) {
                    walkthroughField
                    walkthroughAndSettings
                    if !vm.apiKeyPresent { hintLine(SpectraCopy.keyMissingHint) }
                    if let outcome = vm.lastWalkthroughOutcomeText {
                        Text(outcome)
                            .font(SpectraText.metadata)
                            .foregroundStyle(.secondary)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
                .padding(.top, SpectraSpacing.md)
            } label: {
                Label("Automated walkthrough", systemImage: "wand.and.stars")
                    .font(SpectraText.body)
            }

            // ─── Completed recordings ───────────────────────
            recordingsSection

            // ─── Sessions list (loadable) ────────────────────
            if !vm.sessions.isEmpty {
                DisclosureGroup("Session history") { sessionsSection }
                    .font(SpectraText.metadata)
            }

            Divider()

            // ─── Footer ──────────────────────────────────────
            footer
        }
        .padding(SpectraSpacing.xl)
        .frame(width: 380)
        .sheet(item: $vm.selectedVideo) { video in
            VideoPreviewSheet(video: video)
        }
    }

    // MARK: - Helper-offline card

    private var helperOfflineCard: some View {
        HStack(alignment: .top, spacing: SpectraSpacing.md) {
            Image(systemName: "bolt.slash.fill")
                .foregroundStyle(.orange)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: SpectraSpacing.xs) {
                Text(SpectraCopy.helperOfflineTitle)
                    .font(SpectraText.bodyEmphasized)
                Text(SpectraCopy.helperOfflineBody)
                    .font(SpectraText.description)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
                Button(SpectraCopy.helperInstallButton) {
                    Task { await vm.installDaemon() }
                }
                .spectraProminent(size: .small)
                .padding(.top, SpectraSpacing.xs)
                .accessibilityLabel(SpectraCopy.helperInstallButton)
                .accessibilityHint("Installs and starts Spectra's background helper. Required for capture and walkthroughs.")
            }
            Spacer()
        }
        .padding(SpectraSpacing.md)
        .background(
            RoundedRectangle(cornerRadius: SpectraRadius.card)
                .fill(SpectraSurface.warning)
        )
        .accessibilityElement(children: .contain)
    }

    // MARK: - Walkthrough field

    private var walkthroughField: some View {
        VStack(alignment: .leading, spacing: SpectraSpacing.xs) {
            Text(SpectraCopy.walkthroughFieldTitle)
                .font(SpectraText.metadata)
                .foregroundStyle(.secondary)
                .accessibilityAddTraits(.isHeader)
            ZStack(alignment: .topLeading) {
                if vm.instructionText.isEmpty {
                    Text(SpectraCopy.walkthroughPlaceholder)
                        .font(SpectraText.description)
                        .foregroundStyle(.tertiary)
                        .padding(SpectraSpacing.sm)
                        .allowsHitTesting(false)
                        .accessibilityHidden(true)
                }
                TextEditor(text: $vm.instructionText)
                    .font(SpectraText.body)
                    .frame(minHeight: 60, maxHeight: 80)
                    .padding(SpectraSpacing.xs)
                    .scrollContentBackground(.hidden)
                    .background(Color.clear)
                    .accessibilityLabel("Walkthrough instructions")
                    .accessibilityHint("Describe in plain language what Spectra should walk through.")
            }
            .background(
                RoundedRectangle(cornerRadius: SpectraRadius.card)
                    .stroke(SpectraStroke.input, lineWidth: 1)
            )
        }
    }

    // MARK: - Recording options

    private var recordingTarget: some View {
        VStack(alignment: .leading, spacing: SpectraSpacing.sm) {
            Text("App to record")
                .font(SpectraText.bodyEmphasized)
                .accessibilityAddTraits(.isHeader)
            TextField("Enter a running app, e.g. Safari", text: $vm.recordingTarget)
                .textFieldStyle(.roundedBorder)
                .font(SpectraText.body)
                .controlSize(.large)
                .accessibilityLabel("App to record")
                .accessibilityHint("Enter the name of a running Mac app. Keep its window open.")
            Text("Keep its window open while recording.")
                .font(SpectraText.description)
                .foregroundStyle(.secondary)
        }
        .disabled(vm.activeSessionId != nil || vm.recordingTransition)
    }

    private var recordingAudio: some View {
        VStack(alignment: .leading, spacing: SpectraSpacing.sm) {
            Text("Audio")
                .font(SpectraText.bodyEmphasized)
                .accessibilityAddTraits(.isHeader)
            VStack(spacing: 0) {
                audioRow("Microphone", detail: vm.microphoneSupported ? "Your voice · Default input" : "Requires macOS 15 or later", symbol: "mic", value: $vm.captureMicrophone, enabled: vm.microphoneSupported)
                Divider().padding(.leading, 40)
                audioRow("App audio", detail: "Sound from the recorded app", symbol: "speaker.wave.2", value: $vm.captureAudio)
            }
            .background(SpectraSurface.subtle, in: RoundedRectangle(cornerRadius: SpectraRadius.card))
            .overlay(RoundedRectangle(cornerRadius: SpectraRadius.card).strokeBorder(SpectraStroke.hairline))
            if vm.captureMicrophone && vm.activeSessionId == nil {
                Text("Microphone permission is requested when you start.")
                    .font(SpectraText.description)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .disabled(vm.activeSessionId != nil || vm.recordingTransition)
    }

    private func audioRow(_ title: String, detail: String, symbol: String, value: Binding<Bool>, enabled: Bool = true) -> some View {
        HStack(spacing: SpectraSpacing.md) {
            Image(systemName: symbol)
                .font(SpectraText.body)
                .foregroundStyle(.secondary)
                .frame(width: 20)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(SpectraText.body)
                Text(detail)
                    .font(SpectraText.description)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
            Spacer(minLength: SpectraSpacing.md)
            Toggle(title, isOn: value)
                .labelsHidden()
                .toggleStyle(.switch)
                .tint(SpectraAccent.primary)
                .disabled(!enabled)
                .accessibilityLabel(title)
                .accessibilityHint(detail)
        }
        .padding(SpectraSpacing.lg)
    }

    private var sessionActionTitle: String {
        if vm.recordingTransition { return "Please wait…" }
        if vm.activeSessionId != nil { return vm.isRecording ? "Stop and save" : "Close session" }
        return SpectraCopy.startButton
    }

    private var primaryActions: some View {
        VStack(spacing: SpectraSpacing.md) {
            Button {
                Task {
                    if vm.activeSessionId != nil { await vm.stopSession() }
                    else { await vm.startSession() }
                }
            } label: {
                Label(sessionActionTitle, systemImage: vm.activeSessionId == nil ? "record.circle" : "stop.fill")
                    .lineLimit(1)
                    .frame(maxWidth: .infinity)
            }
            .spectraProminent()
            .disabled(vm.activeSessionId == nil ? !vm.canStart : !vm.canStop)
            .accessibilityLabel(sessionActionTitle)
            .accessibilityHint(vm.activeSessionId != nil
                ? (vm.isRecording ? "Stops the recording and saves the video in your chosen folder." : "Closes the session without retrying the failed recording.")
                : "Choose a save folder and enter a running app name, then start recording.")
            .keyboardShortcut("s", modifiers: [.command])

            if vm.canSave {
                Button { vm.revealSession() } label: {
                    Label("Open recording folder", systemImage: "folder")
                }
                .buttonStyle(.plain)
                .font(SpectraText.description)
                .foregroundStyle(.secondary)
                .frame(minHeight: 24)
            }
        }
    }

    // MARK: - Walkthrough + Settings row

    private var walkthroughAndSettings: some View {
        HStack(spacing: SpectraSpacing.md) {
            Button {
                Task { await vm.runWalkthrough() }
            } label: {
                if vm.walkthroughRunning {
                    HStack(spacing: SpectraSpacing.xs) {
                        ProgressView().controlSize(.mini)
                        Text(SpectraCopy.walkthroughRunningLabel)
                    }
                } else {
                    Label(SpectraCopy.walkthroughRunButton, systemImage: "wand.and.stars")
                }
            }
            .spectraProminent(size: .small)
            .disabled(!vm.canRunWalkthrough)
            .accessibilityLabel(SpectraCopy.walkthroughRunButton)
            .accessibilityHint(walkthroughHint)
            .accessibilityValue(vm.walkthroughRunning ? "Running" : "Idle")

            Spacer()
        }
    }

    private var settingsButton: some View {
        Button { vm.showSettings = true } label: {
            Image(systemName: "gearshape")
                .foregroundStyle(.secondary)
                .frame(width: 24, height: 24)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(SpectraCopy.settingsLabel)
        .help(SpectraCopy.settingsLabel)
        .keyboardShortcut(",", modifiers: [.command])
    }

    private var walkthroughHint: String {
        if vm.walkthroughRunning { return "A walkthrough is in progress." }
        if !vm.apiKeyPresent { return "Add an Anthropic API key in Settings to enable walkthroughs." }
        if vm.activeSessionId == nil { return "Start a capture session first." }
        if vm.instructionText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            return "Type what Spectra should walk through, then press Run."
        }
        return "Runs the AI walkthrough using your instructions."
    }

    // MARK: - Recordings

    @ViewBuilder
    private var recordingsSection: some View {
        if vm.selectedRepoPath != nil {
            Divider()
            Text(SpectraCopy.recordingsHeader)
                .font(SpectraText.metadata)
                .foregroundStyle(.secondary)
                .accessibilityAddTraits(.isHeader)

            if vm.recordedVideos.isEmpty {
                Text(SpectraCopy.recordingsEmptyHint)
                    .font(SpectraText.metadata)
                    .foregroundStyle(.secondary)
                    .accessibilityLabel(SpectraCopy.recordingsEmptyHint)
            } else {
                VStack(alignment: .leading, spacing: SpectraSpacing.xs) {
                    ForEach(vm.recordedVideos.prefix(3)) { video in
                        recordingRow(video)
                    }
                }
            }
        }
    }

    private func recordingRow(_ video: RecordedVideoItem) -> some View {
        HStack(spacing: SpectraSpacing.sm) {
            Image(systemName: "film")
                .foregroundStyle(.secondary)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 1) {
                Text(video.fileName)
                    .font(SpectraText.metadata)
                    .lineLimit(1)
                    .truncationMode(.middle)
                Text(videoMetadata(video))
                    .font(SpectraText.micro)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            Spacer()
            Button {
                vm.previewVideo(video)
            } label: {
                Image(systemName: "play.circle.fill")
                    .imageScale(.medium)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("\(SpectraCopy.recordingPreviewTitle): \(video.fileName)")
            .help(SpectraCopy.recordingPreviewTitle)

            Button {
                vm.revealVideo(video)
            } label: {
                Image(systemName: "folder")
                    .imageScale(.medium)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("\(SpectraCopy.revealRecordingLabel) \(video.fileName)")
            .help(SpectraCopy.revealRecordingLabel)
        }
        .accessibilityElement(children: .contain)
    }

    private func videoMetadata(_ video: RecordedVideoItem) -> String {
        let formatter = ByteCountFormatter()
        formatter.countStyle = .file
        let size = formatter.string(fromByteCount: Int64(video.sizeBytes))
        return "\(size) · \(video.modifiedAt.formatted(date: .abbreviated, time: .shortened))"
    }

    // MARK: - Sessions

    @ViewBuilder
    private var sessionsSection: some View {
        if case .ready = vm.daemonStatus {
            Divider()
            Text(SpectraCopy.sessionsHeader)
                .font(SpectraText.metadata)
                .foregroundStyle(.secondary)
                .accessibilityAddTraits(.isHeader)

            if vm.sessions.isEmpty {
                Text(SpectraCopy.sessionsEmptyHint)
                    .font(SpectraText.metadata)
                    .foregroundStyle(.tertiary)
                    .accessibilityLabel(SpectraCopy.sessionsEmptyHint)
            } else {
                VStack(alignment: .leading, spacing: SpectraSpacing.xs) {
                    ForEach(vm.sessions.prefix(3)) { s in
                        sessionRow(s)
                    }
                }
            }
        }
    }

    private func sessionRow(_ s: SessionListItem) -> some View {
        let isActive = s.id == vm.activeSessionId
        return HStack {
            Image(systemName: "circle.fill")
                .font(.system(size: 6))
                .foregroundStyle(isActive ? Color.red : Color.secondary)
                .accessibilityHidden(true)
            Text(s.name)
                .font(SpectraText.metadata)
                .lineLimit(1)
                .truncationMode(.middle)
            Spacer()
            Text("\(s.steps) steps")
                .font(SpectraText.micro)
                .foregroundStyle(.secondary)
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(isActive ? "Active session" : "Session") \(s.name), \(s.steps) steps")
    }

    // MARK: - Error toast

    private func errorToast(_ err: RecoveryError) -> some View {
        HStack(alignment: .top, spacing: SpectraSpacing.md) {
            Image(systemName: "exclamationmark.triangle.fill")
                .foregroundStyle(.orange)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: SpectraSpacing.xs) {
                Text(err.title)
                    .font(SpectraText.bodyEmphasized)
                Text(err.suggestion)
                    .font(SpectraText.metadata)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
            Spacer()
            Button {
                vm.clearError()
            } label: {
                Image(systemName: "xmark.circle.fill")
                    .foregroundStyle(.secondary)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(SpectraCopy.dismissLabel)
            .accessibilityHint("Hides this error message.")
        }
        .padding(SpectraSpacing.md)
        .background(
            RoundedRectangle(cornerRadius: SpectraRadius.card)
                .fill(SpectraSurface.warning)
        )
        .accessibilityElement(children: .contain)
        .accessibilityLabel("\(err.title). \(err.suggestion)")
    }

    // MARK: - Footer

    private var footer: some View {
        HStack {
            Text("⌘S  \(sessionActionTitle)")
                .font(SpectraText.micro)
                .foregroundStyle(.secondary)
            Spacer()
            Button("Quit") {
                NSApp.terminate(nil)
            }
            .buttonStyle(.plain)
            .font(SpectraText.metadata)
            .foregroundStyle(.secondary)
            .accessibilityLabel(SpectraCopy.quitLabel)
            .accessibilityHint(SpectraCopy.quitHint)
            .keyboardShortcut("q", modifiers: [.command])
        }
    }

    // MARK: - Hint line

    private func hintLine(_ text: String) -> some View {
        HStack(spacing: SpectraSpacing.xs) {
            Image(systemName: "info.circle")
                .font(.system(size: 10))
                .foregroundStyle(.secondary)
                .accessibilityHidden(true)
            Text(text)
                .font(SpectraText.micro)
                .foregroundStyle(.secondary)
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel(text)
    }

    // MARK: - Status pill

    @ViewBuilder
    private var statusPill: some View {
        switch vm.daemonStatus {
        case .ready:
            statusPillContent(
                text: vm.isRecording ? "Recording" : SpectraCopy.helperReadyShort,
                color: vm.isRecording ? .red : .green,
                a11y: vm.isRecording ? "Recording in progress" : "Background service ready"
            )
        case .unreachable:
            statusPillContent(
                text: SpectraCopy.helperOfflineShort,
                color: .secondary,
                a11y: "Background service offline"
            )
        case .versionSkew:
            statusPillContent(
                text: SpectraCopy.helperUpdateShort,
                color: .orange,
                a11y: "Background service needs an update"
            )
        case .unknown:
            statusPillContent(
                text: SpectraCopy.helperCheckingShort,
                color: .secondary,
                a11y: "Checking background service"
            )
        }
    }

    private func statusPillContent(text: String, color: Color, a11y: String) -> some View {
        Text(text)
            .font(SpectraText.metadata.weight(.medium))
            .foregroundStyle(color)
            .accessibilityLabel(a11y)
    }

    // MARK: - Settings sheet

    private var settingsSheet: some View {
        VStack(alignment: .leading, spacing: SpectraSpacing.lg) {
            HStack {
                Text(SpectraCopy.settingsSheetTitle)
                    .font(SpectraText.title)
                    .accessibilityAddTraits(.isHeader)
                Spacer()
                Button(SpectraCopy.settingsDoneButton) {
                    vm.showSettings = false
                }
                .spectraStandard(size: .small)
                .accessibilityLabel(SpectraCopy.settingsDoneButton)
                .accessibilityHint("Closes the settings panel.")
                .keyboardShortcut(.cancelAction)
            }
            .padding(.top, SpectraSpacing.md)
            .padding(.horizontal, SpectraSpacing.xl)
            Divider()
            SettingsView(vm: vm)
        }
        .frame(minWidth: 400)
    }
}

private struct VideoPreviewSheet: View {
    let video: RecordedVideoItem

    @Environment(\.dismiss) private var dismiss
    @State private var player: AVPlayer?

    var body: some View {
        VStack(alignment: .leading, spacing: SpectraSpacing.lg) {
            HStack {
                Text(video.fileName)
                    .font(SpectraText.title)
                    .lineLimit(1)
                    .truncationMode(.middle)
                    .accessibilityAddTraits(.isHeader)
                Spacer()
                Button(SpectraCopy.closeLabel) {
                    dismiss()
                }
                .spectraStandard(size: .small)
                .keyboardShortcut(.cancelAction)
            }

            VideoPlayer(player: player)
                .frame(minWidth: 640, minHeight: 360)
                .background(Color.black)
        }
        .padding(SpectraSpacing.xl)
        .frame(minWidth: 680, minHeight: 430)
        .onAppear {
            player = AVPlayer(url: video.url)
            player?.play()
        }
        .onDisappear {
            player?.pause()
            player = nil
        }
    }
}

private struct PopoverContentHeight: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = nextValue() }
}
