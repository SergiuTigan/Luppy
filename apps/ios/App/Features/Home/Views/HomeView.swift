import SwiftUI

/// Placeholder Home screen. Replace with your first feature.
struct HomeView: View {
    var body: some View {
        ContentUnavailableView {
            Label("Home", systemImage: "house")
        } description: {
            Text("Your home screen goes here.")
        }
        .navigationTitle("Home")
    }
}

#Preview {
    NavigationStack { HomeView() }
}
