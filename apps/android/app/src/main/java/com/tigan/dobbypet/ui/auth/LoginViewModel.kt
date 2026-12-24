package com.tigan.dobbypet.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.tigan.dobbypet.data.repository.AuthRepository
import com.tigan.dobbypet.domain.model.User
import com.tigan.dobbypet.observability.Analytics
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import timber.log.Timber
import javax.inject.Inject

data class LoginUiState(
    val email: String = "",
    val password: String = "",
    val isLoading: Boolean = false,
    val isRestoringSession: Boolean = true,
    val isAuthenticated: Boolean = false,
    val user: User? = null,
    val errorMessage: String? = null,
) {
    val isFormValid: Boolean
        get() = email.isNotBlank() && password.isNotBlank()
}

@HiltViewModel
class LoginViewModel @Inject constructor(
    private val authRepository: AuthRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow(LoginUiState())
    val uiState: StateFlow<LoginUiState> = _uiState.asStateFlow()

    fun onEmailChange(email: String) {
        _uiState.update { it.copy(email = email, errorMessage = null) }
    }

    fun onPasswordChange(password: String) {
        _uiState.update { it.copy(password = password, errorMessage = null) }
    }

    /**
     * Attempt to restore a previous session from stored tokens.
     */
    fun tryRestoreSession() {
        if (!authRepository.hasTokens) {
            _uiState.update { it.copy(isRestoringSession = false) }
            return
        }

        viewModelScope.launch {
            try {
                Timber.d("LoginViewModel: restoring session...")
                val user = authRepository.fetchCurrentUser()
                Analytics.identify(user)
                _uiState.update {
                    it.copy(
                        isRestoringSession = false,
                        isAuthenticated = true,
                        user = user,
                    )
                }
                Timber.d("LoginViewModel: session restored for ${user.email}")
            } catch (e: Exception) {
                Timber.w(e, "LoginViewModel: session restore failed")
                _uiState.update {
                    it.copy(
                        isRestoringSession = false,
                        isAuthenticated = false,
                        user = null,
                    )
                }
            }
        }
    }

    /**
     * Login with email and password.
     */
    fun login() {
        val state = _uiState.value
        if (!state.isFormValid || state.isLoading) return

        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            try {
                val user = authRepository.login(
                    email = state.email.trim(),
                    password = state.password,
                )
                Analytics.identify(user)
                _uiState.update {
                    it.copy(
                        isLoading = false,
                        isAuthenticated = true,
                        user = user,
                    )
                }
                Timber.d("LoginViewModel: login success for ${user.email}")
            } catch (e: Exception) {
                Timber.e(e, "LoginViewModel: login failed")
                val message = when {
                    e.message?.contains("401") == true -> "Incorrect email or password"
                    e.message?.contains("timeout", ignoreCase = true) == true -> "The connection timed out"
                    e.message?.contains("Unable to resolve host") == true -> "No internet connection"
                    else -> "Sign-in failed. Please try again."
                }
                _uiState.update {
                    it.copy(
                        isLoading = false,
                        errorMessage = message,
                    )
                }
            }
        }
    }

    /**
     * Logout and clear session.
     */
    fun logout() {
        viewModelScope.launch {
            try {
                authRepository.logout()
            } catch (e: Exception) {
                Timber.w(e, "LoginViewModel: logout error (non-fatal)")
            }
            Analytics.reset()
            _uiState.update {
                LoginUiState(isRestoringSession = false)
            }
        }
    }
}
