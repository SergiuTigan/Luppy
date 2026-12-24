package com.tigan.dobbypet.ui.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.vector.ImageVector
import com.tigan.dobbypet.domain.model.UserRole

/**
 * Bottom navigation tab definition.
 */
data class BottomNavItem(
    val label: String,
    val icon: ImageVector,
    val route: String,
)

/**
 * Returns the visible bottom nav tabs for a given [UserRole].
 *
 * This is a UX gate only — the backend enforces real authorization. Wire role/permission
 * checks here (e.g. via [com.tigan.dobbypet.domain.model.PermissionManager]) to hide tabs.
 */
fun bottomNavItems(role: UserRole): List<BottomNavItem> {
    // Generic shell: same tabs for every role. Branch on `role` here as your app grows.
    return listOf(
        BottomNavItem("Home", Icons.Filled.Home, Screen.Home.route),
        BottomNavItem("Profile", Icons.Filled.Person, Screen.Profile.route),
        BottomNavItem("Settings", Icons.Filled.Settings, Screen.Settings.route),
    )
}

@Composable
fun BottomNavBar(
    currentRoute: String?,
    role: UserRole,
    onNavigate: (String) -> Unit,
) {
    val items = bottomNavItems(role)

    NavigationBar {
        items.forEach { item ->
            NavigationBarItem(
                icon = { Icon(item.icon, contentDescription = item.label) },
                label = { Text(item.label) },
                selected = currentRoute == item.route,
                onClick = { onNavigate(item.route) },
            )
        }
    }
}
