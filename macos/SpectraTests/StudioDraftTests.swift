import XCTest
@testable import Spectra

final class StudioDraftTests: XCTestCase {
    private func response(_ kind: String = "concepts", markdown: String = "Three possible routes") throws -> String {
        let object: [String: Any] = ["kind": kind, "title": "Launch", "fields": [:], "markdown": markdown, "beats": []]
        return String(decoding: try JSONSerialization.data(withJSONObject: object), as: UTF8.self)
    }
    func testValidDraftAndFencedHandoff() throws {
        let text = try response()
        XCTAssertEqual(try StudioDraft.parse(text, expected: .concepts).markdown, "Three possible routes")
        XCTAssertEqual(try StudioDraft.parse("```json\n" + text + "\n```", expected: .concepts).kind, .concepts)
    }
    func testWrongKindEmptyDocumentAndOversizedDraftReject() throws {
        XCTAssertThrowsError(try StudioDraft.parse(response(), expected: .script))
        XCTAssertThrowsError(try StudioDraft.parse(response(markdown: " "), expected: .concepts))
        XCTAssertThrowsError(try StudioDraft.parse(String(repeating: "x", count: 131073), expected: .concepts))
        XCTAssertThrowsError(try StudioDraft.parse("Not JSON", expected: .brief))
    }
    func testBriefRequiresCompleteFieldSet() throws {
        var object: [String: Any] = ["kind": "brief", "title": "Brief", "fields": Dictionary(uniqueKeysWithValues: StudioDraft.briefKeys.map { ($0, "Filled") }), "markdown": "", "beats": []]
        func encode() throws -> String { String(decoding: try JSONSerialization.data(withJSONObject: object), as: UTF8.self) }
        XCTAssertEqual(try StudioDraft.parse(encode(), expected: .brief).fields.count, 8)
        object["fields"] = ["product": "Only one"]
        XCTAssertThrowsError(try StudioDraft.parse(encode(), expected: .brief))
    }
    func testStoryBeatsNeedMessagesAndBoundedFields() throws {
        var object: [String: Any] = ["kind": "storyboard", "title": "Story", "fields": [:], "markdown": "", "beats": [["role": "Hook", "time": "0–5s", "message": "Show the product", "description": "App UI", "purpose": "Orient"]]]
        func encode() throws -> String { String(decoding: try JSONSerialization.data(withJSONObject: object), as: UTF8.self) }
        XCTAssertEqual(try StudioDraft.parse(encode(), expected: .storyboard).beats.count, 1)
        object["beats"] = [["role": "Hook", "time": "", "message": " ", "description": "", "purpose": ""]]
        XCTAssertThrowsError(try StudioDraft.parse(encode(), expected: .storyboard))
    }
    @MainActor func testPromptUsesUnsavedBriefAndBoundsContext() throws {
        var brief = StudioBrief(); brief.product = "Draft product"
        let prompt = try StudioDraft.prompt(kind: .concepts, direction: "Explain voice capture", brief: brief, document: "Existing draft")
        XCTAssertTrue(prompt.contains("Draft product")); XCTAssertTrue(prompt.contains("Existing draft")); XCTAssertTrue(prompt.contains("Never invent"))
        XCTAssertThrowsError(try StudioDraft.prompt(kind: .concepts, direction: "", brief: brief, document: String(repeating: "x", count: 50000)))
    }
    @MainActor func testCodexUsesSubscriptionAndDisablesAgentSideEffects() {
        let args = StudioDraftModel.generateArguments(output: URL(fileURLWithPath: "/tmp/draft.json"))
        for value in ["--ignore-user-config", "--ignore-rules", "read-only", "forced_login_method=\"chatgpt\"", "cli_auth_credentials_store=\"file\"", "features.shell_tool=false", "features.plugins=false", "features.apps=false", "features.hooks=false"] { XCTAssertTrue(args.contains(value), value) }
        XCTAssertFalse(args.contains("--dangerously-bypass-approvals-and-sandbox"))
        let env = StudioDraftModel.environment
        for key in ["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "CODEX_API_KEY", "CLAUDE_CODE_OAUTH_TOKEN", "CODEX_THREAD_ID", "NODE_OPTIONS", "DYLD_INSERT_LIBRARIES"] { XCTAssertNil(env[key]) }
    }
    func testConnectionStatusDoesNotConfuseFailuresOrAPIAuthWithSubscription() {
        XCTAssertEqual(StudioConnection.codex(status: 0, output: "Logged in using ChatGPT"), .signedIn)
        XCTAssertEqual(StudioConnection.codex(status: 1, output: "Not logged in"), .needsConnection)
        XCTAssertEqual(StudioConnection.codex(status: 0, output: "Logged in using an API key"), .needsConnection)
        XCTAssertEqual(StudioConnection.codex(status: 1, output: "Network unavailable"), .unavailable)
        XCTAssertEqual(StudioConnection.codex(status: 0, output: "Unexpected response"), .unavailable)
    }
    @MainActor func testConnectUsesOfficialLoginAndExistingFileStore() {
        XCTAssertEqual(StudioDraftModel.connectArguments.last, "login")
        XCTAssertTrue(StudioDraftModel.connectArguments.contains("cli_auth_credentials_store=\"file\""))
        XCTAssertTrue(StudioDraftModel.connectArguments.contains("forced_login_method=\"chatgpt\""))
        XCTAssertEqual(StudioAIProvider.allCases.count, 3)
    }
    func testCaptureHandoffCarriesAudioScopeAndLiteralStepsWithoutExecuting() throws {
        let text = try StudioCaptureRequest.make(target: "Example $(literal)", instructions: "Show settings", project: "/tmp/project", campaign: "/tmp/project/campaign", microphone: true, appAudio: false)
        XCTAssertTrue(text.contains("Example $(literal)"))
        XCTAssertTrue(text.contains("microphoneRequested")); XCTAssertTrue(text.contains("/tmp/project"))
        XCTAssertTrue(text.contains("one action owner")); XCTAssertTrue(text.contains("Do not access Keychain"))
        XCTAssertThrowsError(try StudioCaptureRequest.make(target: " ", instructions: "", microphone: false, appAudio: false))
        XCTAssertThrowsError(try StudioCaptureRequest.make(target: "App", instructions: String(repeating: "x", count: 50000), microphone: false, appAudio: false))
    }
    func testProcessReceivesPromptThroughStdin() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: directory) }
        let result = try await DraftProcess().run(executable: URL(fileURLWithPath: "/bin/cat"), arguments: [], input: "User text $(literal) `literal`", directory: directory, environment: [:])
        XCTAssertEqual(result.status, 0); XCTAssertEqual(result.output, "User text $(literal) `literal`")
    }
    func testCancellationStopsOwnedProcess() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: directory) }
        let runner = DraftProcess()
        let task = Task { try await runner.run(executable: URL(fileURLWithPath: "/bin/sleep"), arguments: ["10"], input: "", directory: directory, environment: [:]) }
        try await Task.sleep(for: .milliseconds(100)); runner.cancel()
        do { _ = try await task.value; XCTFail("Cancellation should throw") } catch is CancellationError { } catch { XCTFail("Unexpected error: \(error)") }
    }
    @MainActor func testLiveCodexSubscriptionDraftWhenExplicitlyEnabled() async throws {
        guard ProcessInfo.processInfo.environment["SPECTRA_LIVE_CODEX_TEST"] == "1" else { throw XCTSkip("Opt-in live subscription smoke") }
        let model = StudioDraftModel()
        var brief = StudioBrief(); brief.product = "Example note-taking app"; brief.audience = "Writers"
        model.kind = .concepts
        model.generate(prompt: try StudioDraft.prompt(kind: .concepts, direction: "Three concise ideas. Treat all product claims as assumptions.", brief: brief, document: ""))
        while model.isRunning { try await Task.sleep(for: .milliseconds(200)) }
        XCTAssertFalse(model.response.isEmpty, model.message ?? "No draft")
        if !model.response.isEmpty { XCTAssertEqual(try StudioDraft.parse(model.response, expected: .concepts).kind, .concepts) }
    }
}
