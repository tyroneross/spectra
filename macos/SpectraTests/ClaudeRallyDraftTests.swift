import XCTest
@testable import Spectra

@MainActor final class ClaudeRallyDraftTests: XCTestCase {
    func testExistingClaudeLoginAndFailuresAreDistinct() {
        XCTAssertEqual(StudioConnection.claude(status: 0, output: "{\"loggedIn\":true,\"authMethod\":\"claude.ai\"}"), .signedIn)
        XCTAssertEqual(StudioConnection.claude(status: 1, output: "{\"loggedIn\":false}"), .needsConnection)
        XCTAssertEqual(StudioConnection.claude(status: 0, output: "{\"loggedIn\":true,\"authMethod\":\"api_key\"}"), .needsConnection)
        XCTAssertEqual(StudioConnection.claude(status: 0, output: "{\"loggedIn\":true}"), .needsConnection)
        XCTAssertEqual(StudioConnection.claude(status: 1, output: "Unavailable"), .unavailable)
        XCTAssertEqual(StudioConnection.claude(status: 1, output: "{\"loggedIn\":true}"), .unavailable)
    }
    func testClaudeUsesNormalAuthAndNarrowResultPermission() {
        let args = ClaudeRallyDraft.claudeCommand(executable: URL(fileURLWithPath: "/usr/local/bin/claude"), output: URL(fileURLWithPath: "/private/tmp/example/draft.json"))
        XCTAssertTrue(args.contains("--safe-mode")); XCTAssertTrue(args.contains("dontAsk"))
        XCTAssertTrue(args.contains("Edit(//private/tmp/example/draft.json)"))
        XCTAssertTrue(args.contains("Write")); XCTAssertTrue(args.contains("--strict-mcp-config"))
        XCTAssertFalse(args.contains("--bare")); XCTAssertFalse(args.contains("bypassPermissions"))
        XCTAssertFalse(args.contains("--task")); XCTAssertFalse(args.contains("-p"))
    }
    func testOwnedSessionRejectsWrongProjectAgentAndIdentity() throws {
        let project = URL(fileURLWithPath: "/tmp/project")
        func encode(_ agent: String = "claude", cwd: String = "/tmp/project", name: String = "owned-01", id: String = "claude-owned-01") throws -> String {
            let object: [String: Any] = ["ok": true, "data": ["run": ["session": ["agent": agent, "cwd": cwd, "name": name, "session_id": id]]]]
            return String(decoding: try JSONSerialization.data(withJSONObject: object), as: UTF8.self)
        }
        XCTAssertEqual(try ClaudeRallyDraft.session(from: encode(), expectedName: "owned", project: project), "claude-owned-01")
        XCTAssertThrowsError(try ClaudeRallyDraft.session(from: encode("codex"), expectedName: "owned", project: project))
        XCTAssertThrowsError(try ClaudeRallyDraft.session(from: encode(cwd: "/tmp/other"), expectedName: "owned", project: project))
        XCTAssertThrowsError(try ClaudeRallyDraft.session(from: encode(id: "claude-peer-01"), expectedName: "owned", project: project))
    }
    func testAuthenticationAndWorkspaceApprovalAreSeparate() {
        XCTAssertTrue(ClaudeRallyDraft.workspaceApprovalRequired("Is this a project you created or one you trust?"))
        XCTAssertFalse(ClaudeRallyDraft.authenticationRequired("Is this a project you created or one you trust?"))
        XCTAssertTrue(ClaudeRallyDraft.authenticationRequired("Not logged in · Please run /login"))
        XCTAssertTrue(ClaudeRallyDraft.authenticationRequired("Your macOS login keychain is locked"))
    }
    private func fixture(screen: String = "Claude Code\n❯", writesResult: Bool = true, launchFails: Bool = false, stopWarning: Bool = false) throws -> (URL, URL) {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString).resolvingSymlinksInPath()
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
        func json(_ value: Any) throws -> String { String(decoding: try JSONSerialization.data(withJSONObject: value, options: [.fragmentsAllowed, .withoutEscapingSlashes]), as: UTF8.self) }
        let payload = try json(["kind":"concepts", "title":"Actual adapter test", "fields":[:], "markdown":"Three test concepts", "beats":[]] as [String:Any])
        let script = """
        #!/usr/bin/python3
        import json, pathlib, sys
        root = pathlib.Path(\(try json(root.path)))
        command = sys.argv[1]
        if command == 'run':
            name = sys.argv[sys.argv.index('--name')+1] + '-01'
            session = {'agent':'claude', 'cwd':str(root), 'name':name, 'session_id':'claude-'+name}
            (root/'session.json').write_text(json.dumps(session))
            if \(launchFails ? "True" : "False") and '--dry-run' not in sys.argv:
                sys.exit(1)
            print(json.dumps({'ok':True, 'data':{'run':{'session':session}}}))
        elif command == 'capture':
            print(json.dumps({'ok':True, 'data':{'capture':{'output':\(try json(screen))}}}))
        elif command == 'inject':
            if \(writesResult ? "True" : "False"):
                (root/'claude-draft.json').write_text(\(try json(payload)))
            print(json.dumps({'ok':True}))
        elif command == 'stop':
            with (root/'stopped').open('a') as file:
                file.write(sys.argv[2]+'\\n')
            stop = {'action':'stop', 'mode':'stop', 'commands':[['tmux','kill-session']], 'output':None, 'session':{'session_id':sys.argv[2]}}
            if \(stopWarning ? "True" : "False"):
                stop['commands'] = []
                stop['output'] = 'Registration closed; backend was not stopped; retained'
            print(json.dumps({'ok':True, 'data':{'stop':stop}}))
        """
        let executable = root.appendingPathComponent("rally-fixture")
        try Data(script.utf8).write(to: executable)
        try FileManager.default.setAttributes([.posixPermissions:0o700], ofItemAtPath: executable.path)
        return (root, executable)
    }
    func testValidatedResultCompletesAndStopsOwnedSession() async throws {
        let (root, executable) = try fixture(); defer { try? FileManager.default.removeItem(at: root) }
        let transport = ClaudeRallyDraft(rally: executable, directory: root, project: root, environment: [:])
        let text = try await transport.generate(executable: URL(fileURLWithPath: "/unused/claude"), prompt: "Draft", kind: .concepts, timeout: 3)
        XCTAssertEqual(try StudioDraft.parse(text, expected: .concepts).markdown, "Three test concepts")
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("stopped").path))
        XCTAssertNil(transport.sessionID)
    }
    func testAuthRequestStopsWithoutInjectingOrRetrying() async throws {
        let (root, executable) = try fixture(screen: "Not logged in. Please run /login")
        defer { try? FileManager.default.removeItem(at: root) }
        let transport = ClaudeRallyDraft(rally: executable, directory: root, project: root, environment: [:])
        do { _ = try await transport.generate(executable: URL(fileURLWithPath: "/unused/claude"), prompt: "Draft", kind: .concepts, timeout: 3); XCTFail("Must stop") } catch { }
        XCTAssertTrue(transport.authenticationStopped)
        XCTAssertFalse(FileManager.default.fileExists(atPath: root.appendingPathComponent("claude-draft.json").path))
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("stopped").path))
    }
    func testUncertainLaunchRetainsExactRecoveryMetadata() async throws {
        let (root, executable) = try fixture(launchFails: true); defer { try? FileManager.default.removeItem(at: root) }
        let transport = ClaudeRallyDraft(rally: executable, directory: root, project: root, environment: [:])
        do { _ = try await transport.generate(executable: URL(fileURLWithPath: "/unused/claude"), prompt: "Draft", kind: .concepts, timeout: 3); XCTFail("Must fail") } catch { }
        XCTAssertTrue(transport.cleanupFailed)
        let data = try Data(contentsOf: root.appendingPathComponent("keep-for-rally-recovery"))
        let recovery = try XCTUnwrap(JSONSerialization.jsonObject(with: data) as? [String: Any])
        XCTAssertEqual(recovery["sessionName"] as? String, transport.sessionName)
        XCTAssertEqual(recovery["project"] as? String, root.path)
        let retained = try transport.retainForOwnerRecovery(in: root.appendingPathComponent("Recovery"))
        let ownerRecord = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(contentsOf: retained)) as? [String: Any])
        XCTAssertEqual(ownerRecord["shutdownConfirmed"] as? Bool, false)
        XCTAssertEqual(ownerRecord["ownerAcknowledged"] as? Bool, true)
        XCTAssertFalse(FileManager.default.fileExists(atPath: root.appendingPathComponent("claude-draft.json").path))
    }
    func testRegistrationClosureDoesNotCountAsBackendShutdown() async throws {
        let (root, executable) = try fixture(stopWarning: true); defer { try? FileManager.default.removeItem(at: root) }
        let transport = ClaudeRallyDraft(rally: executable, directory: root, project: root, environment: [:])
        do { _ = try await transport.generate(executable: URL(fileURLWithPath: "/unused/claude"), prompt: "Draft", kind: .concepts, timeout: 3); XCTFail("Must retain for recovery") } catch { }
        XCTAssertTrue(transport.cleanupFailed); XCTAssertNotNil(transport.sessionID)
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("keep-for-rally-recovery").path))
        let attempts = try String(contentsOf: root.appendingPathComponent("stopped"), encoding: .utf8).split(separator: "\n")
        XCTAssertEqual(attempts.count, 1)
    }
    func testCancellationStillClosesOwnedSession() async throws {
        let (root, executable) = try fixture(writesResult: false); defer { try? FileManager.default.removeItem(at: root) }
        let transport = ClaudeRallyDraft(rally: executable, directory: root, project: root, environment: [:])
        let task = Task { try await transport.generate(executable: URL(fileURLWithPath: "/unused/claude"), prompt: "Draft", kind: .concepts, timeout: 10) }
        try await Task.sleep(for: .milliseconds(500)); task.cancel()
        do { _ = try await task.value; XCTFail("Must cancel") } catch is CancellationError { } catch { XCTFail("Unexpected \(error)") }
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("stopped").path))
    }
}
