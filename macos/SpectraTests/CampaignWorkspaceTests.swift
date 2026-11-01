import XCTest
@testable import Spectra

final class CampaignWorkspaceTests: XCTestCase {
    private func temporaryProject() throws -> URL {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("spectra-workspace-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        addTeardownBlock { try? FileManager.default.removeItem(at: url) }
        return url
    }

    @MainActor func testCreateReloadAndCanonicalManifest() throws {
        let root = try temporaryProject()
        let workspace = CampaignWorkspace()
        try workspace.openProject(root)
        XCTAssertTrue(workspace.campaigns.isEmpty)
        let campaign = try workspace.createCampaign(title: "Launch Demo")
        XCTAssertEqual(campaign.directory.lastPathComponent, "launch-demo")
        let manifestURL = campaign.directory.appendingPathComponent("manifest.json")
        var manifest = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(contentsOf: manifestURL)) as? [String: Any])
        XCTAssertEqual(manifest["campaign_id"] as? String, "launch-demo")
        XCTAssertEqual(manifest["state"] as? String, "DEFINE")
        XCTAssertEqual(manifest["mode"] as? String, "plan")
        XCTAssertNotNil(manifest["selected_concept_id"] as? NSNull)
        XCTAssertNotNil(manifest["artifacts"] as? [String: Any])
        XCTAssertEqual(manifest["repair_count"] as? Int, 0)
        manifest["agent_extension"] = ["keep": true]
        try JSONSerialization.data(withJSONObject: manifest).write(to: manifestURL)
        let manifestBefore = try Data(contentsOf: manifestURL)
        workspace.brief.product = "Spectra"
        workspace.brief.audience = "Founders"
        try workspace.saveBrief()
        XCTAssertEqual(try Data(contentsOf: manifestURL), manifestBefore, "Native saves must not modify agent state or unknown manifest data.")
        let reopened = CampaignWorkspace()
        try reopened.openProject(root)
        XCTAssertEqual(reopened.selected?.title, "Launch Demo")
        XCTAssertEqual(reopened.brief.product, "Spectra")
        XCTAssertEqual(reopened.brief.audience, "Founders")
        XCTAssertEqual(reopened.brief.missingFields.count, 6)
        XCTAssertThrowsError(try reopened.createCampaign(title: "Launch Demo"))
        XCTAssertEqual(try Data(contentsOf: manifestURL), manifestBefore)
    }

    @MainActor func testBriefPreservesUneditedSectionsAndRejectsExternalEdit() throws {
        let workspace = CampaignWorkspace()
        try workspace.openProject(temporaryProject())
        let campaign = try workspace.createCampaign(title: "Brief")
        let url = campaign.directory.appendingPathComponent("creative-brief.md")
        let original = "# My custom brief\n\nProvenance remains here.\n\n## Product\nOld product\n\n## Notes\nCustom **Markdown** and evidence.\n\n## Audience\nFounders\n"
        try original.write(to: url, atomically: true, encoding: .utf8)
        try workspace.select(campaign)
        workspace.brief.product = "New product"
        try workspace.saveBrief()
        let saved = try String(contentsOf: url)
        XCTAssertTrue(saved.contains("Provenance remains here."))
        XCTAssertTrue(saved.contains("## Notes\nCustom **Markdown** and evidence.\n\n## Audience\nFounders\n"))
        workspace.brief.product = "Unsaved local draft"
        try "External document".write(to: url, atomically: true, encoding: .utf8)
        XCTAssertThrowsError(try workspace.saveBrief())
        XCTAssertEqual(workspace.brief.product, "Unsaved local draft")
        XCTAssertEqual(try String(contentsOf: url), "External document")
    }

    @MainActor func testArtifactsRequireLoadedRevisionAndRejectTraversalAndSymlinks() throws {
        let workspace = CampaignWorkspace()
        let root = try temporaryProject()
        try workspace.openProject(root)
        let campaign = try workspace.createCampaign(title: "Paths")
        XCTAssertThrowsError(try workspace.artifactURL(name: "../../secret"))
        XCTAssertThrowsError(try workspace.artifactURL(name: "manifest.json"))
        XCTAssertThrowsError(try workspace.saveArtifact(name: "concepts.md", text: "Without reading"))
        XCTAssertEqual(try workspace.loadArtifact(name: "concepts.md"), "")
        try workspace.saveArtifact(name: "concepts.md", text: "Three routes")
        XCTAssertEqual(try workspace.loadArtifact(name: "concepts.md"), "Three routes")
        let outside = root.appendingPathComponent("outside.md")
        try "Do not overwrite".write(to: outside, atomically: true, encoding: .utf8)
        let linked = campaign.directory.appendingPathComponent("audit.md")
        try FileManager.default.createSymbolicLink(at: linked, withDestinationURL: outside)
        XCTAssertThrowsError(try workspace.loadArtifact(name: "audit.md"))
        XCTAssertThrowsError(try workspace.saveArtifact(name: "audit.md", text: "Changed"))
        XCTAssertEqual(try String(contentsOf: outside), "Do not overwrite")
        let second = CampaignWorkspace()
        let external = try temporaryProject()
        try FileManager.default.createDirectory(at: external.appendingPathComponent("campaigns"), withIntermediateDirectories: true)
        try FileManager.default.removeItem(at: root.appendingPathComponent(".spectra"))
        try FileManager.default.createSymbolicLink(at: root.appendingPathComponent(".spectra"), withDestinationURL: external)
        XCTAssertThrowsError(try second.openProject(root))
    }

    @MainActor func testNarrativeOpenIsReadOnlyAndUnknownDataSurvives() throws {
        let workspace = CampaignWorkspace()
        try workspace.openProject(temporaryProject())
        let campaign = try workspace.createCampaign(title: "Story")
        var narrative = try workspace.loadNarrative()
        XCTAssertFalse(workspace.artifactExists(name: "narrative.json"))
        narrative.title = "Show the result"
        narrative.beats = [StudioBeat(id: "proof", role: "Proof", time: "0:00–0:03", message: "One workflow", description: "App capture", purpose: "Demonstrate")]
        try workspace.saveNarrative(narrative)
        let jsonURL = campaign.directory.appendingPathComponent("narrative.json")
        var document = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(contentsOf: jsonURL)) as? [String: Any])
        document["host_extension"] = ["source": "preserved"]
        var beats = try XCTUnwrap(document["beats"] as? [[String: Any]])
        beats[0]["claim_id"] = "C-01"
        document["beats"] = beats
        try JSONSerialization.data(withJSONObject: document).write(to: jsonURL)
        narrative = try workspace.loadNarrative()
        narrative.beats[0].message = "A verified workflow"
        try workspace.saveNarrative(narrative)
        let result = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(contentsOf: jsonURL)) as? [String: Any])
        XCTAssertEqual((result["host_extension"] as? [String: String])?["source"], "preserved")
        XCTAssertEqual((result["beats"] as? [[String: Any]])?.first?["claim_id"] as? String, "C-01")
        XCTAssertEqual(result["schemaVersion"] as? Int, 1)
        XCTAssertNotNil(result["savedAt"] as? String)
        let markdown = try String(contentsOf: campaign.directory.appendingPathComponent("narrative.md"))
        XCTAssertTrue(markdown.contains("1. **Proof — A verified workflow** (0:00–0:03)"))
        XCTAssertTrue(markdown.contains("   - Viewer sees: App capture"))
    }

    @MainActor func testNarrativeValidationConflictAndSharedLock() throws {
        let root = try temporaryProject()
        let first = CampaignWorkspace()
        try first.openProject(root)
        let campaign = try first.createCampaign(title: "Concurrent")
        var draft = try first.loadNarrative()
        draft.title = "Local story"
        draft.beats = [StudioBeat(id: "a", message: "Proof")]
        let second = CampaignWorkspace()
        try second.openProject(root)
        var remote = try second.loadNarrative()
        remote.title = "Remote story"
        try second.saveNarrative(remote)
        let url = campaign.directory.appendingPathComponent("narrative.json")
        let savedRemote = try Data(contentsOf: url)
        XCTAssertThrowsError(try first.saveNarrative(draft))
        XCTAssertEqual(try Data(contentsOf: url), savedRemote)
        XCTAssertEqual(draft.title, "Local story")
        draft = try first.loadNarrative()
        draft.title = " "
        XCTAssertThrowsError(try first.saveNarrative(draft))
        draft.title = "Valid"
        draft.beats = [StudioBeat(id: "repeat", message: "One"), StudioBeat(id: "repeat", message: "Two")]
        XCTAssertThrowsError(try first.saveNarrative(draft))
        draft.beats = [StudioBeat(message: " ")]
        XCTAssertThrowsError(try first.saveNarrative(draft))
        draft.beats = (0..<51).map { StudioBeat(id: "\($0)", message: "Beat") }
        XCTAssertThrowsError(try first.saveNarrative(draft))
        draft.beats = []
        let lock = campaign.directory.appendingPathComponent(".narrative-save.lock")
        try Data().write(to: lock)
        XCTAssertThrowsError(try first.saveNarrative(draft))
        XCTAssertTrue(FileManager.default.fileExists(atPath: lock.path), "Another editor owns the lock.")
        XCTAssertEqual(try Data(contentsOf: url), savedRemote)
    }
}
