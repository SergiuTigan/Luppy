package com.tigan.dobbypet.ui.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

/**
 * PLACEHOLDER Settings screen. The only wired action is logout, exposed so the auth gate can
 * return to the login screen. Add real settings here.
 */
@Composable
fun SettingsScreen(onLogout: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text(text = "Settings", style = MaterialTheme.typography.headlineMedium)
        OutlinedButton(
            onClick = onLogout,
            modifier = Modifier.padding(top = 24.dp),
        ) {
            Text("Sign out")
        }
    }
}
