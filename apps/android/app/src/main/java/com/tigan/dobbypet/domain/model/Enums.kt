package com.tigan.dobbypet.domain.model

/**
 * Domain enums. These MUST mirror the backend's enum values exactly (string names).
 * When a backend enum changes, update the matching enum here and the DTO that carries it.
 *
 * The string fallback in each [fromString] keeps deserialization resilient to unknown
 * values the backend may add ahead of the client.
 */

/**
 * Generic role set. Replace/extend with your app's real roles. Authorization is enforced
 * by the backend; this client copy only gates UI (and can drift — see PermissionManager).
 */
enum class UserRole(val displayName: String) {
    ADMIN("Admin"),
    MEMBER("Member");

    companion object {
        fun fromString(value: String): UserRole =
            entries.firstOrNull { it.name.equals(value, ignoreCase = true) } ?: MEMBER
    }
}

/**
 * Mirrors the backend account/user status enum.
 */
enum class AccountStatus(val displayName: String) {
    ACTIVE("Active"),
    INVITED("Invited"),
    LOCKED("Locked"),
    DISABLED("Disabled");

    companion object {
        fun fromString(value: String): AccountStatus =
            entries.firstOrNull { it.name.equals(value, ignoreCase = true) } ?: DISABLED
    }
}
