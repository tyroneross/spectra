import AppKit
import SwiftUI

/// Spectra's spectral-ribbon identity. Keep the mark quiet beside a window title.
struct SpectraBrandMark: View {
    var size: CGFloat = 32

    var body: some View {
        Group {
            if let image = NSImage(named: NSImage.Name("SpectraMark")) {
                Image(nsImage: image)
                    .resizable()
                    .interpolation(.high)
                    .scaledToFit()
            } else {
                // Keeps command-line previews usable when an asset catalog is absent.
                ZStack {
                    RoundedRectangle(cornerRadius: size * 0.22, style: .continuous)
                        .fill(Color(red: 0.055, green: 0.065, blue: 0.10))
                    Image(systemName: "s.circle")
                        .font(.system(size: size * 0.60, weight: .medium))
                        .foregroundStyle(Color(red: 0.506, green: 0.549, blue: 0.973))
                }
            }
        }
        .frame(width: size, height: size)
        .accessibilityLabel("Spectra")
    }
}
