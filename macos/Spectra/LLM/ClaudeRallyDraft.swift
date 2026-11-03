import Foundation
import Observation
import AppKit

/// Rally owns the managed Claude session. Spectra consumes a validated result file,
/// never a terminal transcript or a successful delivery claim.
@MainActor @Observable final class ClaudeRallyDraft {
    private(set) var sessionID: String?
    private(set) var needsAttention = false
    private(set) var status = "Starting Claude through Rally…"
    private(set) var cleanupFailed = false
    private(set) var authenticationStopped = false
    private var stopAttempted = false
    private var launchAttempted = false
    private var sessionWasConfirmed = false
    private(set) var sessionName = ""
    private let rally: URL
    private let directory: URL
    private let project: URL
    private let environment: [String: String]

    init(rally: URL, directory: URL, project: URL, environment: [String: String]) {
        self.rally = rally; self.directory = directory; self.project = project; self.environment = environment
    }
    static func claudeCommand(executable: URL, output: URL) -> [String] {
        // Safe mode preserves normal authentication. Edit(path) also scopes Write;
        // Claude's documented Write(path) permission rules do not match file paths.
        ["/usr/bin/env", "-u", "CLAUDECODE", "-u", "CLAUDE_CODE_ENTRYPOINT", "-u", "ANTHROPIC_API_KEY", "-u", "ANTHROPIC_AUTH_TOKEN", "-u", "CLAUDE_CODE_OAUTH_TOKEN", executable.path, "--safe-mode", "--setting-sources", "", "--tools", "Write", "--permission-mode", "dontAsk",
         "--allowedTools", "Edit(/\(output.path))", "--add-dir", output.deletingLastPathComponent().path,
         "--strict-mcp-config", "--mcp-config", "{\"mcpServers\":{}}"]
    }
    static func session(from text: String, expectedName: String, project: URL) throws -> String {
        guard let data = text.data(using: .utf8), let root = try JSONSerialization.jsonObject(with: data) as? [String: Any], root["ok"] as? Bool == true,
              let body = root["data"] as? [String: Any], let run = body["run"] as? [String: Any], let session = run["session"] as? [String: Any],
              session["agent"] as? String == "claude", session["cwd"] as? String == project.path,
              let name = session["name"] as? String, name.hasPrefix(expectedName + "-"),
              let id = session["session_id"] as? String, id == "claude-" + name,
              id.range(of: "^[A-Za-z0-9._-]+$", options: .regularExpression) != nil else {
            throw DraftFailure("Rally did not confirm the owned Claude session. Check Rally sessions before retrying.")
        }
        return id
    }
    static func workspaceApprovalRequired(_ screen: String) -> Bool {
        screen.contains("Is this a project you created or one you trust?")
    }
    static func authenticationRequired(_ screen: String) -> Bool {
        let lower = screen.lowercased()
        return lower.contains("not logged in") || lower.contains("please run /login") || lower.contains("sign in to claude") || lower.contains("keychain is locked")
    }
    static func captureText(_ text: String) throws -> String {
        guard let data = text.data(using: .utf8), let root = try JSONSerialization.jsonObject(with: data) as? [String: Any], root["ok"] as? Bool == true,
              let body = root["data"] as? [String: Any], let capture = body["capture"] as? [String: Any], let output = capture["output"] as? String else {
            throw DraftFailure("Could not read the owned Claude session. Your draft is retained.")
        }
        return output
    }
    static func stopConfirmed(_ text: String, sessionID: String) -> Bool {
        guard let data = text.data(using: .utf8), let root = try? JSONSerialization.jsonObject(with: data) as? [String: Any], root["ok"] as? Bool == true,
              let body = root["data"] as? [String: Any], let stop = body["stop"] as? [String: Any], stop["action"] as? String == "stop", stop["mode"] as? String == "stop",
              let commands = stop["commands"] as? [[String]], !commands.isEmpty,
              let session = stop["session"] as? [String: Any], session["session_id"] as? String == sessionID,
              stop["output"] == nil || stop["output"] is NSNull else { return false }
        return true
    }
    private func retainRecovery(_ reason: String) {
        cleanupFailed = true
        let record: [String: Any] = ["sessionID": sessionID ?? "", "sessionName": sessionName, "project": project.path, "directory": directory.path, "rally": rally.path, "reason": reason]
        if let data = try? JSONSerialization.data(withJSONObject: record, options: [.sortedKeys]) {
            let file = directory.appendingPathComponent("keep-for-rally-recovery")
            try? data.write(to: file, options: .atomic)
            try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: file.path)
        }
    }
    func generate(executable: URL, prompt: String, kind: StudioDraftKind, timeout: TimeInterval = 240) async throws -> String {
        let output = directory.appendingPathComponent("claude-draft.json")
        let name = "spectra-draft-" + UUID().uuidString.lowercased()
        sessionName = name
        let command = try String(decoding: JSONSerialization.data(withJSONObject: Self.claudeCommand(executable: executable, output: output)), as: UTF8.self)
        let args = ["run", "claude", "--name", name, "--shared", "--no-worktree", "--command-json", command, "--json"]
        do {
            try Task.checkCancellation()
            let planned = try await DraftProcess().run(executable: rally, arguments: args + ["--dry-run"], input: "", directory: project, environment: environment, timeout: 15)
            guard planned.status == 0 else { throw DraftFailure("Rally could not prepare this project or backend. No Claude session was started.") }
            do { _ = try Self.session(from: planned.output, expectedName: name, project: project) }
            catch { throw DraftFailure("Rally needs the supported repository root. Select that project folder before retrying; no Claude session was started.") }
            try Task.checkCancellation()
            // Finish the bounded launch even on cancellation so we can obtain and
            // stop the exact owned session, instead of abandoning a created pane.
            let rally = self.rally, project = self.project, env = environment
            launchAttempted = true
            let launched = try await Task.detached {
                try await DraftProcess().run(executable: rally, arguments: args, input: "", directory: project, environment: env, timeout: 15)
            }.value
            guard launched.status == 0 else { throw DraftFailure("Rally could not start Claude. Check the configured Rally backend; your draft is retained.") }
            sessionID = try Self.session(from: launched.output, expectedName: name, project: project)
            sessionWasConfirmed = true
            try Task.checkCancellation()
            guard let id = sessionID else { throw DraftFailure("No owned Claude session.") }
            let deadline = Date().addingTimeInterval(timeout)
            var injected = false
            var nextCapture = Date.distantPast
            while Date() < deadline {
                try Task.checkCancellation()
                if injected, let values = try? output.resourceValues(forKeys: [.isRegularFileKey, .isSymbolicLinkKey, .fileSizeKey]), values.isRegularFile == true, values.isSymbolicLink != true {
                    guard (values.fileSize ?? 0) <= 128 * 1024 else { throw DraftFailure("Claude returned an oversized draft.") }
                    if let text = try? String(contentsOf: output, encoding: .utf8), (try? StudioDraft.parse(text, expected: kind)) != nil {
                        guard await stop() else { throw DraftFailure("Draft received, but Rally could not confirm session cleanup. Close the owned Claude session before retrying.") }
                        return text
                    }
                }
                if Date() >= nextCapture {
                    let captured = try await DraftProcess().run(executable: rally, arguments: ["capture", id, "--lines", "60", "--json"], input: "", directory: project, environment: env, timeout: 8)
                    guard captured.status == 0 else { throw DraftFailure("The Claude session is unavailable. Your draft is retained.") }
                    let screen = try Self.captureText(captured.output)
                    if Self.authenticationRequired(screen) { authenticationStopped = true; throw DraftFailure("Claude requested authentication or a Keychain unlock. This path stopped. Complete sign-in yourself before retrying.") }
                    needsAttention = Self.workspaceApprovalRequired(screen)
                    status = needsAttention ? "Approve this workspace in Claude, then return here." : injected ? "Claude is drafting through Rally…" : "Waiting for Claude to be ready…"
                    let ready = screen.contains("Claude Code") && screen.contains("❯") && !screen.contains("Accessing workspace:")
                    if ready && !needsAttention && !injected {
                        let request = prompt + "\nUse your Write tool to save exactly the requested JSON to this result path: " + output.path + ". Do not write any other file. The parent app validates and applies the draft; do not edit project files."
                        let delivered = try await DraftProcess().run(executable: rally, arguments: ["inject", id, "--tool", "spectra:studio", "--intent", "request", "--responsibility", "planner", "--text", request, "--json"], input: "", directory: project, environment: env, timeout: 10)
                        guard delivered.status == 0 else { throw DraftFailure("Rally could not deliver the draft request. Your existing draft is retained.") }
                        // Delivery is not completion; only the fresh validated result file completes this request.
                        injected = true
                    }
                    nextCapture = Date().addingTimeInterval(3)
                }
                try await Task.sleep(for: .milliseconds(300))
            }
            throw DraftFailure(needsAttention ? "Claude needs workspace approval. No draft was applied." : "Claude did not return a valid draft before the timeout. Your existing draft is retained.")
        } catch {
            _ = await stop()
            throw error
        }
    }
    func closeOwnedSession() async -> Bool { await stop(allowRetry: true) }
    @discardableResult private func stop(allowRetry: Bool = false) async -> Bool {
        if stopAttempted && cleanupFailed && !allowRetry { return false }
        stopAttempted = true
        guard let id = sessionID else {
            if launchAttempted && !sessionWasConfirmed { retainRecovery("Launch outcome was not confirmed. Inspect Rally sessions for this unique session name.") }
            return !cleanupFailed
        }
        let rally = self.rally, project = self.project, env = environment
        let result = await Task.detached {
            try? await DraftProcess().run(executable: rally, arguments: ["stop", id, "--json"], input: "", directory: project, environment: env, timeout: 10)
        }.value
        let success = result.map { $0.status == 0 && Self.stopConfirmed($0.output, sessionID: id) } ?? false
        cleanupFailed = !success
        if success { sessionID = nil; needsAttention = false }
        else { retainRecovery("Backend shutdown was not confirmed. Registration-only closure does not prove the agent stopped.") }
        return success
    }
    var recoveryFile: URL { directory.appendingPathComponent("keep-for-rally-recovery") }
    func revealRecovery() { NSWorkspace.shared.activateFileViewerSelecting([recoveryFile]) }
    func retainForOwnerRecovery(in recoveryDirectory: URL? = nil) throws -> URL {
        guard cleanupFailed else { throw DraftFailure("No unresolved Claude session.") }
        let folder = recoveryDirectory ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Spectra/RallyRecovery", isDirectory: true)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        let record: [String: Any] = ["sessionID": sessionID ?? "", "sessionName": sessionName, "project": project.path,
            "directory": directory.path, "rally": rally.path, "ownerAcknowledged": true, "shutdownConfirmed": false]
        let file = folder.appendingPathComponent(sessionName + ".json")
        try JSONSerialization.data(withJSONObject: record, options: [.sortedKeys]).write(to: file, options: .atomic)
        try FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: file.path)
        return file
    }
    func openSession() {
        guard let id = sessionID else { status = "Inspect Rally sessions for \(sessionName). Recovery details: \(directory.path)"; return }
        let file = directory.appendingPathComponent("Continue in Claude.command")
        let quote: (String) -> String = { "'" + $0.replacingOccurrences(of: "'", with: "'\\''") + "'" }
        let script = "#!/bin/zsh\nexec " + quote(rally.path) + " attach " + quote(id) + "\n"
        do {
            try Data(script.utf8).write(to: file, options: .atomic)
            try FileManager.default.setAttributes([.posixPermissions: 0o700], ofItemAtPath: file.path)
            NSWorkspace.shared.open(file)
        } catch { status = "Open the owned session using rally attach \(id)." }
    }
}
