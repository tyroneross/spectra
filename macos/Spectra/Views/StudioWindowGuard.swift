import SwiftUI
import AppKit

/// Keep document drafts safe through native window close and app quit.
@MainActor struct StudioWindowGuard: NSViewRepresentable {
    var dirty: Bool
    func makeNSView(context: Context) -> NSView { NSView() }
    func makeCoordinator() -> Coordinator { Coordinator() }
    func updateNSView(_ view: NSView, context: Context) {
        context.coordinator.dirty = dirty
        DispatchQueue.main.async {
            guard let window = view.window else { return }
            window.isDocumentEdited = dirty
            if window.delegate !== context.coordinator {
                context.coordinator.original = window.delegate
                window.delegate = context.coordinator
            }
        }
    }
    @MainActor final class Coordinator: NSObject, NSWindowDelegate {
        weak var original: NSWindowDelegate?
        var dirty = false
        override init() { super.init(); StudioDraftRegistry.shared.guards.append(WeakGuard(value: self)) }
        func windowShouldClose(_ sender: NSWindow) -> Bool {
            guard !dirty || Self.confirmDiscard() else { return false }
            dirty = false
            return original?.windowShouldClose?(sender) ?? true
        }
        static func confirmDiscard() -> Bool {
            let alert = NSAlert()
            alert.messageText = "Discard unsaved campaign edits?"
            alert.informativeText = "Choose Keep Editing, then Save to keep your changes."
            alert.addButton(withTitle: "Keep Editing")
            alert.addButton(withTitle: "Discard Changes")
            return alert.runModal() == .alertSecondButtonReturn
        }
        override func responds(to selector: Selector!) -> Bool { super.responds(to: selector) || (original?.responds(to: selector) ?? false) }
        override func forwardingTarget(for selector: Selector!) -> Any? { original?.responds(to: selector) == true ? original : super.forwardingTarget(for: selector) }
    }
}
@MainActor final class StudioDraftRegistry {
    static let shared = StudioDraftRegistry()
    var guards: [WeakGuard] = []
    func shouldTerminate() -> Bool {
        guards.removeAll { $0.value == nil }
        return !guards.contains(where: { $0.value?.dirty == true }) || StudioWindowGuard.Coordinator.confirmDiscard()
    }
}
@MainActor struct WeakGuard { weak var value: StudioWindowGuard.Coordinator? }
