import Foundation

/// Central API configuration. All feature `Service` actors route their requests
/// through `authenticatedData(for:)` and decode with `makeDecoder()`.
enum APIClient {
    static let baseURL = AppConfig.baseURL

    /// Perform authenticated request with automatic 401 → token refresh → retry.
    ///
    /// On a `401` it asks `AuthInterceptor` to refresh (coalesced across
    /// concurrent callers), then retries once with the new token. A second
    /// `401` forces a logout (token is invalid/revoked).
    static func authenticatedData(for request: URLRequest) async throws -> (Data, URLResponse) {
        let (data, response) = try await URLSession.shared.data(for: request)

        guard let http = response as? HTTPURLResponse, http.statusCode == 401 else {
            return (data, response)
        }

        // 401 — try refreshing token
        do {
            try await AuthInterceptor.shared.refreshIfNeeded()
        } catch {
            // Refresh failed (expired/revoked) — force logout → LoginView
            await AuthManager.shared.logout()
            throw error
        }

        // Retry with new token
        var retry = request
        if let token = KeychainService.shared.accessToken {
            retry.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        let (retryData, retryResponse) = try await URLSession.shared.data(for: retry)

        // If retry also 401, token is invalid — force logout
        if let retryHttp = retryResponse as? HTTPURLResponse, retryHttp.statusCode == 401 {
            await AuthManager.shared.logout()
            throw APIError.tokenExpired
        }

        return (retryData, retryResponse)
    }

    /// Shared JSON decoder that handles ISO 8601 dates with fractional seconds.
    /// Many backends return dates like `2024-01-15T10:30:00.123Z` which the
    /// standard `.iso8601` strategy cannot parse.
    static func makeDecoder() -> JSONDecoder {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .custom { decoder in
            let container = try decoder.singleValueContainer()
            let string = try container.decode(String.self)

            // Try with fractional seconds first (most common)
            let withFrac = ISO8601DateFormatter()
            withFrac.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
            if let date = withFrac.date(from: string) { return date }

            // Fallback: without fractional seconds
            let withoutFrac = ISO8601DateFormatter()
            withoutFrac.formatOptions = [.withInternetDateTime]
            if let date = withoutFrac.date(from: string) { return date }

            throw DecodingError.dataCorruptedError(
                in: container,
                debugDescription: "Cannot decode date: \(string)"
            )
        }
        return decoder
    }
}
