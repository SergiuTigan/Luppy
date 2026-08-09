import Foundation

/// Maps API error codes from the backend to typed Swift errors.
///
/// Keep the `errorCode` strings in sync with your backend's error-code
/// registry. The cases below are a GENERIC starter set (auth + generic HTTP);
/// add domain-specific codes as your API grows.
enum APIError: LocalizedError {
    // Auth
    case invalidCredentials      // AUTH_001
    case accountLocked           // ACCOUNT_LOCKED
    case tokenExpired            // AUTH_002
    case tokenRevoked            // AUTH_003
    case insufficientPermissions // AUTH_004
    case authRequired

    // Generic
    case notFound
    case conflict(String)
    case validationError(String)
    case serverError(Int)
    case networkError(Error)
    case unknown(String)

    var errorDescription: String? {
        switch self {
        case .invalidCredentials: "Invalid email or password"
        case .accountLocked: "Account locked after too many attempts. Reset your password via \"Forgot password?\"."
        case .tokenExpired: "Your session has expired"
        case .tokenRevoked: "Your session was revoked"
        case .insufficientPermissions: "You don't have permission to do that"
        case .authRequired: "Authentication required"
        case .notFound: "Resource not found"
        case .conflict(let msg): msg
        case .validationError(let msg): msg
        case .serverError(let code): "Server error (\(code))"
        case .networkError(let err): err.localizedDescription
        case .unknown(let msg): msg
        }
    }

    /// Parse error code string from API response body.
    static func from(code: String) -> APIError {
        switch code {
        case "AUTH_001": .invalidCredentials
        case "ACCOUNT_LOCKED": .accountLocked
        case "AUTH_002": .tokenExpired
        case "AUTH_003": .tokenRevoked
        case "AUTH_004": .insufficientPermissions
        default: .unknown(code)
        }
    }

    /// Parse from HTTP status code when no error code available.
    static func from(statusCode: Int, message: String? = nil) -> APIError {
        switch statusCode {
        case 400: .validationError(message ?? "Invalid request")
        case 401: .authRequired
        case 403: .insufficientPermissions
        case 404: .notFound
        case 409: .conflict(message ?? "Resource already exists")
        case 422: .validationError(message ?? "Validation error")
        default: .serverError(statusCode)
        }
    }

    /// Parse from response body data + status code.
    /// Tries to extract errorCode and message from the JSON body.
    static func from(data: Data, statusCode: Int) -> APIError {
        if let parsed = try? JSONDecoder().decode(APIErrorResponse.self, from: data) {
            if let code = parsed.errorCode {
                let mapped = APIError.from(code: code)
                if case .unknown = mapped {
                    return .from(statusCode: statusCode, message: parsed.message)
                }
                return mapped
            }
            return .from(statusCode: statusCode, message: parsed.message)
        }
        return .from(statusCode: statusCode)
    }
}
