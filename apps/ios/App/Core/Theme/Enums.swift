import Foundation

/// Backend-mirrored enums live here. Mirror each backend enum 1:1 and give it a
/// `displayName` + `id` so it can drive SwiftUI pickers directly.
///
/// This file ships with only `AccountStatus` as a worked example — add your own
/// domain enums alongside it as features land.

/// Account lifecycle status (mirror of the backend `AccountStatus`).
enum AccountStatus: String, Codable, CaseIterable, Identifiable {
    case ACTIVE
    case INVITED
    case SUSPENDED
    case DEACTIVATED

    var id: String { rawValue }

    var displayName: String {
        switch self {
        case .ACTIVE: "Active"
        case .INVITED: "Invited"
        case .SUSPENDED: "Suspended"
        case .DEACTIVATED: "Deactivated"
        }
    }

    /// SF Symbol representing the status.
    var icon: String {
        switch self {
        case .ACTIVE: "checkmark.circle.fill"
        case .INVITED: "envelope.fill"
        case .SUSPENDED: "pause.circle.fill"
        case .DEACTIVATED: "xmark.circle.fill"
        }
    }
}
