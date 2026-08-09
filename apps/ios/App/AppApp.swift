import SwiftUI

@main
struct AppApp: App {
    private var authManager: AuthManager { .shared }

    init() {
        // Errors / crash / perf (Sentry) + product analytics (PostHog). Each SDK
        // is a no-op unless its key is configured (see ObservabilityConfig), so
        // this is safe to call unconditionally on a fresh checkout.
        Observability.start()
    }

    var body: some Scene {
        WindowGroup {
            Group {
                if authManager.isLoading {
                    ProgressView()
                } else if authManager.isAuthenticated {
                    AppTabView()
                } else {
                    LoginView()
                }
            }
            .task {
                await authManager.restoreSession()
            }
        }
    }
}
