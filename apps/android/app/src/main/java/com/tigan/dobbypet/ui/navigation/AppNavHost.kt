package com.tigan.dobbypet.ui.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.tigan.dobbypet.domain.model.UserRole
import com.tigan.dobbypet.observability.Analytics
import com.tigan.dobbypet.ui.auth.LoginScreen
import com.tigan.dobbypet.ui.auth.LoginViewModel
import com.tigan.dobbypet.ui.common.LoadingOverlay
import com.tigan.dobbypet.ui.home.HomeScreen
import com.tigan.dobbypet.ui.profile.ProfileScreen
import com.tigan.dobbypet.ui.settings.SettingsScreen

/**
 * Root navigation host. Handles the auth gate (session restore → login vs. main shell) and the
 * main app shell with bottom navigation.
 */
@Composable
fun AppNavHost() {
    val navController = rememberNavController()
    val loginViewModel: LoginViewModel = hiltViewModel()
    val uiState by loginViewModel.uiState.collectAsState()

    val isAuthenticated = uiState.isAuthenticated
    val isRestoringSession = uiState.isRestoringSession

    // Attempt session restore on first composition
    LaunchedEffect(Unit) {
        loginViewModel.tryRestoreSession()
    }

    if (isRestoringSession) {
        LoadingOverlay()
        return
    }

    NavHost(
        navController = navController,
        startDestination = if (isAuthenticated) "main" else Screen.Login.route,
    ) {
        composable(Screen.Login.route) {
            LoginScreen(
                viewModel = loginViewModel,
                onLoginSuccess = {
                    navController.navigate("main") {
                        popUpTo(Screen.Login.route) { inclusive = true }
                    }
                },
            )
        }

        composable("main") {
            MainAppShell(
                role = uiState.user?.role ?: UserRole.MEMBER,
                onLogout = {
                    loginViewModel.logout()
                    navController.navigate(Screen.Login.route) {
                        popUpTo("main") { inclusive = true }
                    }
                },
            )
        }
    }
}

@Composable
private fun MainAppShell(
    role: UserRole,
    onLogout: () -> Unit,
) {
    val innerNavController = rememberNavController()
    val navBackStackEntry by innerNavController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route

    // PostHog screen tracking: emit a `$screen` event whenever the active route changes.
    // Null-safe and a no-op when analytics is disabled.
    LaunchedEffect(currentRoute) {
        currentRoute?.let { Analytics.screen(it) }
    }

    val bottomNavRoutes = bottomNavItems(role).map { it.route }.toSet()

    Scaffold(
        bottomBar = {
            if (currentRoute in bottomNavRoutes) {
                BottomNavBar(
                    currentRoute = currentRoute,
                    role = role,
                    onNavigate = { route ->
                        innerNavController.navigate(route) {
                            popUpTo(innerNavController.graph.findStartDestination().id) {
                                saveState = true
                            }
                            launchSingleTop = true
                            restoreState = true
                        }
                    },
                )
            }
        },
    ) { innerPadding ->
        NavHost(
            navController = innerNavController,
            startDestination = Screen.Home.route,
            modifier = Modifier.padding(innerPadding),
        ) {
            composable(Screen.Home.route) {
                HomeScreen()
            }
            composable(Screen.Profile.route) {
                ProfileScreen()
            }
            composable(Screen.Settings.route) {
                SettingsScreen(onLogout = onLogout)
            }
        }
    }
}
