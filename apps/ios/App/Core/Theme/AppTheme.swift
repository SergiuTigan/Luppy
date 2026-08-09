import SwiftUI

/// Centralized design tokens.
///
/// ⚠️ PLACEHOLDER THEME — neutral, system-driven defaults only. Replace the
/// palette / spacing / radius scale during the design phase. Colors are semantic
/// (system colors + the asset-catalog `AccentColor`) so the app already adapts
/// to light/dark mode and Dynamic Type out of the box.
enum AppTheme {
    // MARK: - Colors

    enum Colors {
        static let primary = Color.accentColor
        static let background = Color(.systemBackground)
        static let secondaryBackground = Color(.secondarySystemBackground)
        static let groupedBackground = Color(.systemGroupedBackground)
        static let label = Color(.label)
        static let secondaryLabel = Color(.secondaryLabel)
        static let destructive = Color.red
        static let success = Color.green
        static let warning = Color.orange

        /// Resolve a hex colour, falling back to the accent colour.
        static func custom(hex: String?) -> Color {
            guard let hex, let color = Color(hex: hex) else { return .accentColor }
            return color
        }
    }

    // MARK: - Spacing (8pt grid)

    enum Spacing {
        static let xxs: CGFloat = 2
        static let xs: CGFloat = 4
        static let sm: CGFloat = 8
        static let md: CGFloat = 12
        static let lg: CGFloat = 16
        static let xl: CGFloat = 24
        static let xxl: CGFloat = 32
    }

    // MARK: - Corner Radius

    enum CornerRadius {
        static let sm: CGFloat = 6
        static let md: CGFloat = 10
        static let lg: CGFloat = 16
    }
}
