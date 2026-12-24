package com.tigan.dobbypet.data.repository

import com.tigan.dobbypet.data.remote.api.UserApi
import com.tigan.dobbypet.data.remote.dto.PaginatedResponse
import com.tigan.dobbypet.data.remote.dto.UpdateUserRequest
import com.tigan.dobbypet.data.remote.dto.UserResponse
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Thin repository wrapping [UserApi]. ViewModels call repositories, never Retrofit directly.
 */
@Singleton
class UserRepository @Inject constructor(
    private val api: UserApi,
) {

    suspend fun getUsers(
        page: Int = 1,
        limit: Int = 20,
        search: String? = null,
    ): PaginatedResponse<UserResponse> {
        val query = mutableMapOf(
            "page" to page.toString(),
            "limit" to limit.toString(),
        )
        search?.takeIf { it.isNotBlank() }?.let { query["search"] = it }
        return api.getUsers(query)
    }

    suspend fun getUser(id: String): UserResponse =
        api.getUser(id)

    suspend fun updateUser(id: String, firstName: String? = null, lastName: String? = null): UserResponse =
        api.updateUser(id, UpdateUserRequest(firstName = firstName, lastName = lastName))
}
