import Foundation

/// Actor-based token refresh coordinator.
/// Ensures only one refresh happens at a time across concurrent requests.
actor AuthInterceptor {
    static let shared = AuthInterceptor()

    private var isRefreshing = false
    private var refreshContinuations: [CheckedContinuation<Void, Error>] = []

    /// Call before retrying a 401 response. Refreshes tokens once, coalescing concurrent callers.
    func refreshIfNeeded() async throws {
        if isRefreshing {
            try await withCheckedThrowingContinuation { continuation in
                refreshContinuations.append(continuation)
            }
            return
        }

        isRefreshing = true
        defer {
            isRefreshing = false
            let continuations = refreshContinuations
            refreshContinuations.removeAll()
            for c in continuations {
                c.resume()
            }
        }

        guard let refreshToken = KeychainService.shared.refreshToken else {
            throw APIError.authRequired
        }

        let url = URL(string: "\(APIClient.baseURL)/api/v1/auth/refresh")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONEncoder().encode(["refreshToken": refreshToken])

        let (data, response) = try await URLSession.shared.data(for: request)

        guard let httpResponse = response as? HTTPURLResponse,
              httpResponse.statusCode == 200 else {
            KeychainService.shared.clearTokens()
            throw APIError.tokenExpired
        }

        struct TokenResponse: Decodable {
            let accessToken: String
            let refreshToken: String
        }

        let tokens = try JSONDecoder().decode(TokenResponse.self, from: data)
        KeychainService.shared.accessToken = tokens.accessToken
        KeychainService.shared.refreshToken = tokens.refreshToken
    }
}
