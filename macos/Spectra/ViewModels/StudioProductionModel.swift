import Foundation
import Observation
import UniformTypeIdentifiers

struct StudioCapture: Identifiable, Equatable, Sendable {
    let id: String
    let title: String
    let path: String
    var type: String?
    var createdAt: String?
    var url: URL { URL(fileURLWithPath: path) }
}

/// Campaign media and rendering use the same daemon operations as the CLI.
/// A completed RPC alone never establishes that a media file exists.
@MainActor @Observable
final class StudioProductionModel {
    private(set) var captures: [StudioCapture] = []
    var errorMessage: String?
    var statusMessage: String?
    /// Stable hash of the canonical project path, supplied by the workspace.
    /// Campaign IDs remain canonical slugs; this tag separates matching slugs.
    var projectScope: String?
    private(set) var isBusy = false
    private(set) var renderInProgress = false
    private(set) var renderOutputDirectory: URL?
    private(set) var renderVideoURL: URL?
    private(set) var renderCompletedScenes = 0
    private(set) var renderTotalScenes = 0
    private(set) var renderState = "idle"

    @ObservationIgnored private let client: DaemonClient
    @ObservationIgnored private var libraryCache: URL?
    @ObservationIgnored private var refreshingRender = false
    @ObservationIgnored private var displayedFeature: String?
    @ObservationIgnored private var displayedScope: String?

    init(client: DaemonClient = DaemonClient()) { self.client = client }

    func loadLibrary(feature: String) async {
        guard !isBusy else { return }
        isBusy = true
        errorMessage = nil
        statusMessage = nil
        defer { isBusy = false }
        var pendingCache: URL?
        do {
            try Self.validateFeature(feature)
            prepareLibrary(feature: feature)
            let filters = Self.libraryFilters(feature: feature, projectScope: projectScope)
            let data = try await client.call(operation: "library", params: filters.merging(["action": "find"]) { _, new in new })
            let entries = try Self.decodeLibrary(data)
            if entries.isEmpty {
                captures = []
                statusMessage = "No media in this campaign yet."
                return
            }
            // find/get omit paths. Export into a private cache instead of guessing
            // the daemon's project root or exposing a made-up file location.
            let cacheRoot = try FileManager.default.url(for: .cachesDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            let cache = libraryCache ?? cacheRoot.appendingPathComponent("Spectra/StudioLibrary/\(UUID().uuidString)", isDirectory: true)
            if libraryCache == nil { pendingCache = cache }
            let cached = try Self.resolveLibrary(entries, directory: cache)
            if cached.count != entries.count {
                let exported = try await client.call(operation: "library", params: filters.merging([
                    "action": "export", "outDir": cache.path, "manifest": false,
                ]) { _, new in new })
                let receipt = try JSONDecoder().decode(LibraryExport.self, from: exported)
                guard URL(fileURLWithPath: receipt.outDir).standardizedFileURL == cache.standardizedFileURL else {
                    throw Self.failure("Library returned an unexpected export directory. Reload the campaign library.")
                }
            }
            let loaded = try Self.resolveLibrary(entries, directory: cache)
            captures = loaded
            libraryCache = cache
            pendingCache = nil
            let missing = entries.count - loaded.count
            statusMessage = "\(loaded.count) media item\(loaded.count == 1 ? "" : "s") loaded."
            if missing > 0 { errorMessage = "\(missing) library item\(missing == 1 ? " has" : "s have") missing or unreadable media. Reimport the original files." }
        } catch {
            if let pendingCache { try? FileManager.default.removeItem(at: pendingCache) }
            errorMessage = "Could not load campaign media. \(error.localizedDescription)"
        }
    }

    func importMedia(_ url: URL, feature: String) async {
        guard !isBusy else { return }
        isBusy = true
        errorMessage = nil
        statusMessage = nil
        defer { isBusy = false }
        let accessed = url.startAccessingSecurityScopedResource()
        defer { if accessed { url.stopAccessingSecurityScopedResource() } }
        do {
            try Self.validateFeature(feature)
            try Self.requireReadableFile(url)
            let contentType = UTType(filenameExtension: url.pathExtension)
            guard let contentType, contentType.conforms(to: .image) || contentType.conforms(to: .movie) else {
                throw Self.failure("Choose an image or movie file. Add narration through the story's audio tracks.")
            }
            try await addMedia(url, feature: feature, type: contentType.conforms(to: .movie) ? "video" : "screenshot")
            statusMessage = "Added \(url.lastPathComponent) to the campaign library."
        } catch { errorMessage = "Could not import media. \(error.localizedDescription)" }
    }

    func captureScreenshot(sessionID: String, feature: String) async {
        guard !isBusy else { return }
        isBusy = true
        errorMessage = nil
        statusMessage = nil
        defer { isBusy = false }
        do {
            try Self.validateFeature(feature)
            guard !sessionID.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                throw Self.failure("Connect to a running app before taking a screenshot.")
            }
            let data = try await client.call(operation: "screenshot", params: ["sessionId": sessionID, "mode": "full"])
            let url = try Self.decodeScreenshot(data)
            try Self.requireReadableFile(url)
            try await addMedia(url, feature: feature, type: "screenshot")
            statusMessage = "Screenshot saved to the campaign library."
        } catch { errorMessage = "Could not capture screenshot. \(error.localizedDescription)" }
    }

    func renderStory(_ url: URL, campaignDirectory: URL) async {
        guard !isBusy, !renderInProgress else { return }
        isBusy = true
        errorMessage = nil
        statusMessage = nil
        defer { isBusy = false }
        let accessed = url.startAccessingSecurityScopedResource()
        defer { if accessed { url.stopAccessingSecurityScopedResource() } }
        do {
            try Self.requireReadableFile(url)
            guard url.pathExtension.lowercased() == "json",
                  let object = try JSONSerialization.jsonObject(with: Data(contentsOf: url)) as? [String: Any],
                  let scenes = object["scenes"] as? [[String: Any]], !scenes.isEmpty else {
                throw Self.failure("Choose a Spectra story JSON file containing at least one scene.")
            }
            let renders = try Self.prepareRenderDirectory(campaignDirectory: campaignDirectory)
            // The daemon creates this directory exclusively; do not precreate it.
            let output = renders.appendingPathComponent(UUID().uuidString, isDirectory: true)
            renderOutputDirectory = output
            renderVideoURL = nil
            renderCompletedScenes = 0
            renderTotalScenes = scenes.count
            let data = try await client.call(operation: "demo", params: ["action": "compose", "storyPath": url.path, "outDir": output.path])
            try applyRenderStatus(Self.decodeRenderStatus(data))
        } catch {
            renderState = "failed"
            renderInProgress = false
            errorMessage = "Could not start render. \(error.localizedDescription)"
        }
    }

    func refreshRenderStatus() async {
        guard let output = renderOutputDirectory, !refreshingRender else { return }
        refreshingRender = true
        defer { refreshingRender = false }
        do {
            let data = try await client.call(operation: "demo", params: ["action": "compose-status", "outDir": output.path])
            try applyRenderStatus(Self.decodeRenderStatus(data))
        } catch {
            // A transport failure does not prove the renderer stopped. Keep the
            // last known job state and allow another explicit status refresh.
            errorMessage = "Could not refresh render status. \(error.localizedDescription)"
        }
    }

    private func addMedia(_ url: URL, feature: String, type: String) async throws {
        let data = try await client.call(operation: "library", params: [
            "action": "add", "sourcePath": url.path, "feature": feature,
            "title": url.deletingPathExtension().lastPathComponent, "tags": Self.libraryTags(projectScope: projectScope), "type": type,
        ])
        let capture = try Self.decodeAddedCapture(data)
        try Self.requireReadableFile(capture.url)
        prepareLibrary(feature: feature)
        captures.removeAll { $0.id == capture.id }
        captures.insert(capture, at: 0)
    }

    private func prepareLibrary(feature: String) {
        if displayedFeature != feature || displayedScope != projectScope {
            captures = []
            displayedFeature = feature
            displayedScope = projectScope
        }
    }

    nonisolated static func libraryTags(projectScope: String?) -> [String] {
        guard let scope = projectScope, !scope.isEmpty else { return ["campaign"] }
        return ["campaign", "project:\(scope)"]
    }

    nonisolated static func libraryFilters(feature: String, projectScope: String?) -> [String: Any] {
        ["feature": feature, "tagsAll": libraryTags(projectScope: projectScope)]
    }

    private func applyRenderStatus(_ status: RenderStatus) throws {
        guard let output = renderOutputDirectory,
              URL(fileURLWithPath: status.outDir).standardizedFileURL == output.standardizedFileURL else {
            throw Self.failure("Renderer returned an unexpected output directory. Refresh the job status.")
        }
        if status.status == "completed" {
            guard let path = status.result?.outPath else { throw Self.failure("Renderer reported completion without a movie path.") }
            try Self.requireReadableFile(URL(fileURLWithPath: path))
        }
        renderState = status.status
        renderInProgress = status.status == "running"
        renderCompletedScenes = status.completedScenes
        renderTotalScenes = status.totalScenes
        errorMessage = nil
        switch status.status {
        case "completed":
            guard let path = status.result?.outPath else { throw Self.failure("Renderer reported completion without a movie path.") }
            let movie = URL(fileURLWithPath: path)
            try Self.requireReadableFile(movie)
            renderVideoURL = movie
            statusMessage = "Render complete. The movie is ready to review."
        case "failed", "interrupted":
            renderVideoURL = nil
            statusMessage = nil
            errorMessage = status.error ?? "The render \(status.status). Retry with a new output directory."
        default: statusMessage = "Rendering scene \(status.completedScenes) of \(status.totalScenes)."
        }
    }

    struct LibraryEntry: Decodable {
        let id: String
        let title: String?
        let type: String?
        let created_at: String?
    }
    private struct LibraryExport: Decodable { let outDir: String; let filesCopied: Int }
    struct RenderStatus: Decodable {
        let status: String
        let outDir: String
        let completedScenes: Int
        let totalScenes: Int
        let result: RenderResult?
        let error: String?
    }
    struct RenderResult: Decodable { let outPath: String }

    nonisolated static func decodeLibrary(_ data: Data) throws -> [LibraryEntry] {
        struct Result: Decodable { let captures: [LibraryEntry] }
        return try JSONDecoder().decode(Result.self, from: data).captures
    }

    nonisolated static func resolveLibrary(_ entries: [LibraryEntry], directory: URL) throws -> [StudioCapture] {
        try entries.compactMap { entry in
            guard !entry.id.isEmpty, !entry.id.contains("/"), entry.id != ".", entry.id != ".." else {
                throw failure("Library returned an invalid media identifier.")
            }
            let folder = directory.appendingPathComponent(entry.id, isDirectory: true)
            let files = (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? []
            guard let media = files.first(where: { $0.deletingPathExtension().lastPathComponent == "original" && (try? requireReadableFile($0)) != nil }) else { return nil }
            return StudioCapture(id: entry.id, title: entry.title ?? entry.id, path: media.path, type: entry.type, createdAt: entry.created_at)
        }
    }

    nonisolated static func decodeAddedCapture(_ data: Data) throws -> StudioCapture {
        struct Added: Decodable { let added: String; let path: String; let entry: LibraryEntry }
        let result = try JSONDecoder().decode(Added.self, from: data)
        guard result.added == result.entry.id, !result.added.isEmpty, result.path.hasPrefix("/") else {
            throw failure("Library did not return a valid saved media path.")
        }
        return StudioCapture(id: result.added, title: result.entry.title ?? result.added, path: result.path, type: result.entry.type, createdAt: result.entry.created_at)
    }

    nonisolated static func decodeScreenshot(_ data: Data) throws -> URL {
        struct Screenshot: Decodable { let path: String?; let error: String? }
        let result = try JSONDecoder().decode(Screenshot.self, from: data)
        if let error = result.error { throw failure(error) }
        guard let path = result.path, path.hasPrefix("/"), !path.isEmpty else { throw failure("Capture returned no saved screenshot path.") }
        return URL(fileURLWithPath: path)
    }

    nonisolated static func decodeRenderStatus(_ data: Data) throws -> RenderStatus {
        let status = try JSONDecoder().decode(RenderStatus.self, from: data)
        guard ["running", "completed", "failed", "interrupted"].contains(status.status),
              status.completedScenes >= 0, status.totalScenes > 0,
              status.completedScenes <= status.totalScenes, status.outDir.hasPrefix("/") else {
            throw failure("Renderer returned invalid job progress.")
        }
        if status.status == "completed" {
            guard let path = status.result?.outPath, path.hasPrefix("/"), !path.isEmpty else {
                throw failure("Renderer reported completion without a saved movie path.")
            }
        }
        return status
    }

    nonisolated static func requireReadableFile(_ url: URL) throws {
        guard url.isFileURL,
              (try? url.resourceValues(forKeys: [.isRegularFileKey]).isRegularFile) == true,
              FileManager.default.isReadableFile(atPath: url.path) else {
            throw failure("The file is missing or unreadable: \(url.lastPathComponent). Choose an accessible local file.")
        }
    }

    /// Output stays inside the selected campaign. Never follow an existing
    /// renders symlink, including a broken link or a link to another campaign.
    nonisolated static func prepareRenderDirectory(campaignDirectory: URL) throws -> URL {
        let fm = FileManager.default
        guard campaignDirectory.isFileURL,
              (try? campaignDirectory.resourceValues(forKeys: [.isDirectoryKey]).isDirectory) == true else {
            throw failure("Choose an existing local campaign folder.")
        }
        let campaign = campaignDirectory.resolvingSymlinksInPath().standardizedFileURL
        let renders = campaign.appendingPathComponent("renders", isDirectory: true)
        func validate() throws {
            guard (try? fm.destinationOfSymbolicLink(atPath: renders.path)) == nil,
                  renders.resolvingSymlinksInPath().standardizedFileURL.deletingLastPathComponent() == campaign else {
                throw failure("The campaign's renders folder is a symbolic link or points outside the campaign. Choose a campaign with a regular renders folder.")
            }
        }
        try validate()
        try fm.createDirectory(at: renders, withIntermediateDirectories: false)
        try validate()
        return renders
    }

    private nonisolated static func validateFeature(_ feature: String) throws {
        guard !feature.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            throw failure("Open a campaign before adding or loading media.")
        }
    }

    private nonisolated static func failure(_ message: String) -> NSError {
        NSError(domain: "Spectra.StudioProduction", code: 1, userInfo: [NSLocalizedDescriptionKey: message])
    }
}

/// The renderer and review CLI use the same local files and revision checks.
struct StudioReview: Decodable, Sendable {
    struct Scene: Decodable, Identifiable, Sendable {
        let id, message, strip: String
        let startMs: Int
        let caption: String?
    }
    struct Claim: Decodable, Identifiable, Sendable {
        let id, text: String
        let evidence: [String]
    }
    struct Scan: Decodable, Sendable {
        let verdict: String
        let frameCount: Int?
    }
    let revision: String
    let approved: Bool
    let issues: [String]
    let scenes: [Scene]
    let claims: [Claim]
    let scan: Scan?

    static func load(directory: URL, approving revision: String? = nil) async throws -> Self {
        let node = try LaunchAgentManager.resolveNodePath()
        let cli = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".spectra/dist/cli/index.js")
        var request: [String: Any] = ["outDir": directory.path]
        if let revision {
            request["revision"] = revision
            request["reviewer"] = NSUserName()
            request["approve"] = true
            request["claimsChecked"] = true
            request["playbackChecked"] = true
        }
        let json = String(decoding: try JSONSerialization.data(withJSONObject: request), as: UTF8.self)
        let result = try await DraftProcess().run(
            executable: URL(fileURLWithPath: node),
            arguments: [cli.path, "campaign", revision == nil ? "review" : "decide", json],
            input: "", directory: FileManager.default.temporaryDirectory,
            environment: ["HOME": NSHomeDirectory(), "PATH": "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"])
        guard result.status == 0 else {
            struct Failure: Decodable { let error: String }
            let message = try? JSONDecoder().decode(Failure.self, from: Data(result.error.utf8)).error
            throw NSError(domain: "Spectra.Review", code: 1, userInfo: [
                NSLocalizedDescriptionKey: message ?? "Review failed. Check the installed Spectra CLI and reload the render."
            ])
        }
        return try JSONDecoder().decode(Self.self, from: Data(result.output.utf8))
    }
}
