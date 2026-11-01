import Foundation
import Observation
import CryptoKit
import Darwin

enum StudioStage: String, CaseIterable, Identifiable {
    case strategy, concepts, proof, storyboard, produce, quality
    var id: String { rawValue }
    var title: String { rawValue.capitalized }
    var subtitle: String {
        switch self {
        case .strategy: return "Define the viewer and the decision."
        case .concepts: return "Compare three distinct creative routes."
        case .proof: return "Connect every claim to evidence."
        case .storyboard: return "Shape the visual and spoken story."
        case .produce: return "Capture the real product workflow."
        case .quality: return "Review blockers before release."
        }
    }
    var artifactNames: [String] {
        switch self {
        case .strategy: return ["creative-brief.md", "diagnosis.md"]
        case .concepts: return ["concepts.md"]
        case .proof: return ["claim-ledger.md"]
        case .storyboard: return ["script.md", "storyboard.md", "production-plan.md", "narrative.md"]
        case .produce: return ["production-plan.md"]
        case .quality: return ["audit.md"]
        }
    }
    init(state: String) {
        switch state {
        case "CONCEPT", "SELECT": self = .concepts
        case "EVIDENCE", "BLOCKED_MISSING_EVIDENCE": self = .proof
        case "STORYBOARD", "PLAN_READY": self = .storyboard
        case "PRODUCE", "ENHANCE", "PRODUCTION_FAILED": self = .produce
        case "AUDIT", "REPAIR", "READY_TO_TEST", "REPLAN": self = .quality
        default: self = .strategy
        }
    }
}

struct StudioBrief: Equatable {
    var product = ""
    var audience = ""
    var trigger = ""
    var alternative = ""
    var desiredAction = ""
    var placement = ""
    var viewerQuestion = ""
    var successMetric = ""
    static let fields: [(String, WritableKeyPath<StudioBrief, String>)] = [
        ("Product", \.product), ("Primary audience", \.audience), ("Trigger", \.trigger),
        ("Current alternative", \.alternative), ("Desired action", \.desiredAction),
        ("Distribution", \.placement), ("Viewer question", \.viewerQuestion), ("Success metric", \.successMetric)
    ]
    var missingFields: [String] {
        Self.fields.filter { self[keyPath: $0.1].trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }.map(\.0)
    }
}

struct StudioCampaign: Identifiable, Equatable {
    var directory: URL
    var id: String
    var title: String
    var state: String
    var blockers: [String]
    var score: Double?
    var stage: StudioStage { StudioStage(state: state) }
}

struct StudioBeat: Identifiable, Equatable {
    var id = UUID().uuidString
    var role = ""
    var time = ""
    var message = ""
    var description = ""
    var purpose = ""
    fileprivate var extra: [String: Any] = [:]
    static func == (lhs: Self, rhs: Self) -> Bool {
        lhs.id == rhs.id && lhs.role == rhs.role && lhs.time == rhs.time && lhs.message == rhs.message && lhs.description == rhs.description && lhs.purpose == rhs.purpose && NSDictionary(dictionary: lhs.extra).isEqual(to: rhs.extra)
    }
}

struct StudioNarrative: Equatable {
    var campaign: String = ""
    var title: String = "Untitled storyline"
    var beats: [StudioBeat] = []
    fileprivate var extra: [String: Any] = [:]
    static func == (lhs: Self, rhs: Self) -> Bool {
        lhs.campaign == rhs.campaign && lhs.title == rhs.title && lhs.beats == rhs.beats && NSDictionary(dictionary: lhs.extra).isEqual(to: rhs.extra)
    }
}

enum CampaignWorkspaceError: LocalizedError {
    case noProject, noCampaign, invalidPath, invalidDocument(String), conflict(String), locked
    var errorDescription: String? {
        switch self {
        case .noProject: return "Choose a project folder first."
        case .noCampaign: return "Choose a campaign first."
        case .invalidPath: return "The campaign path is unsafe or the artifact is not supported."
        case .invalidDocument(let detail): return detail
        case .conflict(let name): return "\(name) changed on disk. Your draft is kept. Copy it before reloading to compare."
        case .locked: return "Another editor is saving. Your draft is kept; retry. Check the campaign’s save lock if a previous save was interrupted."
        }
    }
}

/// Edits the same campaign files used by host agents and the browser workbench.
/// Native saves never imply creative approval or advance the campaign state.
@MainActor @Observable final class CampaignWorkspace {
    private(set) var projectURL: URL?
    private(set) var campaigns: [StudioCampaign] = []
    private(set) var selected: StudioCampaign?
    var brief = StudioBrief()
    private(set) var saveWarning: String?
    private var revisions: [String: String] = [:]
    private var briefSource = ""
    private var loadedBrief = StudioBrief()
    private let fm = FileManager.default
    private static let artifacts: Set<String> = ["creative-brief.md", "diagnosis.md", "concepts.md", "claim-ledger.md", "script.md", "storyboard.md", "production-plan.md", "audit.md", "narrative.md", "narrative.json"]

    func openProject(_ url: URL) throws {
        guard let resolved = Darwin.realpath(url.path, nil) else { throw CampaignWorkspaceError.noProject }
        defer { free(resolved) }
        let root = URL(fileURLWithPath: String(cString: resolved), isDirectory: true)
        var directory: ObjCBool = false
        guard fm.fileExists(atPath: root.path, isDirectory: &directory), directory.boolValue else { throw CampaignWorkspaceError.noProject }
        projectURL = root
        selected = nil
        campaigns = []
        revisions = [:]
        brief = StudioBrief()
        try refresh()
        if let first = campaigns.first { try select(first) }
    }

    func refresh() throws {
        let root = try campaignRoot()
        guard fm.fileExists(atPath: root.path) else { campaigns = []; return }
        let directories = try fm.contentsOfDirectory(at: root, includingPropertiesForKeys: [.isDirectoryKey], options: [.skipsHiddenFiles])
        var found: [StudioCampaign] = []
        for directory in directories.sorted(by: { $0.lastPathComponent < $1.lastPathComponent }) {
            try checkPath(directory)
            guard try directory.resourceValues(forKeys: [.isDirectoryKey]).isDirectory == true else { continue }
            let manifestURL = directory.appendingPathComponent("manifest.json")
            guard let raw = try read(manifestURL) else { continue }
            let manifest = try object(raw)
            guard let id = manifest["campaign_id"] as? String, let state = manifest["state"] as? String else {
                throw CampaignWorkspaceError.invalidDocument("Invalid campaign manifest in \(directory.lastPathComponent).")
            }
            found.append(StudioCampaign(directory: directory, id: id,
                title: manifest["title"] as? String ?? directory.lastPathComponent.replacingOccurrences(of: "-", with: " ").capitalized,
                state: state, blockers: manifest["blockers"] as? [String] ?? [], score: manifest["score"] as? Double))
        }
        campaigns = found
        if let current = selected { selected = found.first(where: { $0.directory == current.directory }) }
    }

    @discardableResult func createCampaign(title: String) throws -> StudioCampaign {
        let title = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !title.isEmpty else { throw CampaignWorkspaceError.invalidDocument("Enter a campaign title.") }
        let slug = title.lowercased().components(separatedBy: CharacterSet.alphanumerics.inverted).filter { !$0.isEmpty }.joined(separator: "-")
        guard !slug.isEmpty, slug.utf8.count <= 160 else { throw CampaignWorkspaceError.invalidDocument("Use a shorter campaign title with letters or numbers.") }
        let root = try campaignRoot()
        try fm.createDirectory(at: root, withIntermediateDirectories: true)
        let directory = root.appendingPathComponent(slug)
        try checkPath(directory)
        // Do not merge a new campaign into an existing directory.
        guard Darwin.mkdir(directory.path, mode_t(0o700)) == 0 else {
            throw CampaignWorkspaceError.invalidDocument("A campaign with that name already exists, or the folder cannot be created.")
        }
        let manifest: [String: Any] = ["campaign_id": slug, "title": title, "mode": "plan", "state": "DEFINE", "repair_count": 0,
            "selected_concept_id": NSNull(), "score": NSNull(), "blockers": [], "artifacts": [:], "produced_media": [], "transitions": []]
        try atomicWrite(try json(manifest), to: directory.appendingPathComponent("manifest.json"))
        try refresh()
        guard let campaign = campaigns.first(where: { $0.directory.path == directory.path }) else { throw CampaignWorkspaceError.noCampaign }
        try select(campaign)
        return campaign
    }

    func select(_ campaign: StudioCampaign) throws {
        let root = try campaignRoot()
        guard campaign.directory.deletingLastPathComponent().path == root.path else { throw CampaignWorkspaceError.invalidPath }
        try checkPath(campaign.directory)
        let raw = try read(campaign.directory.appendingPathComponent("creative-brief.md"))
        let source = try text(raw)
        selected = campaign
        revisions = [:]
        revisions["creative-brief.md"] = digest(raw)
        briefSource = source
        brief = Self.parseBrief(source)
        loadedBrief = brief
    }

    func artifactURL(name: String) throws -> URL {
        guard Self.artifacts.contains(name), let selected else {
            if self.selected == nil { throw CampaignWorkspaceError.noCampaign }
            throw CampaignWorkspaceError.invalidPath
        }
        guard selected.directory.deletingLastPathComponent().path == (try campaignRoot()).path else { throw CampaignWorkspaceError.invalidPath }
        let url = selected.directory.appendingPathComponent(name)
        try checkPath(url)
        return url
    }

    func artifactExists(name: String) -> Bool { (try? artifactURL(name: name)).map { fm.fileExists(atPath: $0.path) } ?? false }

    func loadArtifact(name: String) throws -> String {
        let raw = try read(artifactURL(name: name))
        let value = try text(raw)
        revisions[name] = digest(raw)
        return value
    }

    func saveArtifact(name: String, text: String) throws {
        guard name != "narrative.json", name != "creative-brief.md" else {
            throw CampaignWorkspaceError.invalidDocument("Use the structured editor to save this artifact.")
        }
        try save(Data(text.utf8), name: name)
    }

    func saveBrief() throws {
        var source = briefSource
        for (heading, key) in StudioBrief.fields where brief[keyPath: key] != loadedBrief[keyPath: key] {
            source = Self.replacingSection(source, heading: heading, value: brief[keyPath: key])
        }
        if source.isEmpty { source = "# Creative brief\n\n" }
        try save(Data(source.utf8), name: "creative-brief.md")
        briefSource = source
        loadedBrief = brief
    }

    func planningPrompt(stage: StudioStage) -> String {
        let path = selected?.directory.path ?? ".spectra/campaigns/<campaign-slug>"
        return "Continue Spectra campaign at \(path), focusing on \(stage.title). Read manifest.json and existing campaign artifacts first. Follow skills/product-marketing/references/creative-loop.md. Preserve existing work, cite evidence, and respect exit gates and the two-repair cap. Do not claim production or approval without evidence. Update the canonical manifest only when its state gate passes. Relevant artifacts: \(stage.artifactNames.joined(separator: ", "))."
    }

    func loadNarrative() throws -> StudioNarrative {
        let raw = try read(artifactURL(name: "narrative.json"))
        let narrative: StudioNarrative
        if let raw {
            let object = try object(raw)
            guard object["schemaVersion"] as? Int == 1, let campaign = object["campaign"] as? String,
                  let title = object["title"] as? String, let beats = object["beats"] as? [[String: Any]],
                  object["savedAt"] == nil || object["savedAt"] is NSNull || object["savedAt"] is String else {
                throw CampaignWorkspaceError.invalidDocument("Unsupported narrative.json. Expected schemaVersion 1.")
            }
            narrative = StudioNarrative(campaign: campaign, title: title, beats: try beats.map { beat in
                guard let id = beat["id"] as? String, let role = beat["role"] as? String, let time = beat["time"] as? String,
                      let message = beat["message"] as? String, let description = beat["description"] as? String,
                      let purpose = beat["purpose"] as? String else { throw CampaignWorkspaceError.invalidDocument("Invalid narrative beat.") }
                return StudioBeat(id: id, role: role, time: time, message: message, description: description, purpose: purpose, extra: beat)
            }, extra: object)
            try validate(narrative)
        } else {
            narrative = StudioNarrative(campaign: selected?.directory.lastPathComponent ?? "", title: "Untitled storyline")
        }
        revisions["narrative.json"] = digest(raw)
        return narrative
    }

    func saveNarrative(_ narrative: StudioNarrative) throws {
        try validate(narrative)
        var document = narrative.extra
        document["schemaVersion"] = 1
        document["campaign"] = narrative.campaign
        document["title"] = narrative.title
        document["savedAt"] = ISO8601DateFormatter().string(from: Date())
        document["beats"] = narrative.beats.map { beat -> [String: Any] in
            var data = beat.extra
            data.merge(["id": beat.id, "role": beat.role, "time": beat.time, "message": beat.message, "description": beat.description, "purpose": beat.purpose]) { _, new in new }
            return data
        }
        let data = try json(document)
        guard data.count <= 256 * 1024 else { throw CampaignWorkspaceError.invalidDocument("Narrative exceeds 256 KiB.") }
        let url = try artifactURL(name: "narrative.json")
        try withLock(directory: url.deletingLastPathComponent(), name: ".narrative-save.lock") {
            try saveUnlocked(data, name: "narrative.json")
            saveWarning = nil
            do { try atomicWrite(Data(Self.markdown(narrative).utf8), to: artifactURL(name: "narrative.md")) }
            catch { saveWarning = "Narrative JSON saved; Markdown could not be refreshed: \(error.localizedDescription)" }
        }
    }

    private func validate(_ value: StudioNarrative) throws {
        guard (1...200).contains(value.campaign.count), value.title.count <= 500,
              !value.title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, value.beats.count <= 50,
              Set(value.beats.map(\.id)).count == value.beats.count else { throw CampaignWorkspaceError.invalidDocument("Enter a storyline title, a campaign ID, and at most 50 beats with unique IDs.") }
        for beat in value.beats {
            guard (1...100).contains(beat.id.count), !beat.message.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                  [beat.role, beat.time, beat.message, beat.description, beat.purpose].allSatisfy({ $0.count <= 4000 }) else {
                throw CampaignWorkspaceError.invalidDocument("Every beat needs a unique ID and a key message; each text field must be at most 4,000 characters.")
            }
        }
    }

    private func campaignRoot() throws -> URL {
        guard let projectURL else { throw CampaignWorkspaceError.noProject }
        let root = projectURL.appendingPathComponent(".spectra/campaigns", isDirectory: true)
        try checkPath(root)
        return root
    }

    private func checkPath(_ url: URL) throws {
        guard let projectURL, url.path.hasPrefix(projectURL.path + "/") else { throw CampaignWorkspaceError.invalidPath }
        let parts = url.path.dropFirst(projectURL.path.count + 1).split(separator: "/")
        guard !parts.contains(".."), !parts.contains(".") else { throw CampaignWorkspaceError.invalidPath }
        var component = projectURL
        for part in parts {
            component.appendPathComponent(String(part))
            if let attributes = try? fm.attributesOfItem(atPath: component.path), attributes[.type] as? FileAttributeType == .typeSymbolicLink {
                throw CampaignWorkspaceError.invalidPath
            }
        }
    }

    private func read(_ url: URL) throws -> Data? {
        try checkPath(url)
        let fd = Darwin.open(url.path, O_RDONLY | O_NOFOLLOW | O_NONBLOCK)
        if fd < 0 {
            if errno == ENOENT { return nil }
            throw CampaignWorkspaceError.invalidPath
        }
        let handle = FileHandle(fileDescriptor: fd, closeOnDealloc: true)
        defer { try? handle.close() }
        var status = stat()
        guard fstat(fd, &status) == 0, (status.st_mode & S_IFMT) == S_IFREG, status.st_size <= 256 * 1024 else {
            throw CampaignWorkspaceError.invalidDocument("Campaign artifacts must be regular files under 256 KiB.")
        }
        return try handle.readToEnd() ?? Data()
    }

    private func save(_ data: Data, name: String) throws {
        let url = try artifactURL(name: name)
        try withLock(directory: url.deletingLastPathComponent(), name: ".studio-save.lock") { try saveUnlocked(data, name: name) }
    }

    private func saveUnlocked(_ data: Data, name: String) throws {
        let url = try artifactURL(name: name)
        let existing = try read(url)
        // A save must follow a load (including a load of an absent artifact).
        guard let revision = revisions[name], revision == digest(existing) else { throw CampaignWorkspaceError.conflict(name) }
        guard data.count <= 256 * 1024 else { throw CampaignWorkspaceError.invalidDocument("Artifact exceeds 256 KiB.") }
        try atomicWrite(data, to: url)
        revisions[name] = digest(data)
    }

    private func withLock<T>(directory: URL, name: String, body: () throws -> T) throws -> T {
        let url = directory.appendingPathComponent(name)
        try checkPath(url)
        let fd = Darwin.open(url.path, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW, mode_t(0o600))
        guard fd >= 0 else { throw CampaignWorkspaceError.locked }
        defer { Darwin.close(fd); try? fm.removeItem(at: url) }
        return try body()
    }

    private func atomicWrite(_ data: Data, to url: URL) throws {
        try checkPath(url)
        let temporary = url.deletingLastPathComponent().appendingPathComponent(".\(UUID().uuidString).tmp")
        defer { try? fm.removeItem(at: temporary) }
        try data.write(to: temporary, options: [.withoutOverwriting])
        try fm.setAttributes([.posixPermissions: 0o600], ofItemAtPath: temporary.path)
        try checkPath(url)
        guard Darwin.rename(temporary.path, url.path) == 0 else { throw NSError(domain: NSPOSIXErrorDomain, code: Int(errno)) }
    }

    private func digest(_ data: Data?) -> String { SHA256.hash(data: data ?? Data()).map { String(format: "%02x", $0) }.joined() }
    private func text(_ data: Data?) throws -> String {
        guard let data else { return "" }
        guard let text = String(data: data, encoding: .utf8) else { throw CampaignWorkspaceError.invalidDocument("Artifact is not UTF-8 text.") }
        return text
    }
    private func object(_ data: Data) throws -> [String: Any] {
        guard let object = try JSONSerialization.jsonObject(with: data) as? [String: Any] else { throw CampaignWorkspaceError.invalidDocument("Expected a JSON object.") }
        return object
    }
    private func json(_ object: [String: Any]) throws -> Data { var data = try JSONSerialization.data(withJSONObject: object, options: [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes]); data.append(10); return data }

    private static func canonicalHeading(_ heading: String) -> String {
        switch heading.lowercased().trimmingCharacters(in: .whitespacesAndNewlines) {
        case "audience": return "primary audience"
        case "alternative": return "current alternative"
        case "placement", "channel": return "distribution"
        default: return heading.lowercased().trimmingCharacters(in: .whitespacesAndNewlines)
        }
    }
    private static func sectionRanges(_ source: String) -> [(String, NSRange)] {
        let ns = source as NSString
        let expression = try! NSRegularExpression(pattern: "(?m)^## ([^\\r\\n]+)\\r?\\n")
        let matches = expression.matches(in: source, range: NSRange(location: 0, length: ns.length))
        return matches.enumerated().map { index, match in
            let start = NSMaxRange(match.range)
            let end = index + 1 < matches.count ? matches[index + 1].range.location : ns.length
            return (canonicalHeading(ns.substring(with: match.range(at: 1))), NSRange(location: start, length: end - start))
        }
    }
    private static func parseBrief(_ source: String) -> StudioBrief {
        var brief = StudioBrief()
        for (heading, range) in sectionRanges(source) {
            if let field = StudioBrief.fields.first(where: { canonicalHeading($0.0) == heading }) {
                brief[keyPath: field.1] = (source as NSString).substring(with: range).trimmingCharacters(in: .whitespacesAndNewlines)
            }
        }
        return brief
    }
    private static func replacingSection(_ source: String, heading: String, value: String) -> String {
        if let range = sectionRanges(source).first(where: { $0.0 == canonicalHeading(heading) })?.1 {
            return (source as NSString).replacingCharacters(in: range, with: value + "\n\n")
        }
        return source + (source.isEmpty ? "# Creative brief\n\n" : source.hasSuffix("\n\n") ? "" : "\n\n") + "## \(heading)\n\(value)\n\n"
    }
    private static func markdown(_ narrative: StudioNarrative) -> String {
        var lines = ["# \(narrative.title)", "", "`narrative.json` is the source of truth.", ""]
        for (index, beat) in narrative.beats.enumerated() {
            lines += ["\(index + 1). **\(beat.role.isEmpty ? "Beat" : beat.role) — \(beat.message)**\(beat.time.isEmpty ? "" : " (\(beat.time))")",
                      "   - Viewer sees: \(beat.description.isEmpty ? "Not specified." : beat.description)",
                      "   - Purpose: \(beat.purpose.isEmpty ? "Not specified." : beat.purpose)", ""]
        }
        return lines.joined(separator: "\n") + "\n"
    }
}
