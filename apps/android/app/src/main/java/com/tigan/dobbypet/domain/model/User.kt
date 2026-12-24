package com.tigan.dobbypet.domain.model

data class User(
    val id: String,
    val email: String,
    val firstName: String,
    val lastName: String,
    val role: UserRole,
    val status: AccountStatus,
) {
    val fullName: String get() = "$firstName $lastName"
}
