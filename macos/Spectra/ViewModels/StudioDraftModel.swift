import Foundation
import Observation

@MainActor @Observable final class StudioDraftModel {
    var kind: StudioDraftKind = .concepts
    var direction = ""
    var response = ""
    var message: String?
    private(set) var isRunning = false
    private(set) var signedIn = false
    @ObservationIgnored private var task: Task<Void, Never>?
    @ObservationIgnored private var runner: DraftProcess?

    static func executable(home: URL = FileManager.default.homeDirectoryForCurrentUser) -> URL? {
        let paths = [home.appendingPathComponent(".local/bin/codex").path, "/opt/homebrew/bin/codex", "/usr/local/bin/codex", "/Applications/Codex.app/Contents/Resources/codex"]
        return paths.first(where: { FileManager.default.isExecutableFile(atPath: $0) }).map { URL(fileURLWithPath: $0) }
    }
    static var environment: [String: String] {
        // Explicit allowlist: do not inherit provider keys, agent IDs, shell startup
        // hooks, cloud overrides, or loader injection into the child CLI.
        let source = ProcessInfo.processInfo.environment
        var env: [String: String] = [:]
        for key in ["HOME", "USER", "LOGNAME", "TMPDIR", "LANG", "LC_ALL"] { env[key] = source[key] }
        let home = FileManager.default.homeDirectoryForCurrentUser
        var paths = [home.appendingPathComponent(".local/bin").path, "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin", "/usr/sbin", "/sbin"]
        let nvm = home.appendingPathComponent(".nvm/versions/node")
        if let versions = try? FileManager.default.contentsOfDirectory(at: nvm, includingPropertiesForKeys: nil) {
            paths += versions.sorted { $0.lastPathComponent.compare($1.lastPathComponent, options: .numeric) == .orderedDescending }.map { $0.appendingPathComponent("bin").path }
        }
        env["PATH"] = paths.joined(separator: ":")
        return env
    }
    static let authArguments = ["-c", "cli_auth_credentials_store=\"file\"", "-c", "forced_login_method=\"chatgpt\"", "login", "status"]
    static func generateArguments(output: URL) -> [String] {
        ["--no-daemon", "-a", "never", "exec", "--ignore-user-config", "--ignore-rules", "--ephemeral", "--skip-git-repo-check", "--sandbox", "read-only",
         "-c", "forced_login_method=\"chatgpt\"", "-c", "cli_auth_credentials_store=\"file\"",
         "-c", "features.shell_tool=false", "-c", "features.unified_exec=false", "-c", "features.multi_agent=false", "-c", "features.hooks=false",
         "-c", "features.apps=false", "-c", "features.plugins=false", "-c", "features.image_generation=false", "-c", "features.view_image=false", "-c", "features.shell_snapshot=false",
         "-c", "project_doc_max_bytes=0", "-c", "web_search=\"disabled\"", "--color", "never", "--output-last-message", output.path, "-"]
    }
    func cancel() { runner?.cancel(); task?.cancel() }
    func clear() { response = ""; message = nil }
    func checkSignIn() {
        start { executable, runner, directory in
            let result = try await runner.run(executable: executable, arguments: Self.authArguments, input: "", directory: directory, environment: Self.environment, timeout: 15)
            self.signedIn = result.status == 0 && (result.output + result.error).lowercased().contains("chatgpt")
            self.message = self.signedIn ? "ChatGPT sign-in detected. Your Codex plan limits apply." : "Sign in with ChatGPT using codex login in Terminal, then check again. No API billing fallback is used."
        }
    }
    func generate(prompt: String) {
        start { executable, runner, directory in
            let output = directory.appendingPathComponent("draft.json")
            let result = try await runner.run(executable: executable, arguments: Self.generateArguments(output: output), input: prompt, directory: directory, environment: Self.environment)
            try Task.checkCancellation()
            guard result.status == 0 else { throw DraftFailure("Codex could not finish. Check ChatGPT sign-in, plan limits and network access in Terminal, then retry. Your existing draft is retained.") }
            guard let size = try output.resourceValues(forKeys: [.fileSizeKey]).fileSize, size <= 128 * 1024 else { throw DraftFailure("Codex returned an oversized draft.") }
            let text = try String(contentsOf: output, encoding: .utf8)
            _ = try StudioDraft.parse(text, expected: self.kind)
            self.response = text
            self.message = "Draft ready. Review the facts and wording, then apply it to the editor."
        }
    }
    private func start(_ operation: @escaping @MainActor (URL, DraftProcess, URL) async throws -> Void) {
        guard !isRunning else { return }
        guard let executable = Self.executable() else { message = "Codex CLI is not installed in a supported location. Install it, sign in with ChatGPT, then try again."; return }
        isRunning = true; message = nil
        let process = DraftProcess(); runner = process
        task = Task {
            let directory = FileManager.default.temporaryDirectory.appendingPathComponent("spectra-draft-\(UUID().uuidString)")
            defer { try? FileManager.default.removeItem(at: directory); isRunning = false; runner = nil; task = nil }
            do {
                try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
                try await operation(executable, process, directory)
            } catch is CancellationError { message = "Generation cancelled. Your existing draft is retained." }
            catch { message = (error as? DraftFailure)?.message ?? "The draft could not be completed. Check your CLI setup and try again." }
        }
    }
}
