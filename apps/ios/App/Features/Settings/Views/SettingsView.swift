import SwiftUI

/// Placeholder Settings screen. Wires up sign-out against `AuthManager` and
/// shows the active environment. Add real settings rows as features land.
struct SettingsView: View {
    @State private var showLogoutConfirm = false
    private var authManager: AuthManager { .shared }

    var body: some View {
        Form {
            Section("General") {
                LabeledContent("Environment", value: AppConfig.environment)
                LabeledContent("Server", value: AppConfig.serverDisplay)
            }

            Section {
                Button(role: .destructive) {
                    showLogoutConfirm = true
                } label: {
                    Label("Sign out", systemImage: "rectangle.portrait.and.arrow.right")
                }
            }
        }
        .navigationTitle("Settings")
        .confirmationDialog(
            "Sign out of your account?",
            isPresented: $showLogoutConfirm,
            titleVisibility: .visible
        ) {
            Button("Sign out", role: .destructive) {
                authManager.logout()
            }
            Button("Cancel", role: .cancel) {}
        }
    }
}

#Preview {
    NavigationStack { SettingsView() }
}
