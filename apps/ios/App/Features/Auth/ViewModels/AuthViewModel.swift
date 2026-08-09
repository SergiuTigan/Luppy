import Foundation
import Observation

/// Drives the login form. Owns its own `isLoading` spinner (the app-level
/// `AuthManager.isLoading` is reserved for the launch session-restore splash).
@Observable
final class AuthViewModel {
    var email = ""
    var password = ""
    var isLoading = false
    var errorMessage: String?

    private let log = AppLogger.shared

    var isFormValid: Bool {
        !email.isEmpty && password.count >= 6
    }

    func login() async {
        log.log("AuthViewModel.login: email=\(email) passwordLen=\(password.count)")
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }

        do {
            try await AuthManager.shared.login(email: email, password: password)
            log.log("AuthViewModel.login: success")
        } catch let error as APIError {
            log.log("AuthViewModel.login: APIError=\(error.errorDescription ?? "nil")", level: .error)
            errorMessage = error.errorDescription
        } catch {
            log.log("AuthViewModel.login: error=\(error)", level: .error)
            errorMessage = error.localizedDescription
        }
    }
}
