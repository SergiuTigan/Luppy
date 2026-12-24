package com.tigan.dobbypet.data.remote.dto

import com.squareup.moshi.JsonClass

@JsonClass(generateAdapter = true)
data class UserResponse(
    val id: String,
    val email: String,
    val firstName: String,
    val lastName: String,
    val role: String,
    val status: String,
    val createdAt: String,
) {
    val fullName: String get() = "$firstName $lastName"
}

@JsonClass(generateAdapter = true)
data class UpdateUserRequest(
    val firstName: String? = null,
    val lastName: String? = null,
)
