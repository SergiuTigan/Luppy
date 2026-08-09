import SwiftUI

/// Tab identifiers for the post-login shell.
enum AppTab: String, Hashable {
    case home, profile, settings
}

/// Generic 3-tab shell shown after authentication. Each tab is its own
/// `NavigationStack` so feature views can push destinations independently.
/// Add tabs / gate them with `PermissionManager.can(...)` as features land.
struct AppTabView: View {
    @State private var selectedTab: AppTab = .home

    var body: some View {
        TabView(selection: $selectedTab) {
            NavigationStack {
                HomeView()
            }
            .tabItem {
                Label("Home", systemImage: "house.fill")
            }
            .tag(AppTab.home)

            NavigationStack {
                ProfileView()
            }
            .tabItem {
                Label("Profile", systemImage: "person.crop.circle.fill")
            }
            .tag(AppTab.profile)

            NavigationStack {
                SettingsView()
            }
            .tabItem {
                Label("Settings", systemImage: "gearshape.fill")
            }
            .tag(AppTab.settings)
        }
    }
}

#Preview {
    AppTabView()
}
