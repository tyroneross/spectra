// SpectraViewModel.swift
//
// @Observable view model that owns the daemon client + session state.
// MenuBarExtra view + popover view are render-only consumers of this.
//
// SPDX-License-Identifier: Apache-2.0
// © 2026 Tyrone Ross, Jr <46267523+tyroneross@users.noreply.github.com>

import Foundation
import Observation
import AppKit
import AVFoundation

@MainActor
@Observable
public final class SpectraViewModel {
    // ─── Connection state ────────────────────────────────────
    public enum DaemonStatus: Equatable {
        case unknown
        case unreachable(String)
        case ready(apiVersion: Int, daemonVersion: String)
        case versionSkew(found: Int, expected: Int)
    }
    public private(set) var daemonStatus: DaemonStatus = .unknown

    // ─── User-facing state ───────────────────────────────────
    public var selectedRepoPath: String?
    public var selectedRepoDisplayName: String?
    public var instructionText: String = ""
    public var recordingTarget: String = ""
    public var captureMicrophone = false
    public var captureAudio = false
    public private(set) var recordingTransition = false

    public var microphoneSupported: Bool {
        if #available(macOS 15.0, *) { return true }
        return false
    }
    public var recents: [RecentRepo] = []
    public var sessions: [SessionListItem] = []
    public var recordedVideos: [RecordedVideoItem] = []
    public var selectedVideo: RecordedVideoItem?
    public var activeSessionId: String?
    public var isRecording: Bool = false
    public private(set) var lastSavedRecordingPath: String?
    public var lastErrorMessage: String?
    /// Recovery-shaped representation of the latest error. UI prefers this
    /// over `lastErrorMessage` (which retains raw text for legacy callers).
    public var recoveryError: RecoveryError?
    public var showAccessibilityPanel: Bool = false
    public var showScreenRecordingPanel: Bool = false
    public var showSettings: Bool = false
    /// Updated by explicitly authorized key actions; opening capture never probes credentials.
    public var apiKeyPresent: Bool = false
    /// Last walkthrough outcome surfaced in the UI (token tally + result).
    public var lastWalkthroughOutcomeText: String?
    /// Set while a walkthrough is in flight.
    public private(set) var walkthroughRunning: Bool = false

    // ─── Status text for popover header ──────────────────────
    public var headerStatus: String {
        switch daemonStatus {
        case .unknown: return "Idle"
        case .unreachable(let reason): return "Daemon unreachable — \(reason)"
        case .versionSkew(let found, let expected):
            return "API \(found) — app expects \(expected) — please update Spectra"
        case .ready:
            if isRecording { return "Recording" }
            if activeSessionId != nil { return "Session active" }
            return "Idle"
        }
    }

    public var canStart: Bool {
        guard case .ready = daemonStatus else { return false }
        return selectedRepoPath != nil && activeSessionId == nil && !recordingTransition
            && !recordingTarget.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    public var canStop: Bool {
        activeSessionId != nil && !recordingTransition
    }

    public var canSave: Bool {
        activeSessionId != nil
    }

    public var canRunWalkthrough: Bool {
        guard case .ready = daemonStatus else { return false }
        return apiKeyPresent
            && !walkthroughRunning
            && activeSessionId != nil
            && !instructionText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    // ─── Dependencies ────────────────────────────────────────
    private let client: DaemonClient
    private let recentsStore: RecentsStore
    private var pollTask: Task<Void, Never>?

    public init(
        client: DaemonClient = DaemonClient(),
        recentsStore: RecentsStore = .shared
    ) {
        self.client = client
        self.recentsStore = recentsStore
        self.recents = recentsStore.list()
        // Owner policy: no automatic Keychain credential or presence probes.
    }

    // ─── Lifecycle ───────────────────────────────────────────

    public func onPopoverShow() {
        refreshRecordedVideos()
        Task { await self.checkDaemon() }
        startPolling()
    }

    public func onPopoverHide() {
        stopPolling()
    }

    public func checkDaemon() async {
        do {
            let info = try await client.probeVersion(timeout: 0.5)
            if info.apiVersion == DaemonClient.expectedApiVersion {
                self.daemonStatus = .ready(apiVersion: info.apiVersion, daemonVersion: info.daemonVersion)
            } else {
                self.daemonStatus = .versionSkew(found: info.apiVersion, expected: DaemonClient.expectedApiVersion)
            }
        } catch DaemonError.daemonDown(let hint) {
            self.daemonStatus = .unreachable(hint)
        } catch {
            self.daemonStatus = .unreachable(error.localizedDescription)
        }
    }

    /// Returns true if the LaunchAgent plist exists on disk.
    public var daemonInstalled: Bool {
        (try? LaunchAgentManager()) != nil &&
        (try? LaunchAgentManager().isInstalled()) ?? false
    }

    /// Best-effort: install + bootstrap the LaunchAgent, then re-probe.
    public func installDaemon() async {
        lastErrorMessage = nil
        recoveryError = nil
        do {
            let mgr = try LaunchAgentManager()
            try mgr.install()
            try mgr.bootstrap()
            // Give launchd a beat to start the process.
            try? await Task.sleep(nanoseconds: 700_000_000)
            await checkDaemon()
        } catch {
            let recovery = RecoveryError.from(error, defaultTitle: SpectraCopy.errorInstallTitle)
            recoveryError = recovery
            lastErrorMessage = "\(recovery.title): \(recovery.suggestion)"
        }
    }

    private func startPolling() {
        stopPolling()
        pollTask = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 1_000_000_000) // 1Hz
                guard let self else { return }
                await self.refreshSessions()
            }
        }
    }

    private func stopPolling() {
        pollTask?.cancel()
        pollTask = nil
    }

    public func refreshSessions() async {
        guard case .ready = daemonStatus else { return }
        do {
            let data = try await client.callTool(name: "spectra_session", arguments: ["action": "list"])
            let result = try JSONDecoder().decode(SessionListResult.self, from: data)
            self.sessions = result.sessions
            refreshRecordedVideos()
        } catch {
            // Polling failures shouldn't spam the UI; only set if not already set.
            if recoveryError == nil {
                let recovery = RecoveryError.from(error, defaultTitle: SpectraCopy.errorPollTitle)
                recoveryError = recovery
                if lastErrorMessage == nil {
                    lastErrorMessage = "\(recovery.title): \(recovery.suggestion)"
                }
            }
        }
    }

    // ─── User actions ────────────────────────────────────────

    public func pickRepo(path: String) {
        let url = URL(fileURLWithPath: path)
        self.selectedRepoPath = path
        self.selectedRepoDisplayName = url.lastPathComponent
        recentsStore.remember(path: path)
        self.recents = recentsStore.list()
        refreshRecordedVideos()
    }

    public func showBrowseDialog() {
        let panel = NSOpenPanel()
        panel.canChooseFiles = false
        panel.canChooseDirectories = true
        panel.allowsMultipleSelection = false
        panel.title = "Choose a repository"
        panel.prompt = "Select"
        if panel.runModal() == .OK, let url = panel.url {
            pickRepo(path: url.path)
        }
    }

    @discardableResult
    public func checkCaptureReadiness() async -> Bool {
        do {
            let health = try await client.health(includePermissions: true)
            let development = ProcessInfo.processInfo.environment["SPECTRA_HELPER_MODE"] == "development"
            if let issue = health.recordingIssue(target: recordingTarget.trimmingCharacters(in: .whitespacesAndNewlines), development: development) {
                recoveryError = RecoveryError(title: "Recording setup needs attention", suggestion: issue)
                return false
            }
            recoveryError = nil
            return true
        } catch {
            recoveryError = RecoveryError.from(error, defaultTitle: "Cannot verify recording setup")
            return false
        }
    }

    public func startSession() async {
        guard canStart, let repoPath = selectedRepoPath else { return }
        lastSavedRecordingPath = nil
        recordingTransition = true
        defer { recordingTransition = false }
        lastErrorMessage = nil
        recoveryError = nil
        let target = recordingTarget.trimmingCharacters(in: .whitespacesAndNewlines)
        guard await checkCaptureReadiness(), target == recordingTarget.trimmingCharacters(in: .whitespacesAndNewlines) else { return }
        // Ask only after Start, never merely for opening the popover or a switch.
        if captureMicrophone {
            guard microphoneSupported else {
                recoveryError = RecoveryError(title: "Microphone recording needs macOS 15", suggestion: "Turn off Microphone to record without your voice.")
                return
            }
            let granted = await AVCaptureDevice.requestAccess(for: .audio)
            guard granted else {
                recoveryError = RecoveryError(title: "Microphone access is off", suggestion: "Allow Spectra in System Settings → Privacy & Security → Microphone, then start again.")
                return
            }
        }
        do {
            let data = try await client.callTool(name: "spectra_connect", arguments: [
                "target": target, "repoPath": repoPath, "record": true,
            ])
            let result = try JSONDecoder().decode(ConnectResult.self, from: data)
            activeSessionId = result.sessionId
            // Connecting creates a session; recording is a separate operation.
            _ = try await client.callTool(name: "spectra_capture", arguments: [
                "sessionId": result.sessionId, "type": "start_recording",
                "captureMicrophone": captureMicrophone, "captureAudio": captureAudio,
            ])
            isRecording = true
        } catch {
            let recovery = RecoveryError.from(error, defaultTitle: SpectraCopy.errorSessionTitle)
            recoveryError = recovery
            lastErrorMessage = "\(recovery.title): \(recovery.suggestion)"
            // Retain an allocated session so Stop can close it after a failed start.
        }
    }

    public func stopSession() async {
        guard canStop, let sid = activeSessionId else { return }
        recordingTransition = true
        defer { recordingTransition = false; refreshRecordedVideos() }
        lastErrorMessage = nil
        recoveryError = nil
        do {
            if isRecording {
                let data = try await client.callTool(name: "spectra_capture", arguments: [
                    "sessionId": sid, "type": "stop_recording",
                ])
                // A soft alreadyStopped response does not prove a video was saved.
                let stopped = try JSONDecoder().decode(CaptureRecordingStop.self, from: data)
                guard !stopped.path.isEmpty else {
                    throw DaemonError.malformedResponse("Recording did not return a saved video path. Open the project folder to inspect the capture.")
                }
                lastSavedRecordingPath = stopped.path
                isRecording = false
            }
            _ = try await client.callTool(name: "spectra_session", arguments: [
                "action": "close", "sessionId": sid,
            ])
            activeSessionId = nil
        } catch {
            // A failed finalization has ended capture. Keep its error visible,
            // and make the next action explicitly close the failed session.
            if let data = try? await client.callTool(name: "spectra_session", arguments: ["action": "run", "sessionId": sid]),
               let result = try? JSONDecoder().decode(CaptureRunResult.self, from: data),
               let recording = result.run?.recording,
               recording.hasEnded {
                isRecording = false
            }
            let recovery = RecoveryError.from(error, defaultTitle: SpectraCopy.errorStopTitle)
            recoveryError = recovery
            lastErrorMessage = "\(recovery.title): \(recovery.suggestion)"
        }
    }

    public func refreshRecordedVideos() {
        recordedVideos = RecordedVideoStore.list(repoPath: selectedRepoPath)
    }

    public func previewVideo(_ video: RecordedVideoItem) {
        selectedVideo = video
    }

    public func revealVideo(_ video: RecordedVideoItem) {
        NSWorkspace.shared.activateFileViewerSelecting([video.url])
    }

    public func revealSession() {
        guard let sid = activeSessionId ?? sessions.first?.id else { return }
        guard let repoPath = selectedRepoPath else { return }
        let path = (repoPath as NSString).appendingPathComponent(".spectra/sessions/\(sid)")
        if FileManager.default.fileExists(atPath: path) {
            NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath: path)])
        } else {
            NSWorkspace.shared.open(URL(fileURLWithPath: (repoPath as NSString).appendingPathComponent(".spectra")))
        }
    }

    public func clearError() {
        lastErrorMessage = nil
        recoveryError = nil
    }

    // ─── Walkthrough (C5-client) ─────────────────────────────

    public func runWalkthrough() async {
        guard canRunWalkthrough, let sid = activeSessionId else { return }
        let instruction = instructionText.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !instruction.isEmpty else { return }
        lastErrorMessage = nil
        recoveryError = nil
        lastWalkthroughOutcomeText = nil
        walkthroughRunning = true
        defer { walkthroughRunning = false }
        let planner = WalkthroughPlanner(daemon: client)
        do {
            let outcome = try await planner.run(sessionId: sid, instruction: instruction)
            var summary = "Walkthrough \(outcome.success ? "completed" : "stopped") — \(outcome.stepsExecuted) steps over \(outcome.turns) turns. Used \(outcome.totalInputTokens) input + \(outcome.totalOutputTokens) output tokens."
            if let done = outcome.done { summary += " " + done }
            if let err = outcome.error { summary += " — \(err)" }
            lastWalkthroughOutcomeText = summary
        } catch {
            let recovery = RecoveryError.from(error, defaultTitle: SpectraCopy.errorWalkthroughTitle)
            recoveryError = recovery
            lastErrorMessage = "\(recovery.title): \(recovery.suggestion)"
        }
    }

    #if DEBUG
    // ─── Preview / screenshot fixtures ───────────────────────
    // Same-file factory so it can reach `private(set)` stored properties
    // (daemonStatus, walkthroughRunning) the public setters hide. Used only by
    // ScreenshotHarness to render deterministic UI states off-screen. Never
    // referenced in a Release build.

    /// Fully-populated "happy path": ready service, repo chosen, key present,
    /// an active recording, recents + sessions, last walkthrough outcome.
    static func previewPopulated() -> SpectraViewModel {
        let vm = SpectraViewModel()
        vm.daemonStatus = .ready(apiVersion: DaemonClient.expectedApiVersion, daemonVersion: "0.3.0")
        vm.recordingTarget = "Safari"
        vm.captureMicrophone = true
        vm.selectedRepoPath = "/Users/you/dev/aurora-web"
        vm.selectedRepoDisplayName = "aurora-web"
        vm.apiKeyPresent = true
        vm.activeSessionId = "sess-active"
        vm.isRecording = true
        vm.instructionText = ""
        vm.recents = [
            RecentRepo(path: "/Users/you/dev/aurora-web", displayName: "aurora-web"),
            RecentRepo(path: "/Users/you/dev/spectra", displayName: "spectra"),
            RecentRepo(path: "/Users/you/work/marketing-site", displayName: "marketing-site"),
        ]
        vm.sessions = [
            SessionListItem(id: "sess-active", name: "aurora-web · onboarding", platform: "macos", steps: 8, createdAt: "2026-06-27T05:00:00Z"),
            SessionListItem(id: "sess-2", name: "marketing-site · pricing flow", platform: "web", steps: 14, createdAt: "2026-06-26T22:10:00Z"),
            SessionListItem(id: "sess-3", name: "spectra · settings walkthrough", platform: "macos", steps: 5, createdAt: "2026-06-26T18:42:00Z"),
        ]
        vm.recordedVideos = [
            RecordedVideoItem(
                path: "/Users/you/dev/aurora-web/.spectra/sessions/sess-active/recording.mp4",
                fileName: "recording.mp4",
                sessionId: "sess-active",
                modifiedAt: Date(),
                sizeBytes: 2_400_000
            )
        ]
        vm.lastWalkthroughOutcomeText = "Walkthrough completed — 6 steps over 3 turns. Used 4,120 input + 880 output tokens."
        return vm
    }

    static func studioPreview() -> SpectraViewModel {
        let vm = SpectraViewModel(client: DaemonClient(socketPath: "/tmp/spectra-studio-preview-unavailable.sock"))
        vm.daemonStatus = .ready(apiVersion: DaemonClient.expectedApiVersion, daemonVersion: "preview")
        vm.recordingTarget = "Safari"
        vm.captureMicrophone = true
        return vm
    }

    /// First-run / empty: service offline, no repo, no key.
    static func previewFirstRun() -> SpectraViewModel {
        let vm = SpectraViewModel()
        vm.daemonStatus = .unreachable("not installed")
        vm.apiKeyPresent = false
        vm.showAccessibilityPanel = true
        vm.recents = []
        vm.sessions = []
        return vm
    }
    #endif
}
