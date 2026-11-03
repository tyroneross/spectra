import SwiftUI
import AppKit

/// Keep document drafts safe through native window close and app quit.
@MainActor struct StudioWindowGuard: NSViewRepresentable {
    var dirty: Bool
    var blocked = false
    func makeNSView(context: Context) -> NSView { NSView() }
    func makeCoordinator() -> Coordinator { Coordinator() }
    func updateNSView(_ view: NSView, context: Context) {
        context.coordinator.dirty = dirty
        context.coordinator.blocked = blocked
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
        var blocked = false
        override init() { super.init(); StudioDraftRegistry.shared.guards.append(WeakGuard(value: self)) }
        func windowShouldClose(_ sender: NSWindow) -> Bool {
            if blocked { Self.explainBlocked(); return false }
            guard !dirty || Self.confirmDiscard() else { return false }
            dirty = false
            return original?.windowShouldClose?(sender) ?? true
        }
        static func explainBlocked() {
            let alert = NSAlert()
            alert.messageText = "Close the owned Claude session first"
            alert.informativeText = "Finish or cancel the Claude draft and wait for Rally to confirm cleanup. If cleanup failed, reopen Draft with AI to recover the owned session."
            alert.addButton(withTitle: "Keep Open")
            alert.runModal()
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
        if guards.contains(where: { $0.value?.blocked == true }) { StudioWindowGuard.Coordinator.explainBlocked(); return false }
        return !guards.contains(where: { $0.value?.dirty == true }) || StudioWindowGuard.Coordinator.confirmDiscard()
    }
}
@MainActor struct WeakGuard { weak var value: StudioWindowGuard.Coordinator? }
