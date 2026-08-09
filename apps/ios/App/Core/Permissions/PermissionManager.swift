import Foundation

/// Mirrors a CASL-style ability model — driven by the permissions array from the
/// login / me response. Enforcement is ALWAYS server-side; this only gates UI.
///
/// `CASLSubject` is intentionally generic. Add your domain subjects (e.g.
/// `case Order, Invoice, Project`) as you build features, mirroring the backend.

enum CASLAction: String, Codable {
    case manage, create, read, update, delete
}

enum CASLSubject: String, Codable {
    case all
    case User
    case Organization
    case Role
    // Add domain subjects here, mirroring the backend ability definitions.
}

/// Permission rule received from backend login/me response.
struct PermissionRule: Codable, Equatable {
    let action: String
    let subject: String
}

/// Role info received from backend.
struct RoleInfo: Codable, Equatable {
    let slug: String
    let name: String
}

struct PermissionManager {
    let permissions: [PermissionRule]

    func can(_ action: CASLAction, _ subject: CASLSubject) -> Bool {
        // "manage all" short-circuit
        if permissions.contains(where: { $0.action == "manage" && $0.subject == "all" }) {
            return true
        }

        // "manage <subject>" grants all actions on that subject
        if permissions.contains(where: { $0.action == "manage" && $0.subject == subject.rawValue }) {
            return true
        }

        return permissions.contains { $0.action == action.rawValue && $0.subject == subject.rawValue }
    }

    /// Whether this user has full admin access.
    var isAdmin: Bool {
        permissions.contains { $0.action == "manage" && $0.subject == "all" }
    }
}
