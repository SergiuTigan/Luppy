package com.tigan.dobbypet.data.remote.api

import com.tigan.dobbypet.data.remote.dto.PaginatedResponse
import com.tigan.dobbypet.data.remote.dto.UpdateUserRequest
import com.tigan.dobbypet.data.remote.dto.UserResponse
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.Path
import retrofit2.http.QueryMap

/**
 * Generic example resource API. Add your own `*Api` interfaces alongside this one
 * and provide them from [com.tigan.dobbypet.di.NetworkModule].
 */
interface UserApi {

    @GET("api/v1/users")
    suspend fun getUsers(@QueryMap query: Map<String, String>): PaginatedResponse<UserResponse>

    @GET("api/v1/users/{id}")
    suspend fun getUser(@Path("id") id: String): UserResponse

    @PATCH("api/v1/users/{id}")
    suspend fun updateUser(@Path("id") id: String, @Body body: UpdateUserRequest): UserResponse
}
