import SwiftUI

/// Placeholder Profile screen. Shows the authenticated user from `AuthManager`.
struct ProfileView: View {
    private var authManager: AuthManager { .shared }

    var body: some View {
        Form {
            if let user = authManager.currentUser {
                Section("Account") {
                    LabeledContent("Name", value: user.fullName.isEmpty ? "—" : user.fullName)
                    LabeledContent("Email", value: user.email)
                    LabeledContent("Role", value: user.role.name)
                }
            } else {
                ContentUnavailableView(
                    "Not signed in",
                    systemImage: "person.crop.circle.badge.questionmark"
                )
            }
        }
        .navigationTitle("Profile")
    }
}

#Preview {
    NavigationStack { ProfileView() }
}
