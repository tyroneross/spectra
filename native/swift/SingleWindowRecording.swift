import Foundation
import ScreenCaptureKit
import AVFoundation
import CoreMedia
import CoreVideo
import CoreGraphics
import AppKit

struct SingleWindowRecordingError: Error, CustomStringConvertible {
    let description: String
}

struct SingleWindowRecordingStartResult: Encodable {
    let recordingId: String
    let path: String
    let startedAt: Int64
    let fps: Int
    let codec: String
    let bitrate: String
    let width: Int
    let height: Int
}

struct SingleWindowRecordingStopResult: Encodable {
    let recordingId: String
    let path: String
    let format: String
    let durationMs: Int
    let sizeBytes: Int64
    let codec: String
    let fps: Int
    let width: Int
    let height: Int
    let droppedFrames: Int
}

struct SingleWindowCaptureStats {
    let path: String
    let durationMs: Int
    let sizeBytes: Int64
    let frames: Int
    let sourceFrames: Int
    let width: Int
    let height: Int
    let status: String
}

struct SingleWindowReadyInfo {
    let width: Int
    let height: Int
}

@MainActor
final class SingleWindowRecordingStore {
    static let shared = SingleWindowRecordingStore()

    private var sessions: [String: SingleWindowRecordingSession] = [:]

    func start(params: [String: AnyCodableValue]) async throws -> SingleWindowRecordingStartResult {
        let recordingId = params["recordingId"]?.stringValue ?? "native-\(UUID().uuidString)"
        guard sessions[recordingId] == nil else {
            throw SingleWindowRecordingError(description: "Recording already exists: \(recordingId)")
        }
        let app = try requiredString(params, "app")
        let title = params["title"]?.stringValue
        let outPath = try requiredString(params, "outPath")
        let fps = max(1, params["fps"]?.intValue ?? 60)
        let codec = params["codec"]?.stringValue ?? "h264"
        let bitrate = params["bitrate"]?.stringValue ?? "8M"
        let maxDuration = max(0.5, params["maxDuration"]?.doubleValue ?? params["duration"]?.doubleValue ?? 300)
        let captureAudio = params["captureAudio"]?.boolValue ?? false
        let captureMicrophone = params["captureMicrophone"]?.boolValue ?? false
        if captureMicrophone {
            guard #available(macOS 15.0, *) else {
                throw SingleWindowRecordingError(description: "Microphone recording requires macOS 15 or later.")
            }
            let authorized: Bool
            switch AVCaptureDevice.authorizationStatus(for: .audio) {
            case .authorized: authorized = true
            case .notDetermined: authorized = await AVCaptureDevice.requestAccess(for: .audio)
            default: authorized = false
            }
            guard authorized else {
                throw SingleWindowRecordingError(description: "Microphone permission denied. Enable Spectra in System Settings > Privacy & Security > Microphone, then try again.")
            }
            guard AVCaptureDevice.default(for: .audio) != nil else {
                throw SingleWindowRecordingError(description: "No microphone is available. Connect an audio input and try again.")
            }
        }
        let sessionId = params["sessionId"]?.stringValue
        // Exact selectors resolved by the TS caller. Either one makes the app
        // name a label, not a selector: a second instance of the same app must
        // never be recorded because the name matched it first.
        let windowId = params["windowId"]?.intValue
        let pid = params["pid"]?.intValue

        let content = try await singleWindowShareableContent(timeoutSeconds: 15)
        let window = try selectSingleWindow(
            content.windows,
            displays: content.displays,
            app: app,
            title: title,
            windowId: windowId,
            pid: pid
        )
        let outputURL = URL(fileURLWithPath: outPath).standardizedFileURL
        try FileManager.default.createDirectory(
            at: outputURL.deletingLastPathComponent(),
            withIntermediateDirectories: true
        )

        let session = SingleWindowRecordingSession(
            recordingId: recordingId,
            sessionId: sessionId,
            window: window,
            displays: content.displays,
            outputURL: outputURL,
            fps: fps,
            codec: codec,
            bitrate: bitrate,
            maxDuration: maxDuration,
            captureAudio: captureAudio,
            captureMicrophone: captureMicrophone
        )
        sessions[recordingId] = session
        do {
            let ready = try await session.start()
            return SingleWindowRecordingStartResult(
                recordingId: recordingId,
                path: outputURL.path,
                startedAt: session.startedAtMillis,
                fps: fps,
                codec: codec,
                bitrate: bitrate,
                width: ready.width,
                height: ready.height
            )
        } catch {
            sessions.removeValue(forKey: recordingId)
            throw error
        }
    }

    func stop(params: [String: AnyCodableValue]) async throws -> SingleWindowRecordingStopResult {
        let recordingId = params["recordingId"]?.stringValue
        let sessionId = params["sessionId"]?.stringValue
        let session = try findSession(recordingId: recordingId, sessionId: sessionId)
        let stats = try await session.stop()
        sessions.removeValue(forKey: session.recordingId)
        return SingleWindowRecordingStopResult(
            recordingId: session.recordingId,
            path: stats.path,
            format: "mp4",
            durationMs: stats.durationMs,
            sizeBytes: stats.sizeBytes,
            codec: session.codec,
            fps: session.fps,
            width: stats.width,
            height: stats.height,
            droppedFrames: max(0, stats.frames - stats.sourceFrames)
        )
    }

    private func findSession(recordingId: String?, sessionId: String?) throws -> SingleWindowRecordingSession {
        if let recordingId {
            guard let session = sessions[recordingId] else {
                throw SingleWindowRecordingError(description: "No active recording: \(recordingId)")
            }
            return session
        }
        if let sessionId {
            let matches = sessions.values.filter { $0.sessionId == sessionId }
            guard let session = matches.first else {
                throw SingleWindowRecordingError(description: "No active recording for session: \(sessionId)")
            }
            guard matches.count == 1 else {
                throw SingleWindowRecordingError(description: "Multiple active recordings for session: \(sessionId)")
            }
            return session
        }
        guard sessions.count == 1, let session = sessions.values.first else {
            throw SingleWindowRecordingError(description: "Stop requires recordingId or sessionId")
        }
        return session
    }
}

@MainActor
final class SingleWindowRecordingSession {
    let recordingId: String
    let sessionId: String?
    let fps: Int
    let codec: String
    let bitrate: String
    let startedAtMillis: Int64

    private let recorder: SingleWindowRecorder
    private let stopControl = SingleWindowStopControl()
    private let ready = SingleWindowReadyState()
    private var task: Task<SingleWindowCaptureStats, Error>?
    private var stopped = false

    init(
        recordingId: String,
        sessionId: String?,
        window: SCWindow,
        displays: [SCDisplay],
        outputURL: URL,
        fps: Int,
        codec: String,
        bitrate: String,
        maxDuration: Double,
        captureAudio: Bool,
        captureMicrophone: Bool
    ) {
        self.recordingId = recordingId
        self.sessionId = sessionId
        self.fps = fps
        self.codec = codec
        self.bitrate = bitrate
        self.startedAtMillis = Int64(Date().timeIntervalSince1970 * 1000)
        self.recorder = SingleWindowRecorder(
            window: window,
            displays: displays,
            outputURL: outputURL,
            fps: fps,
            codec: codec,
            bitrate: bitrate,
            maxDuration: maxDuration,
            captureAudio: captureAudio,
            captureMicrophone: captureMicrophone
        )
    }

    func start() async throws -> SingleWindowReadyInfo {
        let recorder = self.recorder
        let ready = self.ready
        let stopControl = self.stopControl
        task = Task { @MainActor in
            do {
                return try await recorder.record(stopControl: stopControl, ready: ready)
            } catch {
                ready.fail(error)
                throw error
            }
        }
        return try await ready.wait()
    }

    func stop() async throws -> SingleWindowCaptureStats {
        guard !stopped else {
            throw SingleWindowRecordingError(description: "Recording already stopped: \(recordingId)")
        }
        stopped = true
        stopControl.requestStop()
        guard let task else {
            throw SingleWindowRecordingError(description: "Recording never started: \(recordingId)")
        }
        return try await task.value
    }
}

final class SingleWindowStopControl: @unchecked Sendable {
    private let lock = NSLock()
    private var stopped = false

    func requestStop() {
        lock.lock()
        stopped = true
        lock.unlock()
    }

    var isStopped: Bool {
        lock.lock()
        let value = stopped
        lock.unlock()
        return value
    }
}

final class SingleWindowReadyState: @unchecked Sendable {
    private let lock = NSLock()
    private var result: Result<SingleWindowReadyInfo, Error>?
    private var waiters: [CheckedContinuation<SingleWindowReadyInfo, Error>] = []

    func wait() async throws -> SingleWindowReadyInfo {
        try await withCheckedThrowingContinuation { continuation in
            lock.lock()
            if let result {
                lock.unlock()
                continuation.resume(with: result)
                return
            }
            waiters.append(continuation)
            lock.unlock()
        }
    }

    func succeed(_ info: SingleWindowReadyInfo) {
        resume(.success(info))
    }

    func fail(_ error: Error) {
        resume(.failure(error))
    }

    private func resume(_ result: Result<SingleWindowReadyInfo, Error>) {
        lock.lock()
        if self.result != nil {
            lock.unlock()
            return
        }
        self.result = result
        let pending = waiters
        waiters.removeAll()
        lock.unlock()
        for waiter in pending {
            waiter.resume(with: result)
        }
    }
}

final class SingleWindowHardStop: @unchecked Sendable {
    let limitSeconds: Double
    let startedAtNanos: UInt64

    private let lock = NSLock()
    private var timer: DispatchSourceTimer?
    private var fired = false

    init(maxDuration: Double, buffer: Double) {
        self.limitSeconds = max(0.1, maxDuration + buffer)
        self.startedAtNanos = DispatchTime.now().uptimeNanoseconds
    }

    var isFired: Bool {
        lock.lock()
        let deadline = startedAtNanos + UInt64((limitSeconds * 1_000_000_000.0).rounded())
        let value = fired || DispatchTime.now().uptimeNanoseconds >= deadline
        if value { fired = true }
        lock.unlock()
        return value
    }

    var remainingNanos: UInt64 {
        let deadline = startedAtNanos + UInt64((limitSeconds * 1_000_000_000.0).rounded())
        let now = DispatchTime.now().uptimeNanoseconds
        if now >= deadline { return 0 }
        return deadline - now
    }

    var remainingSeconds: Double {
        Double(remainingNanos) / 1_000_000_000.0
    }

    func start(_ onFire: @escaping @Sendable () -> Void) {
        let timer = DispatchSource.makeTimerSource(queue: DispatchQueue.global(qos: .userInitiated))
        timer.schedule(deadline: .now() + limitSeconds)
        timer.setEventHandler { [weak self] in
            guard let self else { return }
            self.lock.lock()
            if self.fired {
                self.lock.unlock()
                return
            }
            self.fired = true
            self.lock.unlock()
            onFire()
        }
        lock.lock()
        self.timer = timer
        lock.unlock()
        timer.resume()
    }

    func cancel() {
        lock.lock()
        let existing = timer
        timer = nil
        lock.unlock()
        existing?.cancel()
    }
}

final class SingleWindowRecorder: NSObject, SCStreamOutput, SCStreamDelegate, @unchecked Sendable {
    private let window: SCWindow
    private let displays: [SCDisplay]
    private let outputURL: URL
    private let fps: Int
    private let codec: String
    private let bitrate: String
    private let maxDuration: Double
    private let captureAudio: Bool
    private let captureMicrophone: Bool
    private let size: (width: Int, height: Int)
    private let sampleQueue = DispatchQueue(label: "spectra.single-window.capture.sample")
    private let frameLock = NSLock()
    private let stateLock = NSLock()

    private var writer: AVAssetWriter?
    private var input: AVAssetWriterInput?
    private var audioInput: AVAssetWriterInput?
    private var microphoneInput: AVAssetWriterInput?
    private var microphoneSampleCount = 0
    private var adaptor: AVAssetWriterInputPixelBufferAdaptor?
    private var frameCount = 0
    private var sourceFrameCount = 0
    private var audioBaseTime: CMTime?
    private var latestPixelBuffer: CVPixelBuffer?
    private var streamError: Error?
    private var activeStream: SCStream?
    private var forcedStopReason: String?

    init(
        window: SCWindow,
        displays: [SCDisplay],
        outputURL: URL,
        fps: Int,
        codec: String,
        bitrate: String,
        maxDuration: Double,
        captureAudio: Bool,
        captureMicrophone: Bool
    ) {
        self.window = window
        self.displays = displays
        self.outputURL = outputURL
        self.fps = fps
        self.codec = codec
        self.bitrate = bitrate
        self.maxDuration = maxDuration
        self.captureAudio = captureAudio
        self.captureMicrophone = captureMicrophone
        self.size = singleWindowOutputSize(for: window, displays: displays)
    }

    @MainActor
    func record(stopControl: SingleWindowStopControl, ready: SingleWindowReadyState) async throws -> SingleWindowCaptureStats {
        try? FileManager.default.removeItem(at: outputURL)

        let hardStop = SingleWindowHardStop(maxDuration: maxDuration, buffer: 5)
        hardStop.start { [weak self] in
            Task { @MainActor in
                self?.forceStop(reason: "hard_deadline")
            }
        }
        defer { hardStop.cancel() }

        let timeScale = CMTimeScale(max(600, fps * 1000))
        let ticksPerFrame = CMTimeValue(timeScale / CMTimeScale(fps))
        let videoCodec = try singleWindowCodec(codec)
        let writer = try AVAssetWriter(outputURL: outputURL, fileType: .mp4)
        configureCrashSafeMovieWriter(writer)
        let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
            AVVideoCodecKey: videoCodec,
            AVVideoWidthKey: size.width,
            AVVideoHeightKey: size.height,
            AVVideoCompressionPropertiesKey: crashSafeVideoCompressionProperties(
                framesPerSecond: fps,
                averageBitRate: singleWindowBitrateBits(bitrate, width: size.width, height: size.height, fps: fps)
            )
        ])
        input.expectsMediaDataInRealTime = true
        input.mediaTimeScale = timeScale
        guard writer.canAdd(input) else {
            throw SingleWindowRecordingError(description: "AVAssetWriter cannot add video input for \(outputURL.path)")
        }
        writer.add(input)

        let audioInput: AVAssetWriterInput?
        if captureAudio {
            let candidate = AVAssetWriterInput(mediaType: .audio, outputSettings: [
                AVFormatIDKey: kAudioFormatMPEG4AAC,
                AVSampleRateKey: 48_000,
                AVNumberOfChannelsKey: 2,
                AVEncoderBitRateKey: 128_000
            ])
            candidate.expectsMediaDataInRealTime = true
            guard writer.canAdd(candidate) else {
                throw SingleWindowRecordingError(description: "AVAssetWriter cannot add audio input for \(outputURL.path)")
            }
            writer.add(candidate)
            audioInput = candidate
        } else {
            audioInput = nil
        }

        // Each source owns an input: interleaving microphone and system samples
        // into one writer input creates overlapping timestamps and drops audio.
        let microphoneInput: AVAssetWriterInput?
        if captureMicrophone {
            let candidate = AVAssetWriterInput(mediaType: .audio, outputSettings: [
                AVFormatIDKey: kAudioFormatMPEG4AAC,
                AVSampleRateKey: 48_000,
                AVNumberOfChannelsKey: 1,
                AVEncoderBitRateKey: 96_000
            ])
            candidate.expectsMediaDataInRealTime = true
            guard writer.canAdd(candidate) else {
                throw SingleWindowRecordingError(description: "AVAssetWriter cannot add microphone audio input")
            }
            writer.add(candidate)
            microphoneInput = candidate
        } else {
            microphoneInput = nil
        }

        let adaptor = AVAssetWriterInputPixelBufferAdaptor(
            assetWriterInput: input,
            sourcePixelBufferAttributes: [
                kCVPixelBufferPixelFormatTypeKey as String: Int(kCVPixelFormatType_32BGRA),
                kCVPixelBufferWidthKey as String: size.width,
                kCVPixelBufferHeightKey as String: size.height,
                kCVPixelBufferIOSurfacePropertiesKey as String: [:]
            ]
        )

        self.writer = writer
        self.input = input
        self.audioInput = audioInput
        self.microphoneInput = microphoneInput
        self.adaptor = adaptor
        self.audioBaseTime = nil

        let configuration = SCStreamConfiguration()
        configuration.width = size.width
        configuration.height = size.height
        configuration.minimumFrameInterval = CMTime(value: 1, timescale: CMTimeScale(max(fps, Int(ceil(Double(fps) * 1.1)))))
        configuration.pixelFormat = kCVPixelFormatType_32BGRA
        configuration.scalesToFit = true
        configuration.showsCursor = true
        configuration.capturesAudio = captureAudio
        if #available(macOS 15.0, *) {
            configuration.captureMicrophone = captureMicrophone
        }
        configuration.queueDepth = 8
        if #available(macOS 14.0, *) {
            configuration.preservesAspectRatio = true
            configuration.ignoreShadowsSingleWindow = false
            configuration.shouldBeOpaque = true
        }

        singleWindowInitializeCoreGraphics()
        let filter = SCContentFilter(desktopIndependentWindow: window)
        let stream = SCStream(filter: filter, configuration: configuration, delegate: self)
        setActiveStream(stream)
        defer { setActiveStream(nil) }
        try stream.addStreamOutput(self, type: .screen, sampleHandlerQueue: sampleQueue)
        if captureAudio {
            try stream.addStreamOutput(self, type: .audio, sampleHandlerQueue: sampleQueue)
        }

        if captureMicrophone, #available(macOS 15.0, *) {
            try stream.addStreamOutput(self, type: .microphone, sampleHandlerQueue: sampleQueue)
        }

        let preStartSeed = await singleWindowSeedPixelBuffer(
            windowID: window.windowID,
            windowFrame: window.frame,
            displayScale: singleWindowDisplayScale(for: window, displays: displays),
            filter: filter,
            configuration: configuration,
            width: size.width,
            height: size.height,
            timeoutSeconds: min(5, max(0.1, hardStop.remainingSeconds))
        )

        guard writer.startWriting() else {
            throw writer.error ?? SingleWindowRecordingError(description: "AVAssetWriter failed to start")
        }
        writer.startSession(atSourceTime: .zero)

        let noticeToken = "single-window:\(outputURL.path)"
        RecordingNotice.shared.recordingStarted(noticeToken)
        defer { RecordingNotice.shared.recordingStopped(noticeToken) }

        do {
            try await singleWindowStart(stream, timeoutSeconds: min(5, max(0.1, hardStop.remainingSeconds)))
            if let preStartSeed {
                seedFrameIfEmpty(preStartSeed)
            }
            if latestFrame() == nil,
               let seed = await singleWindowSeedPixelBuffer(
                    windowID: window.windowID,
                    windowFrame: window.frame,
                    displayScale: singleWindowDisplayScale(for: window, displays: displays),
                    filter: filter,
                    configuration: configuration,
                    width: size.width,
                    height: size.height,
                    timeoutSeconds: min(5, max(0.1, hardStop.remainingSeconds))
               ) {
                seedFrameIfEmpty(seed)
            }

            var firstFrame = latestFrame()
            if firstFrame == nil {
                firstFrame = await waitForFirstFrame(timeoutSeconds: min(5, max(0.1, hardStop.remainingSeconds)))
            }
            guard let firstFrame else {
                try? await singleWindowStop(stream, timeoutSeconds: min(2, max(0.1, hardStop.remainingSeconds)))
                throw singleWindowNoFramesError(for: window)
            }

            // ScreenCaptureKit audio timestamps and the host clock share a timebase.
            // Start both audio sources at the CFR video epoch, preserving the offset
            // between sources rather than independently moving each first sample to 0.
            let startedAt = DispatchTime.now().uptimeNanoseconds
            sampleQueue.sync { audioBaseTime = CMClockGetTime(CMClockGetHostTimeClock()) }
            ready.succeed(SingleWindowReadyInfo(width: size.width, height: size.height))
            let maxFrames = max(1, Int((maxDuration * Double(fps)).rounded()))
            let frameIntervalNanos = UInt64((1_000_000_000.0 / Double(fps)).rounded())
            var frameIndex = 0
            var hitHardStop = false

            while frameIndex < maxFrames && !stopControl.isStopped {
                if hardStop.isFired {
                    hitHardStop = true
                    forceStop(reason: "hard_deadline")
                    break
                }
                let buffer = latestFrame() ?? firstFrame
                let presentationTime = CMTime(
                    value: CMTimeValue(frameIndex) * ticksPerFrame,
                    timescale: timeScale
                )
                try await appendFrame(
                    buffer,
                    at: presentationTime,
                    timeoutNanos: max(1_000_000, min(max(frameIntervalNanos, 250_000_000), hardStop.remainingNanos))
                )
                frameIndex += 1

                let nextDeadline = startedAt + UInt64(frameIndex) * frameIntervalNanos
                let now = DispatchTime.now().uptimeNanoseconds
                if nextDeadline > now {
                    try await Task.sleep(nanoseconds: min(nextDeadline - now, hardStop.remainingNanos))
                }
            }

            try? await singleWindowStop(stream, timeoutSeconds: min(2, max(0.1, hardStop.remainingSeconds)))
            sampleQueue.sync {}

            if let streamError, frameCount == 0 || captureMicrophone {
                throw streamError
            }
            guard frameCount > 0 else {
                throw singleWindowNoFramesError(for: window)
            }

            if captureMicrophone && microphoneSampleCount == 0 {
                writer.cancelWriting()
                throw SingleWindowRecordingError(description: "No microphone audio was captured. Check the selected input and Microphone permission, then try again.")
            }
            input.markAsFinished()
            audioInput?.markAsFinished()
            microphoneInput?.markAsFinished()
            let didFinish = await singleWindowFinish(writer, timeoutSeconds: 10)
            guard didFinish else {
                writer.cancelWriting()
                throw SingleWindowRecordingError(description: "Timed out finalizing AVAssetWriter for \(outputURL.path)")
            }
            if writer.status != .completed {
                throw writer.error ?? SingleWindowRecordingError(description: "AVAssetWriter failed for \(outputURL.path)")
            }

            if captureAudio && captureMicrophone {
                try await singleWindowMixAudioTracks(at: outputURL, allowSingleMicrophoneTrack: microphoneSampleCount > 0)
            }
            let attrs = try? FileManager.default.attributesOfItem(atPath: outputURL.path)
            let sizeBytes = attrs?[.size] as? Int64 ?? 0
            let durationMs = Int((Double(frameCount) / Double(fps) * 1000).rounded())
            let reason = forcedStop()
            let status = hitHardStop || reason == "hard_deadline"
                ? "hard_deadline"
                : frameIndex >= maxFrames ? "max_duration" : "stopped"
            return SingleWindowCaptureStats(
                path: outputURL.path,
                durationMs: durationMs,
                sizeBytes: sizeBytes,
                frames: frameCount,
                sourceFrames: sourceFrames(),
                width: size.width,
                height: size.height,
                status: status
            )
        } catch {
            // A microphone/encoding/export failure must still release capture.
            // Completed writer output stays on disk for recovery after mix errors.
            try? await singleWindowStop(stream, timeoutSeconds: 2)
            sampleQueue.sync {}
            if writer.status == .writing { writer.cancelWriting() }
            throw error
        }
    }

    func stream(_ stream: SCStream, didOutputSampleBuffer sampleBuffer: CMSampleBuffer, of type: SCStreamOutputType) {
        switch type {
        case .screen:
            handleScreenSampleBuffer(sampleBuffer)
        case .audio:
            appendAudioSampleBuffer(sampleBuffer, microphone: false)
        case .microphone:
            appendAudioSampleBuffer(sampleBuffer, microphone: true)
        @unknown default:
            return
        }
    }

    private func handleScreenSampleBuffer(_ sampleBuffer: CMSampleBuffer) {
        guard CMSampleBufferIsValid(sampleBuffer),
              let imageBuffer = CMSampleBufferGetImageBuffer(sampleBuffer),
              singleWindowUsableFrame(sampleBuffer) else {
            return
        }
        frameLock.lock()
        latestPixelBuffer = imageBuffer
        sourceFrameCount += 1
        frameLock.unlock()
    }

    func stream(_ stream: SCStream, didStopWithError error: Error) {
        streamError = error
    }

    @MainActor
    func forceStop(reason: String) {
        let stream: SCStream?
        stateLock.lock()
        if forcedStopReason == nil { forcedStopReason = reason }
        stream = activeStream
        stateLock.unlock()
        stream?.stopCapture { _ in }
    }

    private func latestFrame() -> CVPixelBuffer? {
        frameLock.lock()
        let frame = latestPixelBuffer
        frameLock.unlock()
        return frame
    }

    private func seedFrameIfEmpty(_ buffer: CVPixelBuffer) {
        frameLock.lock()
        if latestPixelBuffer == nil { latestPixelBuffer = buffer }
        frameLock.unlock()
    }

    private func sourceFrames() -> Int {
        frameLock.lock()
        let count = sourceFrameCount
        frameLock.unlock()
        return count
    }

    private func waitForFirstFrame(timeoutSeconds: Double) async -> CVPixelBuffer? {
        let deadline = Date().addingTimeInterval(timeoutSeconds)
        while Date() < deadline {
            if let frame = latestFrame() {
                return frame
            }
            try? await Task.sleep(nanoseconds: 10_000_000)
        }
        return latestFrame()
    }

    private func appendFrame(_ pixelBuffer: CVPixelBuffer, at presentationTime: CMTime, timeoutNanos: UInt64) async throws {
        guard let input, let adaptor else {
            throw SingleWindowRecordingError(description: "AVAssetWriter input not initialized")
        }
        let deadline = DispatchTime.now().uptimeNanoseconds + timeoutNanos
        while !input.isReadyForMoreMediaData && DispatchTime.now().uptimeNanoseconds < deadline {
            try await Task.sleep(nanoseconds: 1_000_000)
        }
        guard input.isReadyForMoreMediaData else {
            throw SingleWindowRecordingError(description: "AVAssetWriter input was not ready before the next CFR frame deadline")
        }
        if adaptor.append(pixelBuffer, withPresentationTime: presentationTime) {
            frameCount += 1
        } else {
            throw writer?.error ?? SingleWindowRecordingError(description: "Failed to append CFR frame")
        }
    }

    private func appendAudioSampleBuffer(_ sampleBuffer: CMSampleBuffer, microphone: Bool) {
        guard microphone ? captureMicrophone : captureAudio,
              CMSampleBufferIsValid(sampleBuffer),
              CMSampleBufferDataIsReady(sampleBuffer),
              let audioInput = microphone ? microphoneInput : audioInput,
              writer?.status == .writing else {
            return
        }
        guard audioInput.isReadyForMoreMediaData else {
            return
        }
        guard let retimed = retimedAudioSampleBuffer(sampleBuffer) else {
            return
        }
        if audioInput.append(retimed) {
            if microphone { microphoneSampleCount += 1 }
        } else {
            streamError = writer?.error ?? SingleWindowRecordingError(description: "Failed to append requested audio")
        }
    }

    private func retimedAudioSampleBuffer(_ sampleBuffer: CMSampleBuffer) -> CMSampleBuffer? {
        let presentationTime = CMSampleBufferGetPresentationTimeStamp(sampleBuffer)
        guard presentationTime.isValid else {
            return nil
        }
        guard let baseTime = audioBaseTime, CMTimeCompare(presentationTime, baseTime) >= 0 else {
            return nil
        }

        var entriesNeeded: CMItemCount = 0
        let countStatus = CMSampleBufferGetSampleTimingInfoArray(
            sampleBuffer,
            entryCount: 0,
            arrayToFill: nil,
            entriesNeededOut: &entriesNeeded
        )
        guard countStatus == noErr, entriesNeeded > 0 else {
            return nil
        }

        var timing = Array(
            repeating: CMSampleTimingInfo(
                duration: .invalid,
                presentationTimeStamp: .invalid,
                decodeTimeStamp: .invalid
            ),
            count: entriesNeeded
        )
        let readStatus = timing.withUnsafeMutableBufferPointer { buffer in
            CMSampleBufferGetSampleTimingInfoArray(
                sampleBuffer,
                entryCount: entriesNeeded,
                arrayToFill: buffer.baseAddress,
                entriesNeededOut: &entriesNeeded
            )
        }
        guard readStatus == noErr else {
            return nil
        }

        for index in timing.indices {
            if timing[index].presentationTimeStamp.isValid {
                timing[index].presentationTimeStamp = CMTimeSubtract(timing[index].presentationTimeStamp, baseTime)
            }
            if timing[index].decodeTimeStamp.isValid {
                timing[index].decodeTimeStamp = CMTimeSubtract(timing[index].decodeTimeStamp, baseTime)
            }
        }

        var retimed: CMSampleBuffer?
        let copyStatus = timing.withUnsafeBufferPointer { buffer in
            CMSampleBufferCreateCopyWithNewTiming(
                allocator: kCFAllocatorDefault,
                sampleBuffer: sampleBuffer,
                sampleTimingEntryCount: buffer.count,
                sampleTimingArray: buffer.baseAddress,
                sampleBufferOut: &retimed
            )
        }
        guard copyStatus == noErr else {
            return nil
        }
        return retimed
    }

    private func setActiveStream(_ stream: SCStream?) {
        stateLock.lock()
        activeStream = stream
        stateLock.unlock()
    }

    private func forcedStop() -> String? {
        stateLock.lock()
        let value = forcedStopReason
        stateLock.unlock()
        return value
    }
}

func requiredString(_ params: [String: AnyCodableValue], _ key: String) throws -> String {
    guard let value = params[key]?.stringValue, !value.isEmpty else {
        throw SingleWindowRecordingError(description: "Missing \(key)")
    }
    return value
}

func singleWindowShareableContent(timeoutSeconds: Double) async throws -> SCShareableContent {
    try await withCheckedThrowingContinuation { continuation in
        let state = SingleWindowShareableContentState(continuation: continuation)
        Task {
            do {
                state.resume(.success(try await SCShareableContent.current))
            } catch {
                state.resume(.failure(error))
            }
        }
        DispatchQueue.global(qos: .userInitiated).asyncAfter(deadline: .now() + timeoutSeconds) {
            state.resume(.failure(SingleWindowRecordingError(description: "Timed out reading ScreenCaptureKit shareable content")))
        }
    }
}

final class SingleWindowShareableContentState: @unchecked Sendable {
    private let lock = NSLock()
    private var didResume = false
    private let continuation: CheckedContinuation<SCShareableContent, Error>

    init(continuation: CheckedContinuation<SCShareableContent, Error>) {
        self.continuation = continuation
    }

    func resume(_ result: Result<SCShareableContent, Error>) {
        lock.lock()
        if didResume {
            lock.unlock()
            return
        }
        didResume = true
        lock.unlock()
        continuation.resume(with: result)
    }
}

func selectSingleWindow(
    _ windows: [SCWindow],
    displays: [SCDisplay],
    app: String,
    title: String?,
    windowId: Int? = nil,
    pid: Int? = nil
) throws -> SCWindow {
    let titleNeedle = title?.lowercased()

    // An exact window id or pid REPLACES the app name as the selector: both are
    // resolved from the live window list by the caller, so they are strictly
    // more precise than a name. The name is then only a label — matching on it
    // as well would break a session whose recorded appName came from the `ps`
    // basename fallback (e.g. the literal "pid:4242", or an executable name
    // that differs from the ScreenCaptureKit applicationName). Both selectors
    // are applied when both are sent, and a miss throws rather than widening
    // back to the name, because that fallback is the wrong-instance capture
    // these selectors exist to prevent. The candidate predicate still applies,
    // so the filter is always built from a real window, never the display.
    var appMatches: [SCWindow]
    if windowId != nil || pid != nil {
        appMatches = windows.filter(singleWindowCaptureCandidate)
        if let windowId = windowId {
            appMatches = appMatches.filter { $0.windowID == UInt32(windowId) }
            guard !appMatches.isEmpty else {
                throw SingleWindowRecordingError(description: "No ScreenCaptureKit window \(windowId) for app '\(app)'")
            }
        }
        if let pid = pid {
            appMatches = appMatches.filter { $0.owningApplication?.processID == pid_t(pid) }
            guard !appMatches.isEmpty else {
                throw SingleWindowRecordingError(description: "No ScreenCaptureKit window for pid \(pid) of app '\(app)'")
            }
        }
    } else {
        // App-name/bundle match is the hard requirement — this is what guarantees we
        // never fall back to a full-display capture: every candidate below belongs to
        // the target app, so the eventual SCContentFilter(desktopIndependentWindow:)
        // is always built from one of THIS app's windows, never the display.
        let appNeedle = app.lowercased()
        appMatches = windows.filter { window in
            let appName = window.owningApplication?.applicationName.lowercased() ?? ""
            let bundle = window.owningApplication?.bundleIdentifier.lowercased() ?? ""
            let matchesApp = appName.contains(appNeedle) || bundle.contains(appNeedle)
            return matchesApp && singleWindowCaptureCandidate(window)
        }
        guard !appMatches.isEmpty else {
            throw SingleWindowRecordingError(description: "No ScreenCaptureKit window found for app '\(app)'")
        }
    }

    // The title hint (the session name) only *disambiguates* between several
    // windows of the same app — it must never be a hard filter. Session names for
    // macOS sessions default to an app-name slug (e.g. "secrets-vault", see
    // core/session.ts generateName), which will not substring-match a real window
    // title like "Secrets Vault" (space vs hyphen). Previously, when the hint
    // matched nothing, `matches` went to empty and this threw — even though a
    // perfectly good, on-screen window for the app existed. Falling back to the
    // app-only match set (instead of throwing, and instead of ever widening the
    // filter to the whole display) fixes that without reintroducing the
    // full-display privacy leak.
    var matches = appMatches
    var titleFilterApplied = false
    if let needle = titleNeedle, !needle.isEmpty {
        let titled = appMatches.filter { ($0.title ?? "").lowercased().contains(needle) }
        if !titled.isEmpty {
            matches = titled
            titleFilterApplied = true
        }
    }

    let onScreen = matches.filter { $0.isOnScreen }
    guard !onScreen.isEmpty else {
        let titlePart = titleFilterApplied ? (title.map { " title containing '\($0)'" } ?? "") : ""
        throw SingleWindowRecordingError(description: "No on-screen ScreenCaptureKit window found for app '\(app)'\(titlePart); matched \(matches.count) off-screen/minimized window(s)")
    }
    let hasCompatibleDisplayGeometry = onScreen.contains {
        singleWindowVisibleArea($0, displays: displays) > 0
    }
    let capturable = hasCompatibleDisplayGeometry
        ? onScreen.filter { singleWindowCapturableOnScreen($0, displays: displays) }
        : onScreen
    let ordered = capturable.sorted { lhs, rhs in
        let lhsTitled = !(lhs.title ?? "").isEmpty
        let rhsTitled = !(rhs.title ?? "").isEmpty
        if lhsTitled != rhsTitled { return lhsTitled && !rhsTitled }
        if lhs.windowLayer != rhs.windowLayer { return lhs.windowLayer < rhs.windowLayer }
        let lhsVisibleArea = singleWindowVisibleArea(lhs, displays: displays)
        let rhsVisibleArea = singleWindowVisibleArea(rhs, displays: displays)
        if lhsVisibleArea != rhsVisibleArea { return lhsVisibleArea > rhsVisibleArea }
        return lhs.frame.width * lhs.frame.height > rhs.frame.width * rhs.frame.height
    }
    guard let selected = ordered.first else {
        let titlePart = titleFilterApplied ? (title.map { " title containing '\($0)'" } ?? "") : ""
        throw SingleWindowRecordingError(description: "No capturable ScreenCaptureKit window found for app '\(app)'\(titlePart)")
    }
    return selected
}

func singleWindowCaptureCandidate(_ window: SCWindow) -> Bool {
    if window.windowLayer != 0 { return false }
    if window.frame.width < 100 || window.frame.height < 100 { return false }
    return true
}

func singleWindowCapturableOnScreen(_ window: SCWindow, displays: [SCDisplay]) -> Bool {
    guard window.isOnScreen else { return false }
    if displays.isEmpty { return true }
    return singleWindowVisibleArea(window, displays: displays) > 0
}

func singleWindowVisibleArea(_ window: SCWindow, displays: [SCDisplay]) -> CGFloat {
    if displays.isEmpty {
        return window.frame.width * window.frame.height
    }
    return displays.reduce(CGFloat(0)) { area, display in
        let intersection = window.frame.intersection(display.frame)
        if intersection.isNull || intersection.isEmpty { return area }
        return max(area, intersection.width * intersection.height)
    }
}

func singleWindowInitializeCoreGraphics() {
    _ = CGMainDisplayID()
}

func singleWindowOutputSize(for window: SCWindow, displays: [SCDisplay]) -> (width: Int, height: Int) {
    let scale = singleWindowDisplayScale(for: window, displays: displays)
    return (
        width: singleWindowEven(max(2, Int(ceil(window.frame.width * scale)))),
        height: singleWindowEven(max(2, Int(ceil(window.frame.height * scale))))
    )
}

func singleWindowDisplayScale(for window: SCWindow, displays: [SCDisplay]) -> Double {
    let center = CGPoint(x: window.frame.midX, y: window.frame.midY)
    let display = displays.first { $0.frame.contains(center) } ?? displays.first
    guard let display else { return 2.0 }
    let pixelWidth = CGDisplayPixelsWide(display.displayID)
    guard display.width > 0, pixelWidth > 0 else { return 2.0 }
    return Double(pixelWidth) / Double(display.width)
}

func singleWindowEven(_ value: Int) -> Int {
    value % 2 == 0 ? value : value + 1
}

func singleWindowCodec(_ value: String) throws -> AVVideoCodecType {
    guard value.lowercased() == "h264" else {
        throw SingleWindowRecordingError(
            description: "Crash-safe recording requires codec h264; HEVC cannot guarantee one-second keyframes."
        )
    }
    return .h264
}

func singleWindowBitrateBits(_ value: String, width: Int, height: Int, fps: Int) -> Int {
    let upper = value.uppercased()
    if upper.hasSuffix("M"), let n = Double(upper.dropLast()) {
        return Int(n * 1_000_000)
    }
    if let n = Int(value), n > 0 {
        return n
    }
    return max(8_000_000, width * height * fps / 8)
}

func singleWindowSeedPixelBuffer(
    windowID: UInt32,
    windowFrame: CGRect,
    displayScale: Double,
    filter: SCContentFilter,
    configuration: SCStreamConfiguration,
    width: Int,
    height: Int,
    timeoutSeconds: Double
) async -> CVPixelBuffer? {
    // PRIVACY-CRITICAL: this seed frame exists only to warm up the writer before the
    // real SCStream frame arrives — it must never come from a source that isn't
    // itself desktop-independent. A prior version fell back to `/usr/sbin/screencapture
    // -x` (a full-DISPLAY screenshot, all monitors, whatever is currently on top) and
    // cropped it to the window's rect when SCScreenshotManager timed out/failed. That
    // crop is occlusion-DEPENDENT: if any other window (or another app's content)
    // happened to be on top of the target window's screen region, THAT content got
    // captured and cropped in — a direct desktop-content leak into what should be an
    // isolated single-window recording (root-caused 2026-07-03 via live repro against
    // an occluded window). If a real window is never captured, at least one frame from
    // the target window will still arrive from `waitForFirstFrame` in the caller, or the
    // recording fails clearly via `singleWindowNoFramesError` — it must never silently
    // substitute whatever else is on screen.
    guard #available(macOS 14.0, *) else { return nil }
    return await singleWindowSCKSeedPixelBuffer(
        filter: filter,
        configuration: configuration,
        width: width,
        height: height,
        timeoutSeconds: timeoutSeconds
    )
}

@available(macOS 14.0, *)
func singleWindowSCKSeedPixelBuffer(
    filter: SCContentFilter,
    configuration: SCStreamConfiguration,
    width: Int,
    height: Int,
    timeoutSeconds: Double
) async -> CVPixelBuffer? {
    await withCheckedContinuation { continuation in
        let state = SingleWindowSeedCaptureState(continuation: continuation)
        SCScreenshotManager.captureImage(contentFilter: filter, configuration: configuration) { image, _ in
            guard let image else {
                state.resume(nil)
                return
            }
            state.resume(singleWindowPixelBuffer(from: image, width: width, height: height))
        }
        DispatchQueue.global(qos: .userInitiated).asyncAfter(deadline: .now() + timeoutSeconds) {
            state.resume(nil)
        }
    }
}

final class SingleWindowSeedCaptureState: @unchecked Sendable {
    private let lock = NSLock()
    private var didResume = false
    private let continuation: CheckedContinuation<CVPixelBuffer?, Never>

    init(continuation: CheckedContinuation<CVPixelBuffer?, Never>) {
        self.continuation = continuation
    }

    func resume(_ value: CVPixelBuffer?) {
        lock.lock()
        if didResume {
            lock.unlock()
            return
        }
        didResume = true
        lock.unlock()
        continuation.resume(returning: value)
    }
}

func singleWindowPixelBuffer(from cgImage: CGImage, width: Int, height: Int) -> CVPixelBuffer? {
    var pb: CVPixelBuffer?
    CVPixelBufferCreate(kCFAllocatorDefault, width, height, kCVPixelFormatType_32BGRA,
        [kCVPixelBufferIOSurfacePropertiesKey: [:]] as CFDictionary, &pb)
    guard let buffer = pb else { return nil }
    CVPixelBufferLockBaseAddress(buffer, [])
    defer { CVPixelBufferUnlockBaseAddress(buffer, []) }
    let colorSpace = CGColorSpaceCreateDeviceRGB()
    let bitmapInfo = CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue
    guard let ctx = CGContext(data: CVPixelBufferGetBaseAddress(buffer), width: width, height: height,
                              bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(buffer),
                              space: colorSpace, bitmapInfo: bitmapInfo) else {
        return nil
    }
    ctx.draw(cgImage, in: CGRect(x: 0, y: 0, width: width, height: height))
    return buffer
}

func singleWindowNoFramesError(for window: SCWindow) -> SingleWindowRecordingError {
    if !window.isOnScreen {
        return SingleWindowRecordingError(description: "window \(window.windowID) is off-screen/minimized; no frames")
    }
    let app = window.owningApplication?.applicationName ?? "unknown"
    return SingleWindowRecordingError(description: "No frames captured for \(app) window \(window.windowID); verify the window is visible and Screen Recording permission is granted")
}

func singleWindowUsableFrame(_ sampleBuffer: CMSampleBuffer) -> Bool {
    guard let attachments = CMSampleBufferGetSampleAttachmentsArray(sampleBuffer, createIfNecessary: false) as? [[SCStreamFrameInfo: Any]],
          let statusRaw = attachments.first?[SCStreamFrameInfo.status] as? Int,
          let status = SCFrameStatus(rawValue: statusRaw) else {
        return true
    }
    return status == .complete || status == .idle || status == .started
}

@MainActor
func singleWindowStart(_ stream: SCStream, timeoutSeconds: Double = 5) async throws {
    try await singleWindowWaitForStreamCallback(
        timeoutSeconds: timeoutSeconds,
        timeoutError: SingleWindowRecordingError(description: "Timed out starting ScreenCaptureKit stream")
    ) { done in
        stream.startCapture { error in
            done(error)
        }
    }
}

@MainActor
func singleWindowStop(_ stream: SCStream, timeoutSeconds: Double = 2) async throws {
    try await singleWindowWaitForStreamCallback(timeoutSeconds: timeoutSeconds, timeoutError: nil) { done in
        stream.stopCapture { error in
            done(error)
        }
    }
}

@MainActor
func singleWindowWaitForStreamCallback(
    timeoutSeconds: Double,
    timeoutError: Error?,
    _ operation: (@escaping (Error?) -> Void) -> Void
) async throws {
    try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
        let state = SingleWindowStreamCallbackState(continuation: continuation)
        operation { error in
            state.resume(error)
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + timeoutSeconds) {
            state.resume(timeoutError)
        }
    }
}

final class SingleWindowStreamCallbackState: @unchecked Sendable {
    private let lock = NSLock()
    private var didResume = false
    private let continuation: CheckedContinuation<Void, Error>

    init(continuation: CheckedContinuation<Void, Error>) {
        self.continuation = continuation
    }

    func resume(_ error: Error?) {
        lock.lock()
        if didResume {
            lock.unlock()
            return
        }
        didResume = true
        lock.unlock()
        if let error {
            continuation.resume(throwing: error)
        } else {
            continuation.resume()
        }
    }
}

func singleWindowFinish(_ writer: AVAssetWriter, timeoutSeconds: Double) async -> Bool {
    await withCheckedContinuation { continuation in
        let state = SingleWindowFinishWriterState(continuation: continuation)
        writer.finishWriting {
            state.resume(true)
        }
        DispatchQueue.global(qos: .userInitiated).asyncAfter(deadline: .now() + timeoutSeconds) {
            state.resume(false)
        }
    }
}

final class SingleWindowFinishWriterState: @unchecked Sendable {
    private let lock = NSLock()
    private var didResume = false
    private let continuation: CheckedContinuation<Bool, Never>

    init(continuation: CheckedContinuation<Bool, Never>) {
        self.continuation = continuation
    }

    func resume(_ value: Bool) {
        lock.lock()
        if didResume {
            lock.unlock()
            return
        }
        didResume = true
        lock.unlock()
        continuation.resume(returning: value)
    }
}

/// Mix independent capture tracks into one ordinary playback track. Audio is
/// encoded once; the second export copies the original video without re-encoding.
/// Keep the source until both exports succeed so a failed mix never loses a take.
func singleWindowMixAudioTracks(at url: URL, allowSingleMicrophoneTrack: Bool = false) async throws {
    guard #available(macOS 15.0, *) else {
        throw SingleWindowRecordingError(description: "Microphone recording requires macOS 15 or later")
    }
    let source = AVURLAsset(url: url)
    let audioTracks = try await source.loadTracks(withMediaType: .audio)
    // An app producing no system samples may leave the writer with only the
    // microphone track. The caller proves microphone samples were appended;
    // keep that playable track without rejecting an otherwise valid voice take.
    if audioTracks.count == 1 && allowSingleMicrophoneTrack { return }
    guard audioTracks.count == 2 else {
        throw SingleWindowRecordingError(description: "Expected system and microphone audio tracks before mixing; found \(audioTracks.count)")
    }
    let audioComposition = AVMutableComposition()
    var mixInputs: [AVMutableAudioMixInputParameters] = []
    for sourceTrack in audioTracks {
        guard let track = audioComposition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) else {
            throw SingleWindowRecordingError(description: "Cannot create audio mix track")
        }
        let range = try await sourceTrack.load(.timeRange)
        do { try track.insertTimeRange(range, of: sourceTrack, at: range.start) }
        catch { throw SingleWindowRecordingError(description: "Cannot insert audio track \(sourceTrack.trackID): \(error)") }
        let parameters = AVMutableAudioMixInputParameters(track: track)
        parameters.setVolume(0.5, at: .zero)
        mixInputs.append(parameters)
    }
    let mix = AVMutableAudioMix()
    mix.inputParameters = mixInputs
    let mixedAudioURL = url.deletingPathExtension().appendingPathExtension("mixed-\(UUID().uuidString).m4a")
    let mergedURL = url.deletingPathExtension().appendingPathExtension("mixed-\(UUID().uuidString).mp4")
    defer {
        try? FileManager.default.removeItem(at: mixedAudioURL)
        try? FileManager.default.removeItem(at: mergedURL)
    }
    guard let audioExport = AVAssetExportSession(asset: audioComposition, presetName: AVAssetExportPresetAppleM4A) else {
        throw SingleWindowRecordingError(description: "Cannot initialize microphone/system audio mix")
    }
    audioExport.audioMix = mix
    // Leave room in the daemon's 45-second stop budget for stream shutdown,
    // writer finalization, and the final file replacement. Both exports share
    // this deadline instead of each receiving a fresh timeout.
    let exportDeadline = DispatchTime.now() + 25
    do { try await singleWindowExport(audioExport, to: mixedAudioURL, as: .m4a, deadline: exportDeadline) }
    catch { throw SingleWindowRecordingError(description: "Microphone/system audio mix failed: \(error)") }
    let composition = AVMutableComposition()
    let mixedAsset = AVURLAsset(url: mixedAudioURL)
    // AVAssetTrack does not keep its originating asset alive. Hold both assets
    // through asynchronous export, including optimized helper builds.
    defer { withExtendedLifetime((source, mixedAsset)) {} }
    guard let videoSource = try await source.loadTracks(withMediaType: .video).first,
          let video = composition.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid),
          let audioSource = try await mixedAsset.loadTracks(withMediaType: .audio).first,
          let audio = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) else {
        throw SingleWindowRecordingError(description: "Cannot assemble mixed microphone recording")
    }
    let videoRange = try await videoSource.load(.timeRange)
    do { try video.insertTimeRange(videoRange, of: videoSource, at: .zero) }
    catch { throw SingleWindowRecordingError(description: "Cannot insert video track: \(error)") }
    video.preferredTransform = try await videoSource.load(.preferredTransform)
    let audioRange = try await audioSource.load(.timeRange)
    do { try audio.insertTimeRange(audioRange, of: audioSource, at: .zero) }
    catch { throw SingleWindowRecordingError(description: "Cannot insert mixed audio track: \(error)") }
    guard let export = AVAssetExportSession(asset: composition, presetName: AVAssetExportPresetPassthrough) else {
        throw SingleWindowRecordingError(description: "Cannot initialize mixed recording export")
    }
    export.shouldOptimizeForNetworkUse = true
    export.timeRange = CMTimeRange(start: .zero, duration: videoRange.duration)
    do { try await singleWindowExport(export, to: mergedURL, as: .mp4, deadline: exportDeadline) }
    catch { throw SingleWindowRecordingError(description: "Mixed recording export failed: \(error)") }
    _ = try FileManager.default.replaceItemAt(url, withItemAt: mergedURL)
}

@available(macOS 15.0, *)
private func singleWindowExport(_ session: AVAssetExportSession, to url: URL, as fileType: AVFileType, deadline: DispatchTime) async throws {
    guard DispatchTime.now() < deadline else {
        throw SingleWindowRecordingError(description: "Timed out mixing microphone/system audio; the original take was preserved")
    }
    let timeout = DispatchWorkItem { session.cancelExport() }
    DispatchQueue.global(qos: .utility).asyncAfter(deadline: deadline, execute: timeout)
    defer { timeout.cancel() }
    do {
        try await session.export(to: url, as: fileType)
    } catch {
        if DispatchTime.now() >= deadline {
            throw SingleWindowRecordingError(description: "Timed out mixing microphone/system audio; the original take was preserved")
        }
        throw error
    }
}
