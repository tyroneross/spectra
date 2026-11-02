import Foundation
import Darwin

/// Only this owned child is cancellable. No shell evaluation or credential reads.
final class DraftProcess: @unchecked Sendable {
    private let lock = NSLock()
    private var process: Process?
    private var cancelled = false
    struct Result: Sendable { let status: Int32; let output: String; let error: String }

    func cancel() {
        lock.lock(); cancelled = true; let child = process; lock.unlock()
        if let child, child.isRunning { Self.stop(child) }
    }
    private static func stop(_ child: Process) {
        child.terminate()
        DispatchQueue.global().asyncAfter(deadline: .now() + 2) {
            if child.isRunning { Darwin.kill(child.processIdentifier, SIGKILL) }
        }
    }
    func run(executable: URL, arguments: [String], input: String, directory: URL, environment: [String: String], timeout: TimeInterval = 180) async throws -> Result {
        try await withTaskCancellationHandler {
            try await withCheckedThrowingContinuation { continuation in
                DispatchQueue.global(qos: .userInitiated).async {
                    do {
                        let fm = FileManager.default
                        let stdout = directory.appendingPathComponent("stdout-\(UUID().uuidString)")
                        let stderr = directory.appendingPathComponent("stderr-\(UUID().uuidString)")
                        fm.createFile(atPath: stdout.path, contents: nil, attributes: [.posixPermissions: 0o600])
                        fm.createFile(atPath: stderr.path, contents: nil, attributes: [.posixPermissions: 0o600])
                        let out = try FileHandle(forWritingTo: stdout), err = try FileHandle(forWritingTo: stderr)
                        defer { try? out.close(); try? err.close(); try? fm.removeItem(at: stdout); try? fm.removeItem(at: stderr) }
                        let child = Process(), pipe = Pipe()
                        child.executableURL = executable; child.arguments = arguments; child.currentDirectoryURL = directory
                        child.environment = environment; child.standardInput = pipe; child.standardOutput = out; child.standardError = err
                        self.lock.lock()
                        guard !self.cancelled else { self.lock.unlock(); throw CancellationError() }
                        self.process = child
                        // Launch while holding the lock so cancellation cannot miss a child.
                        do { try child.run() } catch { self.process = nil; self.lock.unlock(); throw error }
                        self.lock.unlock()
                        let timer = DispatchSource.makeTimerSource(queue: .global())
                        timer.schedule(deadline: .now() + timeout)
                        timer.setEventHandler { if child.isRunning { Self.stop(child) } }
                        timer.resume()
                        defer { timer.cancel(); self.lock.lock(); self.process = nil; self.lock.unlock() }
                        do {
                            try pipe.fileHandleForWriting.write(contentsOf: Data(input.utf8)); try pipe.fileHandleForWriting.close()
                        } catch {
                            if child.isRunning { Self.stop(child) }
                            child.waitUntilExit()
                            throw error
                        }
                        child.waitUntilExit()
                        self.lock.lock(); let stopped = self.cancelled; self.lock.unlock()
                        if stopped { throw CancellationError() }
                        func read(_ url: URL) throws -> String {
                            let handle = try FileHandle(forReadingFrom: url); defer { try? handle.close() }
                            return String(decoding: try handle.read(upToCount: 128 * 1024) ?? Data(), as: UTF8.self)
                        }
                        continuation.resume(returning: Result(status: child.terminationStatus, output: try read(stdout), error: try read(stderr)))
                    } catch { continuation.resume(throwing: error) }
                }
            }
        } onCancel: { self.cancel() }
    }
}
