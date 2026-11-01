import XCTest
@testable import Spectra

final class StudioProductionModelTests: XCTestCase {
    func testRenderDirectoryRejectsSymlinkEscapeWithoutWritingOutsideCampaign() throws {
        let fm = FileManager.default
        let root = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let campaign = root.appendingPathComponent("campaign", isDirectory: true)
        let outside = root.appendingPathComponent("outside", isDirectory: true)
        try fm.createDirectory(at: campaign, withIntermediateDirectories: true)
        try fm.createDirectory(at: outside, withIntermediateDirectories: true)
        defer { try? fm.removeItem(at: root) }
        let link = campaign.appendingPathComponent("renders")
        try fm.createSymbolicLink(at: link, withDestinationURL: outside)
        XCTAssertThrowsError(try StudioProductionModel.prepareRenderDirectory(campaignDirectory: campaign))
        XCTAssertTrue(try fm.contentsOfDirectory(atPath: outside.path).isEmpty)
        // A normal campaign creates only its renders directory; the daemon
        // retains exclusive ownership of the fresh job directory itself.
        try fm.removeItem(at: link)
        let renders = try StudioProductionModel.prepareRenderDirectory(campaignDirectory: campaign)
        XCTAssertEqual(renders.deletingLastPathComponent(), campaign.resolvingSymlinksInPath())
        XCTAssertTrue(try fm.contentsOfDirectory(atPath: renders.path).isEmpty)
    }

    func testSameCampaignSlugUsesDistinctProjectScopeForFindAndExport() throws {
        let first = StudioProductionModel.libraryFilters(feature: "launch", projectScope: "project-a-hash")
        let second = StudioProductionModel.libraryFilters(feature: "launch", projectScope: "project-b-hash")
        // Both operations consume this exact filter dictionary. The canonical
        // feature stays unchanged, while tagsAll requires the project tag too.
        XCTAssertEqual(first["feature"] as? String, "launch")
        XCTAssertEqual(second["feature"] as? String, "launch")
        XCTAssertEqual(first["tagsAll"] as? [String], ["campaign", "project:project-a-hash"])
        XCTAssertEqual(second["tagsAll"] as? [String], ["campaign", "project:project-b-hash"])
        XCTAssertEqual(first["tagsAll"] as? [String], StudioProductionModel.libraryTags(projectScope: "project-a-hash"))
        let wire = try JSONSerialization.data(withJSONObject: first)
        let decoded = try JSONSerialization.jsonObject(with: wire) as? [String: Any]
        XCTAssertEqual(decoded?["tagsAll"] as? [String], ["campaign", "project:project-a-hash"])
    }

    func testScreenshotSoftErrorIsNotAFile() {
        XCTAssertThrowsError(try StudioProductionModel.decodeScreenshot(Data(#"{"error":"No visible window"}"#.utf8)))
        XCTAssertThrowsError(try StudioProductionModel.decodeScreenshot(Data(#"{}"#.utf8)))
        XCTAssertThrowsError(try StudioProductionModel.decodeScreenshot(Data(#"{"path":"relative.png"}"#.utf8)))
        XCTAssertEqual(try StudioProductionModel.decodeScreenshot(Data(#"{"path":"/tmp/capture.png","format":"png","cleanApplied":false}"#.utf8)).path, "/tmp/capture.png")
    }

    func testLibraryAddRequiresSavedPathAndMatchingID() throws {
        let valid = Data(#"{"added":"cap_a","path":"/tmp/original.mp4","entry":{"id":"cap_a","title":"A take","type":"video"}}"#.utf8)
        let capture = try StudioProductionModel.decodeAddedCapture(valid)
        XCTAssertEqual(capture.id, "cap_a")
        XCTAssertEqual(capture.title, "A take")
        XCTAssertEqual(capture.url.path, "/tmp/original.mp4")
        XCTAssertThrowsError(try StudioProductionModel.decodeAddedCapture(Data(#"{"added":"cap_a","entry":{"id":"cap_a"}}"#.utf8)))
        XCTAssertThrowsError(try StudioProductionModel.decodeAddedCapture(Data(#"{"added":"cap_a","path":"/tmp/a.png","entry":{"id":"cap_b"}}"#.utf8)))
    }

    func testLibraryFindMissingMediaIsNotExposedAsAFile() throws {
        let entries = try StudioProductionModel.decodeLibrary(Data(#"{"count":1,"captures":[{"id":"cap_a","title":"Gone","type":"video","created_at":"2026-11-01T00:00:00Z"}]}"#.utf8))
        let empty = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        XCTAssertTrue(try StudioProductionModel.resolveLibrary(entries, directory: empty).isEmpty)
        XCTAssertThrowsError(try StudioProductionModel.decodeLibrary(Data(#"{}"#.utf8)))
    }

    func testLibraryResolvesOnlyRealReadableMedia() throws {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let captureFolder = root.appendingPathComponent("cap_a")
        try FileManager.default.createDirectory(at: captureFolder, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: root) }
        let actual = captureFolder.appendingPathComponent("original.png")
        try Data([0x89, 0x50]).write(to: actual)
        let entries = try StudioProductionModel.decodeLibrary(Data(#"{"captures":[{"id":"cap_a","title":"Real"},{"id":"cap_missing"}]}"#.utf8))
        let captures = try StudioProductionModel.resolveLibrary(entries, directory: root)
        XCTAssertEqual(captures.count, 1)
        XCTAssertEqual(captures.first?.url.resolvingSymlinksInPath(), actual.resolvingSymlinksInPath())
    }

    func testRenderCompletionNeedsActualOutputPathInResponse() throws {
        let running = try StudioProductionModel.decodeRenderStatus(Data(#"{"status":"running","outDir":"/tmp/render","completedScenes":1,"totalScenes":3}"#.utf8))
        XCTAssertEqual(running.status, "running")
        XCTAssertThrowsError(try StudioProductionModel.decodeRenderStatus(Data(#"{"status":"completed","outDir":"/tmp/render","completedScenes":3,"totalScenes":3}"#.utf8)))
        XCTAssertThrowsError(try StudioProductionModel.decodeRenderStatus(Data(#"{"status":"running","outDir":"/tmp/render","completedScenes":4,"totalScenes":3}"#.utf8)))
        let completed = try StudioProductionModel.decodeRenderStatus(Data(#"{"status":"completed","outDir":"/tmp/render","completedScenes":3,"totalScenes":3,"result":{"outPath":"/tmp/render/master.mp4"}}"#.utf8))
        XCTAssertEqual(completed.result?.outPath, "/tmp/render/master.mp4")
    }

    func testFailedAndInterruptedRenderPreserveDaemonReason() throws {
        for state in ["failed", "interrupted"] {
            let json = "{\"status\":\"\(state)\",\"outDir\":\"/tmp/render\",\"completedScenes\":1,\"totalScenes\":3,\"error\":\"Renderer owner stopped\"}"
            let status = try StudioProductionModel.decodeRenderStatus(Data(json.utf8))
            XCTAssertEqual(status.status, state)
            XCTAssertEqual(status.error, "Renderer owner stopped")
        }
    }

    @MainActor func testMissingImportFailsBeforeRPC() async {
        let model = StudioProductionModel(client: DaemonClient(socketPath: "/tmp/spectra-no-socket-\(UUID().uuidString)", timeout: 0.01))
        await model.importMedia(URL(fileURLWithPath: "/tmp/spectra-no-file-\(UUID().uuidString).mp4"), feature: "campaign-a")
        XCTAssertTrue(model.errorMessage?.contains("missing or unreadable") == true)
        XCTAssertTrue(model.captures.isEmpty)
        XCTAssertNil(model.statusMessage)
        XCTAssertFalse(model.isBusy)
    }

    @MainActor func testOfflineLibraryReportsError() async {
        let model = StudioProductionModel(client: DaemonClient(socketPath: "/tmp/spectra-no-socket-\(UUID().uuidString)", timeout: 0.01))
        await model.loadLibrary(feature: "campaign-a")
        XCTAssertNotNil(model.errorMessage)
        XCTAssertNil(model.statusMessage)
        XCTAssertFalse(model.isBusy)
    }
}
