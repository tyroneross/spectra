// SpectraApp.swift
//
// Native Campaign Studio and menu-bar quick capture share one recorder.
//
// SPDX-License-Identifier: Apache-2.0
// © 2026 Tyrone Ross, Jr <46267523+tyroneross@users.noreply.github.com>

import SwiftUI

/// Native lifecycle guard; preview harnesses run only in Debug builds.
final class SpectraAppDelegate: NSObject, NSApplicationDelegate {
    func applicationDidFinishLaunching(_ notification: Notification) {
        #if DEBUG
        if !StudioPreviewHarness.runIfRequested() { ScreenshotHarness.runIfRequested() }
        #endif
    }
    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        StudioDraftRegistry.shared.shouldTerminate() ? .terminateNow : .terminateCancel
    }
}

@main
struct SpectraApp: App {
    @State private var viewModel = SpectraViewModel()

    @NSApplicationDelegateAdaptor(SpectraAppDelegate.self) private var screenshotDelegate

    var body: some Scene {
        Window("Spectra Campaign Studio", id: "studio") {
            CampaignStudioView(recorder: viewModel)
        }
        .defaultSize(width: 1140, height: 780)
        .windowResizability(.contentMinSize)

        MenuBarExtra {
            MenuBarPopover(vm: viewModel)
                .task {
                    await viewModel.checkDaemon()
                    viewModel.showAccessibilityPanel = AccessibilityPanel.shouldShow()
                    viewModel.showScreenRecordingPanel = ScreenRecordingPanel.shouldShow()
                }
        } label: {
            // The symbol communicates state: outlined viewfinder = ready,
            // outlined-with-slash = service offline, filled-record = recording.
            Image(systemName: menuBarSymbolName)
                .accessibilityLabel("Spectra")
                .accessibilityValue(menuBarA11yValue)
        }
        .menuBarExtraStyle(.window)
    }

    private var menuBarSymbolName: String {
        if viewModel.isRecording {
            return "record.circle.fill"
        }
        switch viewModel.daemonStatus {
        case .ready: return "viewfinder.circle"
        case .unreachable, .versionSkew: return "viewfinder.circle.slash"
        case .unknown: return "viewfinder.circle"
        }
    }

    /// Speakable description of the menu-bar icon's current state.
    private var menuBarA11yValue: String {
        if viewModel.isRecording { return "Recording" }
        switch viewModel.daemonStatus {
        case .ready: return "Ready"
        case .unreachable: return "Background service offline"
        case .versionSkew: return "Background service needs an update"
        case .unknown: return "Checking background service"
        }
    }
}
