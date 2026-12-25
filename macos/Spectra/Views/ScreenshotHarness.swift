// ScreenshotHarness.swift
//
// DEBUG-only off-screen renderer for deterministic UI verification. When the
// app launches with the `SPECTRA_SCREENSHOT=<dir>` environment variable set,
// `applicationDidFinishLaunching` calls `ScreenshotHarness.runIfRequested()`,
// which renders the popover / settings / first-run states via SwiftUI's
// `ImageRenderer` to PNGs in <dir>, then exits the process.
//
// Why this exists: a MenuBarExtra popover is awkward to drive and capture
// live, and "built ≠ working" — compile-green proves nothing about pixels.
// This harness renders the EXACT shipped views against representative popover
// material backings (light + dark) so before/after comparisons are
// reproducible. It is excluded from Release builds and never wired into the
// shipped menu-bar surface.
//
// SPDX-License-Identifier: Apache-2.0
// © 2026 Tyrone Ross, Jr <46267523+tyroneross@users.noreply.github.com>

#if DEBUG
import SwiftUI
import AppKit

@MainActor
enum ScreenshotHarness {
    private static var previewWindow: NSWindow?
    private static var previewContentSize: NSSize?

    /// Approximate the macOS menu-bar popover vibrancy material so token
    /// contrast is judged against the real backing, not a clear canvas.
    /// Light "menu" material ≈ near-white; dark ≈ deep gray.
    private static let lightBacking = Color(nsColor: NSColor(calibratedWhite: 0.96, alpha: 1.0))
    private static let darkBacking = Color(nsColor: NSColor(calibratedWhite: 0.13, alpha: 1.0))

    static func runIfRequested() {
        guard let dirPath = ProcessInfo.processInfo.environment["SPECTRA_SCREENSHOT"],
              !dirPath.isEmpty else { return }

        let outDir = URL(fileURLWithPath: dirPath)
        try? FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)

        if let file = ProcessInfo.processInfo.environment["SPECTRA_REVIEW_SNAPSHOT"] {
            guard let data = try? Data(contentsOf: URL(fileURLWithPath: file)),
                  let review = try? JSONDecoder().decode(StudioReview.self, from: data) else { exit(1) }
            for width in [320, 560] {
                let panel = StudioReviewPanel(directory: outDir, initialReview: review)
                    .padding().frame(width: CGFloat(width))
                render(panel, name: "review-\(width)", dir: outDir, dark: true)
                render(panel.environment(\.dynamicTypeSize, .accessibility5), name: "review-large-\(width)", dir: outDir, dark: false)
            }
            exit(0)
        }
        let populated = SpectraViewModel.previewPopulated()
        let firstRun = SpectraViewModel.previewFirstRun()
        if ProcessInfo.processInfo.environment["SPECTRA_SCREENSHOT_RECORDING_ONLY"] == "1" {
            populated.activeSessionId = nil
            populated.isRecording = false
            populated.lastWalkthroughOutcomeText = nil
            populated.sessions = []
            populated.recordedVideos = []
            populated.apiKeyPresent = false
            render(MenuBarPopover(vm: populated, snapshot: true), name: "recording-ready-dark", dir: outDir, dark: true)
            render(MenuBarPopover(vm: populated, snapshot: true), name: "recording-ready-light", dir: outDir, dark: false)
            populated.activeSessionId = "preview-recording"
            populated.isRecording = true
            render(MenuBarPopover(vm: populated, snapshot: true), name: "recording-active-dark", dir: outDir, dark: true)
            populated.activeSessionId = nil
            populated.isRecording = false
            populated.recordingTarget = "Safari Technology Preview"
            populated.selectedRepoDisplayName = "customer-onboarding-product-walkthrough"
            populated.selectedRepoPath = "/Users/you/dev/customer-onboarding-product-walkthrough"
            render(MenuBarPopover(vm: populated, snapshot: true), name: "recording-long-content-dark", dir: outDir, dark: true)
            render(MenuBarPopover(vm: populated, snapshot: true, walkthroughExpanded: true), name: "recording-walkthrough-expanded-dark", dir: outDir, dark: true)
            if ProcessInfo.processInfo.environment["SPECTRA_SCREENSHOT_KEEP_OPEN"] == "1" {
                render(MenuBarPopover(vm: populated, preview: true), name: "recording-live-preview", dir: outDir, dark: true)
                return
            }
            exit(0)
        }
        let settingsVM = SpectraViewModel.previewPopulated()

        // Popover — the primary surface — in both schemes.
        render(MenuBarPopover(vm: populated, snapshot: true), name: "popover-light", dir: outDir, dark: false)
        render(MenuBarPopover(vm: populated, snapshot: true), name: "popover-dark", dir: outDir, dark: true)

        // First-run popover (offline service + accessibility panel) light.
        render(MenuBarPopover(vm: firstRun, snapshot: true), name: "firstrun-light", dir: outDir, dark: false)

        // Settings sheet content, both schemes.
        render(SettingsView(vm: settingsVM).frame(width: 380), name: "settings-light", dir: outDir, dark: false)
        render(SettingsView(vm: settingsVM).frame(width: 380), name: "settings-dark", dir: outDir, dark: true)

        // Isolated accessibility panel (intent card) light.
        render(
            AccessibilityPanel(vm: firstRun).frame(width: 352).padding(14),
            name: "accessibility-light", dir: outDir, dark: false
        )

        FileHandle.standardError.write(Data("[ScreenshotHarness] wrote PNGs to \(outDir.path)\n".utf8))
        exit(0)
    }

    private static func render<V: View>(_ view: V, name: String, dir: URL, dark: Bool) {
        let scheme: ColorScheme = dark ? .dark : .light
        let backing = dark ? darkBacking : lightBacking

        let composed = view
            .padding(0)
            .background(backing)
            .environment(\.colorScheme, scheme)

        // AppKit-backed controls (switches, text fields, TextEditor) are not
        // supported by ImageRenderer. Cache the real hosting view instead.
        let host = NSHostingView(rootView: composed)
        let naturalSize = host.fittingSize
        if name == "recording-long-content-dark" { previewContentSize = naturalSize }
        let size = name == "recording-live-preview" ? (previewContentSize ?? naturalSize) : naturalSize
        host.frame = NSRect(origin: .zero, size: size)
        let window = NSWindow(contentRect: host.frame, styleMask: .borderless, backing: .buffered, defer: false)
        window.appearance = NSAppearance(named: dark ? .darkAqua : .aqua)
        window.contentView = host
        if name == "recording-live-preview" {
            window.styleMask = [.titled, .closable, .resizable]
            window.title = "Spectra · Recording preview"
            window.center()
            previewWindow = window
            window.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
        }
        host.layoutSubtreeIfNeeded()
        host.displayIfNeeded()
        guard let rep = host.bitmapImageRepForCachingDisplay(in: host.bounds) else { return }
        host.cacheDisplay(in: host.bounds, to: rep)
        guard let png = rep.representation(using: .png, properties: [:]) else { return }
        try? png.write(to: dir.appendingPathComponent("\(name).png"))
    }
}
#endif
