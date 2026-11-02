import Foundation
import Observation

enum StudioAIProvider: String, CaseIterable, Identifiable {
    case codex, claude, cursor
    var id: String { rawValue }
    var title: String { switch self { case .codex: "Codex"; case .claude: "Claude"; case .cursor: "Cursor" } }
    var bundleID: String { switch self {
        case .codex: "com.openai.codex"
        case .claude: "com.anthropic.claudefordesktop"
        case .cursor: "com.todesktop.230313mzl4w4u92"
    } }
}

enum StudioConnection: Equatable {
    case unknown, signedIn, needsConnection, unavailable
    static func codex(status: Int32, output: String) -> Self {
        let text = output.lowercased()
        if status == 0 && text.contains("logged in using chatgpt") { return .signedIn }
        if text.contains("not logged in") || text.contains("logged in using an api key") { return .needsConnection }
        return .unavailable
    }
}

@MainActor @Observable final class StudioDraftModel {
    var provider: StudioAIProvider = .codex
    var kind: StudioDraftKind = .concepts
    var direction = ""
    var response = ""
    var message: String?
    enum Activity { case idle, checking, connecting, generating }
    private(set) var activity: Activity = .idle
    private(set) var connection: StudioConnection = .unknown
    var isRunning: Bool { activity != .idle }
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
    static let connectArguments = Array(authArguments.dropLast())
    static func generateArguments(output: URL) -> [String] {
        ["--no-daemon", "-a", "never", "exec", "--ignore-user-config", "--ignore-rules", "--ephemeral", "--skip-git-repo-check", "--sandbox", "read-only",
         "-c", "forced_login_method=\"chatgpt\"", "-c", "cli_auth_credentials_store=\"file\"",
         "-c", "features.shell_tool=false", "-c", "features.unified_exec=false", "-c", "features.multi_agent=false", "-c", "features.hooks=false",
         "-c", "features.apps=false", "-c", "features.plugins=false", "-c", "features.image_generation=false", "-c", "features.view_image=false", "-c", "features.shell_snapshot=false",
         "-c", "project_doc_max_bytes=0", "-c", "web_search=\"disabled\"", "--color", "never", "--output-last-message", output.path, "-"]
    }
    func cancel() { runner?.cancel(); task?.cancel() }
    func clear() { response = ""; message = nil }
    func refreshConnection() {
        start(activity: .checking) { executable, runner, directory in
            try await self.readConnection(executable: executable, runner: runner, directory: directory)
        }
    }
    func connect() {
        start(activity: .connecting) { executable, runner, directory in
            self.message = "Finish signing in with ChatGPT in your browser."
            let result = try await runner.run(executable: executable, arguments: Self.connectArguments, input: "", directory: directory, environment: Self.environment, timeout: 300)
            try Task.checkCancellation()
            guard result.status == 0 else { throw DraftFailure("Connection was not completed. Retry Connect when ready; your draft is retained.") }
            try await self.readConnection(executable: executable, runner: runner, directory: directory)
        }
    }
    private func readConnection(executable: URL, runner: DraftProcess, directory: URL) async throws {
        let result = try await runner.run(executable: executable, arguments: Self.authArguments, input: "", directory: directory, environment: Self.environment, timeout: 15)
        try Task.checkCancellation()
        connection = StudioConnection.codex(status: result.status, output: result.output + result.error)
        switch connection {
        case .signedIn: message = nil
        case .needsConnection: message = "Connect your ChatGPT account to generate here."
        default: message = "Could not verify Codex sign-in. Retry the connection check."
        }
    }
    func generate(prompt: String) {
        start(activity: .generating) { executable, runner, directory in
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
    private func start(activity: Activity, _ operation: @escaping @MainActor (URL, DraftProcess, URL) async throws -> Void) {
        guard !isRunning else { return }
        guard let executable = Self.executable() else { connection = .unavailable; message = "Install Codex CLI to connect your ChatGPT account."; return }
        self.activity = activity; message = nil
        let process = DraftProcess(); runner = process
        task = Task {
            let directory = FileManager.default.temporaryDirectory.appendingPathComponent("spectra-draft-\(UUID().uuidString)")
            defer { try? FileManager.default.removeItem(at: directory); self.activity = .idle; runner = nil; task = nil }
            do {
                try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
                try await operation(executable, process, directory)
            } catch is CancellationError { if activity != .generating { connection = .unknown }; message = "Cancelled. Your existing draft is retained." }
            catch { if activity != .generating { connection = .unavailable }; message = (error as? DraftFailure)?.message ?? "The request could not be completed. Check your CLI setup and try again." }
        }
    }
}
