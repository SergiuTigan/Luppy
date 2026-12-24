package com.tigan.dobbypet.data.repository

import com.tigan.dobbypet.data.local.TokenManager
import com.tigan.dobbypet.data.remote.api.AuthApi
import com.tigan.dobbypet.data.remote.dto.AuthUser
import com.tigan.dobbypet.data.remote.dto.LoginRequest
import com.tigan.dobbypet.data.remote.dto.RefreshTokenRequest
import com.tigan.dobbypet.domain.model.AccountStatus
import com.tigan.dobbypet.domain.model.User
import com.tigan.dobbypet.domain.model.UserRole
import timber.log.Timber
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class AuthRepository @Inject constructor(
    private val authApi: AuthApi,
    private val tokenManager: TokenManager,
) {

    /**
     * Log in with email/password. Stores tokens and returns the authenticated [User].
     */
    suspend fun login(email: String, password: String): User {
        Timber.d("AuthRepository: login email=$email")
        val response = authApi.login(LoginRequest(email = email, password = password))

        tokenManager.accessToken = response.accessToken
        tokenManager.refreshToken = response.refreshToken

        Timber.d("AuthRepository: login success, user=${response.user.email} role=${response.user.role}")
        return response.user.toDomain()
    }

    /**
     * Fetch current user from /auth/me. Used to restore session on app launch.
     */
    suspend fun fetchCurrentUser(): User {
        Timber.d("AuthRepository: fetchCurrentUser")
        return authApi.me().toDomain()
    }

    /**
     * Log out. Sends refresh token to backend and clears local tokens.
     */
    suspend fun logout() {
        Timber.d("AuthRepository: logout")
        try {
            val refreshToken = tokenManager.refreshToken
            if (refreshToken != null) {
                authApi.logout(RefreshTokenRequest(refreshToken = refreshToken))
            }
        } catch (e: Exception) {
            Timber.w(e, "AuthRepository: logout API call failed (non-fatal)")
        } finally {
            tokenManager.clearTokens()
        }
    }

    /**
     * Whether we have stored tokens (i.e. potentially restorable session).
     */
    val hasTokens: Boolean get() = tokenManager.hasTokens

    private fun AuthUser.toDomain() = User(
        id = id,
        email = email,
        firstName = firstName,
        lastName = lastName,
        role = UserRole.fromString(role),
        status = AccountStatus.fromString(status),
    )
}
