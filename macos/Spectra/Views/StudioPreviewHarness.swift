#if DEBUG
import SwiftUI
import AppKit

/// Isolated preview data, never written into a user's campaign workspace.
@MainActor enum StudioPreviewHarness {
    private static var window: NSWindow?
    static func runIfRequested() -> Bool {
        guard ProcessInfo.processInfo.environment["SPECTRA_STUDIO_PREVIEW"] == "1" else { return false }
        do {
            let root = FileManager.default.temporaryDirectory.appendingPathComponent("spectra-studio-preview-\(UUID().uuidString)")
            try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
            let workspace = CampaignWorkspace()
            try workspace.openProject(root)
            try workspace.createCampaign(title: "July product launch")
            workspace.brief.product = "Spectra · macOS app"
            workspace.brief.audience = "Product teams turning real app workflows into launch videos."
            workspace.brief.trigger = "A feature is ready to ship, but its story is hard to show."
            workspace.brief.alternative = "Manual screen recording, editing, and repeated takes."
            workspace.brief.desiredAction = "Record a first product story with Spectra."
            workspace.brief.placement = "Product launch page · social feed"
            workspace.brief.viewerQuestion = "Can I capture my product and explain it in my own voice?"
            workspace.brief.successMetric = "First useful video saved."
            try workspace.saveBrief()
            let recorder = SpectraViewModel.studioPreview()
            // Isolated active-session fixture verifies Stop remains reachable; no service call.
            let active = ProcessInfo.processInfo.environment["SPECTRA_STUDIO_ACTIVE_RECORDING"] == "1"
            if active { recorder.activeSessionId = "preview-active"; recorder.isRecording = true }
            let host = NSHostingView(rootView: CampaignStudioView(recorder: recorder, workspace: workspace, preview: true, previewAgentCapture: active).preferredColorScheme(ProcessInfo.processInfo.environment["SPECTRA_STUDIO_APPEARANCE"] == "light" ? .light : .dark))
            let width = Double(ProcessInfo.processInfo.environment["SPECTRA_STUDIO_WIDTH"] ?? "1140") ?? 1140
            let panel = NSWindow(contentRect: NSRect(x: 100, y: 100, width: width, height: 780), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
            panel.title = "Spectra Campaign Studio · Design Preview"
            panel.contentView = host
            panel.center(); panel.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            window = panel
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) {
                for other in NSApp.windows where other !== panel && other.title == "Spectra Campaign Studio" { other.close() }
                panel.title = "Spectra Campaign Studio · Design Preview"
                panel.setContentSize(NSSize(width: width, height: 740))
                panel.makeKeyAndOrderFront(nil)
                NSApp.activate(ignoringOtherApps: true)
            }
        } catch { print("Studio preview failed: \(error)") }
        return true
    }
}
#endif
