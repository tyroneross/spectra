import Foundation

@main struct MicrophoneMixFixture {
    static func main() async {
        do {
            try await singleWindowMixAudioTracks(at: URL(fileURLWithPath: CommandLine.arguments[1]), allowSingleMicrophoneTrack: CommandLine.arguments.count > 2)
        } catch {
            fputs("\(error)\n", stderr)
            exit(1)
        }
    }
}
