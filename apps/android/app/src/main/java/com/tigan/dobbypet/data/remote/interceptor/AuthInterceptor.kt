package com.tigan.dobbypet.data.remote.interceptor

import com.tigan.dobbypet.data.local.TokenManager
import com.tigan.dobbypet.data.remote.dto.RefreshTokenRequest
import com.tigan.dobbypet.data.remote.dto.TokenResponse
import com.squareup.moshi.Moshi
import okhttp3.Interceptor
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import timber.log.Timber
import javax.inject.Inject
import javax.inject.Singleton

/**
 * OkHttp interceptor that:
 * 1. Attaches the Bearer access token to every request.
 * 2. On 401, attempts a single token refresh via POST /api/v1/auth/refresh.
 * 3. Retries the original request with the new access token.
 * 4. If refresh fails, clears tokens (forcing re-login).
 *
 * Thread-safe: a [synchronized] block guards the refresh so that concurrent 401s only
 * trigger one refresh; other threads reuse the freshly rotated token.
 */
@Singleton
class AuthInterceptor @Inject constructor(
    private val tokenManager: TokenManager,
    private val moshi: Moshi,
) : Interceptor {

    private val lock = Any()
    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    override fun intercept(chain: Interceptor.Chain): Response {
        val originalRequest = chain.request()

        // Skip auth header for login and refresh endpoints
        if (originalRequest.isAuthEndpoint()) {
            return chain.proceed(originalRequest)
        }

        val accessToken = tokenManager.accessToken
        val authenticatedRequest = originalRequest.withBearerToken(accessToken)
        val response = chain.proceed(authenticatedRequest)

        if (response.code != 401) {
            return response
        }

        // 401 received - attempt token refresh
        Timber.d("AuthInterceptor: 401 received, attempting token refresh")

        synchronized(lock) {
            // Check if another thread already refreshed
            val currentToken = tokenManager.accessToken
            if (currentToken != accessToken && currentToken != null) {
                // Token was already refreshed by another thread
                response.close()
                return chain.proceed(originalRequest.withBearerToken(currentToken))
            }

            val refreshToken = tokenManager.refreshToken
            if (refreshToken == null) {
                Timber.w("AuthInterceptor: no refresh token available, clearing session")
                tokenManager.clearTokens()
                return response
            }

            val newTokens = performTokenRefresh(chain, refreshToken)
            if (newTokens != null) {
                Timber.d("AuthInterceptor: token refresh successful")
                tokenManager.accessToken = newTokens.accessToken
                tokenManager.refreshToken = newTokens.refreshToken

                response.close()
                return chain.proceed(originalRequest.withBearerToken(newTokens.accessToken))
            } else {
                Timber.w("AuthInterceptor: token refresh failed, clearing session")
                tokenManager.clearTokens()
                return response
            }
        }
    }

    private fun performTokenRefresh(chain: Interceptor.Chain, refreshToken: String): TokenResponse? {
        return try {
            val refreshBody = RefreshTokenRequest(refreshToken = refreshToken)
            val adapter = moshi.adapter(RefreshTokenRequest::class.java)
            val json = adapter.toJson(refreshBody)

            val baseUrl = chain.request().url.scheme + "://" + chain.request().url.host
            val refreshRequest = Request.Builder()
                .url("$baseUrl/api/v1/auth/refresh")
                .post(json.toRequestBody(jsonMediaType))
                .header("Content-Type", "application/json")
                .build()

            val refreshResponse = chain.proceed(refreshRequest)

            if (refreshResponse.isSuccessful) {
                val responseBody = refreshResponse.body?.string()
                refreshResponse.close()
                if (responseBody != null) {
                    val responseAdapter = moshi.adapter(TokenResponse::class.java)
                    responseAdapter.fromJson(responseBody)
                } else {
                    null
                }
            } else {
                refreshResponse.close()
                null
            }
        } catch (e: Exception) {
            Timber.e(e, "AuthInterceptor: refresh request failed")
            null
        }
    }

    private fun Request.isAuthEndpoint(): Boolean {
        val path = url.encodedPath
        return path.endsWith("/auth/login") || path.endsWith("/auth/refresh")
    }

    private fun Request.withBearerToken(token: String?): Request {
        if (token.isNullOrBlank()) return this
        return newBuilder()
            .header("Authorization", "Bearer $token")
            .build()
    }
}
