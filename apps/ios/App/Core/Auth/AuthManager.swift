import Foundation
import Observation

/// Manages authentication state: login, logout, token refresh, session restore.
///
/// Backed by a generic REST contract:
///   - `POST /api/v1/auth/login`           → { accessToken, refreshToken, user }
///   - `POST /api/v1/auth/refresh`         → { accessToken, refreshToken }   (AuthInterceptor)
///   - `POST /api/v1/auth/logout`          → fire-and-forget
///   - `POST /api/v1/auth/forgot-password` → emails a web reset link
///   - `GET  /api/v1/auth/me`              → AuthUser
///
/// Adjust the endpoints / DTOs below to match your backend.
@Observable
final class AuthManager {
    static let shared = AuthManager()

    var isAuthenticated = false
    var currentUser: AuthUser?
    var isLoading = false
    var error: APIError?

    private let keychain = KeychainService.shared
    private let log = AppLogger.shared
    private var baseURL: String { APIClient.baseURL }

    private init() {}

    /// Current user's permissions from login/me response.
    var permissions: [PermissionRule] {
        currentUser?.permissions ?? []
    }

    /// Convenience PermissionManager for current user.
    var permissionManager: PermissionManager {
        PermissionManager(permissions: permissions)
    }

    // MARK: - Session Restore

    /// Attempt to restore session from Keychain on app launch.
    @MainActor
    func restoreSession() async {
        log.log("restoreSession: hasTokens=\(keychain.hasTokens)")
        guard keychain.hasTokens else {
            log.log("restoreSession: no tokens, skipping")
            return
        }

        isLoading = true
        defer { isLoading = false }

        do {
            let user = try await fetchCurrentUser()
            currentUser = user
            isAuthenticated = true
            identifyForObservability(user)
            log.log("restoreSession: success, user=\(user.email)")
        } catch {
            log.log("restoreSession: failed — \(error)", level: .error)
            keychain.clearTokens()
            isAuthenticated = false
            currentUser = nil
        }
    }

    // MARK: - Login

    @MainActor
    func login(email: String, password: String) async throws {
        log.log("login: email=\(email)")
        // NOTE: don't toggle the app-level `isLoading` here — AppApp swaps
        // LoginView for a splash while it's true, which remounts LoginView on
        // failure and wipes the error message. The login button drives its own
        // spinner via AuthViewModel.isLoading.
        error = nil

        let url = URL(string: "\(baseURL)/api/v1/auth/login")!
        log.log("login: POST \(url.absoluteString)")

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")

        let body = LoginRequest(email: email, password: password)
        request.httpBody = try JSONEncoder().encode(body)

        let (data, response) = try await URLSession.shared.data(for: request)

        guard let httpResponse = response as? HTTPURLResponse else {
            log.log("login: not HTTPURLResponse", level: .error)
            throw APIError.unknown("Invalid response")
        }

        log.log("login: status=\(httpResponse.statusCode)")

        guard httpResponse.statusCode == 200 || httpResponse.statusCode == 201 else {
            let responseBody = String(data: data, encoding: .utf8) ?? "(non-utf8)"
            log.log("login: error body=\(responseBody)", level: .error)

            // Try to parse error code from response
            let errorBody = try? JSONDecoder().decode(APIErrorResponse.self, from: data)
            log.log("login: errorCode=\(errorBody?.errorCode ?? "nil"), message=\(errorBody?.message ?? "nil")", level: .error)

            let apiError: APIError
            if let code = errorBody?.errorCode, code != "UNAUTHORIZED" {
                apiError = APIError.from(code: code)
            } else if httpResponse.statusCode == 401 {
                // A failed login with no specific code = wrong email/password.
                apiError = .invalidCredentials
            } else {
                apiError = APIError.from(statusCode: httpResponse.statusCode, message: errorBody?.message)
            }
            self.error = apiError
            throw apiError
        }

        let responseBody = String(data: data, encoding: .utf8) ?? "(non-utf8)"
        log.log("login: success body=\(String(responseBody.prefix(200)))")

        let decoder = JSONDecoder()
        let authResponse = try decoder.decode(AuthResponse.self, from: data)

        keychain.accessToken = authResponse.accessToken
        keychain.refreshToken = authResponse.refreshToken
        currentUser = authResponse.user
        isAuthenticated = true
        identifyForObservability(authResponse.user)

        log.log("login: authenticated user=\(authResponse.user.email) role=\(authResponse.user.role.slug)")
    }

    // MARK: - Password reset

    /// Request a password-reset email. Always resolves (no account enumeration);
    /// the emailed link opens the web reset page.
    func requestPasswordReset(email: String) async throws {
        let url = URL(string: "\(baseURL)/api/v1/auth/forgot-password")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONEncoder().encode(["email": email])
        _ = try await URLSession.shared.data(for: request)
    }

    // MARK: - Logout

    @MainActor
    func logout() {
        log.log("logout")

        // Capture tokens before clearing
        let refreshToken = keychain.refreshToken
        let token = keychain.accessToken

        // Clear state immediately — UI switches to LoginView
        keychain.clearTokens()
        isAuthenticated = false
        currentUser = nil
        Observability.clearIdentity()

        // Fire-and-forget: notify server (non-blocking)
        if let refreshToken, let token {
            let url = URL(string: "\(baseURL)/api/v1/auth/logout")!
            var request = URLRequest(url: url)
            request.httpMethod = "POST"
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
            request.httpBody = try? JSONEncoder().encode(["refreshToken": refreshToken])
            Task { _ = try? await URLSession.shared.data(for: request) }
        }

        log.log("logout: done")
    }

    // MARK: - Observability identity

    /// Tie the authenticated user to Sentry + PostHog. No-op when disabled.
    private func identifyForObservability(_ user: AuthUser) {
        Observability.identify(
            userId: user.id,
            email: user.email,
            role: user.role.slug
        )
    }

    // MARK: - Fetch Current User

    private func fetchCurrentUser() async throws -> AuthUser {
        let url = URL(string: "\(baseURL)/api/v1/auth/me")!
        log.log("fetchCurrentUser: GET \(url.absoluteString)")

        var request = URLRequest(url: url)
        request.setValue("Bearer \(keychain.accessToken ?? "")", forHTTPHeaderField: "Authorization")

        let (data, response) = try await APIClient.authenticatedData(for: request)

        guard let httpResponse = response as? HTTPURLResponse else {
            throw APIError.authRequired
        }

        log.log("fetchCurrentUser: status=\(httpResponse.statusCode)")

        guard httpResponse.statusCode == 200 else {
            let body = String(data: data, encoding: .utf8) ?? ""
            log.log("fetchCurrentUser: error body=\(body)", level: .error)
            throw APIError.authRequired
        }

        return try JSONDecoder().decode(AuthUser.self, from: data)
    }
}

// MARK: - DTOs

struct LoginRequest: Encodable {
    let email: String
    let password: String
}

struct AuthResponse: Decodable {
    let accessToken: String
    let refreshToken: String
    let user: AuthUser
}

/// Generic authenticated user. Extend with your own profile fields.
struct AuthUser: Decodable, Equatable {
    let id: String
    let email: String
    let firstName: String
    let lastName: String
    let role: RoleInfo
    let permissions: [PermissionRule]

    var fullName: String { "\(firstName) \(lastName)".trimmingCharacters(in: .whitespaces) }
}

/// For parsing error responses from the API.
struct APIErrorResponse: Decodable {
    let statusCode: Int?
    let message: String?
    let errorCode: String?
    let error: String?
}
