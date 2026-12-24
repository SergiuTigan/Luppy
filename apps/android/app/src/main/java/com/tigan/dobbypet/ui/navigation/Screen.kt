package com.tigan.dobbypet.ui.navigation

/**
 * All navigable destinations in the app. Add new routes here; for detail screens with
 * arguments, follow the `createRoute(...)` helper pattern.
 */
sealed class Screen(val route: String) {

    // Auth
    data object Login : Screen("login")

    // Main (bottom nav tabs)
    data object Home : Screen("home")
    data object Profile : Screen("profile")
    data object Settings : Screen("settings")
}
