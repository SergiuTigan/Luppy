import Foundation

/// Build-environment configuration.
///
/// Selected at compile time via the `API_TEST` Swift active-compilation condition,
/// set per build configuration in `project.yml`:
///   - App     (prod) → Debug / Release            → hits api.example.com
///   - Testapp (test) → Debug-Test / Release-Test  → hits api-test.example.com  (defines API_TEST)
///
/// The two apps ship with different bundle ids + display names, so they install
/// side by side.
///
/// PLACEHOLDER HOSTS — replace `example.com` with your real API hosts.
enum AppConfig {
    #if API_TEST
    static let baseURL = "https://api-test.example.com"
    static let environment = "test"
    static let serverDisplay = "api-test.example.com"
    #else
    static let baseURL = "https://api.example.com"
    static let environment = "prod"
    static let serverDisplay = "api.example.com"
    #endif

    /// True when running the Testapp (test) build. Use to show a test badge, etc.
    static var isTest: Bool { environment == "test" }
}
