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

    var body: some View {
        Group {
            if snapshot { content }
            else {
                ScrollView { content }
                    .frame(maxHeight: max(400, (NSScreen.main?.visibleFrame.height ?? 800) - 100))
            }
        }
        .onAppear { if !snapshot { vm.onPopoverShow() } }
        .onDisappear { if !snapshot { vm.onPopoverHide() } }
        .sheet(isPresented: $vm.showSettings) { settingsSheet }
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

            // ─── Repo picker ─────────────────────────────────
            RepoPicker(vm: vm)

            recordingOptions
            primaryActions

            // Automated walkthroughs are optional after a manual recording starts.
            walkthroughField

            // ─── Walkthrough + Settings row ──────────────────
            walkthroughAndSettings

            // ─── Setup hints ─────────────────────────────────
            if !vm.apiKeyPresent {
                hintLine(SpectraCopy.keyMissingHint)
            }

            if let outcome = vm.lastWalkthroughOutcomeText {
                Text(outcome)
                    .font(SpectraText.metadata)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityLabel("Latest walkthrough outcome: \(outcome)")
            }

            // ─── Completed recordings ───────────────────────
            recordingsSection

            // ─── Sessions list (loadable) ────────────────────
            sessionsSection

            // ─── Error toast (recovery-shaped) ───────────────
            if let err = vm.recoveryError {
                errorToast(err)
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

    private var recordingOptions: some View {
        VStack(alignment: .leading, spacing: SpectraSpacing.md) {
            Text("Record a Mac app")
                .font(SpectraText.bodyEmphasized)
                .accessibilityAddTraits(.isHeader)
            TextField("App name, e.g. Safari", text: $vm.recordingTarget)
                .textFieldStyle(.roundedBorder)
                .accessibilityLabel("App to record")
                .accessibilityHint("Enter the name of a running Mac app. Keep its window open.")
            Text("Keep the app window open. Your project folder stores the recording.")
                .font(SpectraText.description)
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
            Toggle(isOn: $vm.captureMicrophone) {
                Label("Microphone", systemImage: "mic")
            }
            .toggleStyle(.switch)
            .disabled(!vm.microphoneSupported)
            .accessibilityHint("Include your voice using the system default microphone. Permission is requested when you start.")
            Text(vm.microphoneSupported ? "Uses your default microphone. Permission is requested on Start." : "Microphone recording requires macOS 15 or later.")
                .font(SpectraText.description)
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
            Toggle(isOn: $vm.captureAudio) {
                Label("App audio", systemImage: "speaker.wave.2")
            }
            .toggleStyle(.switch)
            .accessibilityHint("Include sound from the recorded app.")
        }
        .font(SpectraText.body)
        .disabled(vm.activeSessionId != nil || vm.recordingTransition)
    }

    // MARK: - Primary action row

    // Fitts: button size = intent weight. Start is the headline action, so it
    // gets the full-width prominent slot. Stop + Open in Finder are secondary,
    // sharing a row of equal compact buttons. Single-line labels (`lineLimit`)
    // keep the row from going ragged the way three wrapping buttons did.
    private var primaryActions: some View {
        VStack(spacing: SpectraSpacing.md) {
            Button {
                Task { await vm.startSession() }
            } label: {
                Label(vm.recordingTransition ? "Please wait…" : SpectraCopy.startButton, systemImage: "record.circle")
                    .lineLimit(1)
                    .frame(maxWidth: .infinity)
            }
            .spectraProminent()
            .disabled(!vm.canStart)
            .accessibilityLabel(SpectraCopy.startButton)
            .accessibilityHint(vm.canStart
                ? "Records the chosen app while you use it."
                : "Choose a project folder, enter a running app name, and make sure the background service is ready."
            )
            .keyboardShortcut("s", modifiers: [.command])

            HStack(spacing: SpectraSpacing.md) {
                Button {
                    Task { await vm.stopSession() }
                } label: {
                    Label(vm.activeSessionId != nil && !vm.isRecording ? "Close session" : SpectraCopy.stopButton, systemImage: "stop.fill")
                        .lineLimit(1)
                        .frame(maxWidth: .infinity)
                }
                .spectraStandard()
                .disabled(!vm.canStop)
                .accessibilityLabel(vm.activeSessionId != nil && !vm.isRecording ? "Close session" : SpectraCopy.stopButton)
                .accessibilityHint(vm.canStop
                    ? (vm.isRecording ? "Stops and saves the active recording." : "Closes the session. A failed recording remains available in the project folder.")
                    : "No active session to stop."
                )

                Button {
                    vm.revealSession()
                } label: {
                    Label(SpectraCopy.revealButton, systemImage: "folder")
                        .lineLimit(1)
                        .frame(maxWidth: .infinity)
                }
                .spectraStandard()
                .disabled(!vm.canSave)
                .accessibilityLabel(SpectraCopy.revealButton)
                .accessibilityHint(vm.canSave
                    ? "Opens the captured session in Finder."
                    : "Start a session first to enable Open in Finder."
                )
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

            Button {
                vm.showSettings = true
            } label: {
                Image(systemName: "gearshape")
                    .imageScale(.medium)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(SpectraCopy.settingsLabel)
            .accessibilityHint(SpectraCopy.settingsHint)
            .help(SpectraCopy.settingsLabel)
            .keyboardShortcut(",", modifiers: [.command])
        }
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
                    .foregroundStyle(.tertiary)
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
            Text(SpectraCopy.helperStatusLine(vm.daemonStatus, isRecording: vm.isRecording, hasActiveSession: vm.activeSessionId != nil))
                .font(SpectraText.micro)
                .foregroundStyle(.secondary)
                .accessibilityLabel("Status: \(SpectraCopy.helperStatusLine(vm.daemonStatus, isRecording: vm.isRecording, hasActiveSession: vm.activeSessionId != nil))")
            Spacer()
            Button(SpectraCopy.quitLabel) {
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
