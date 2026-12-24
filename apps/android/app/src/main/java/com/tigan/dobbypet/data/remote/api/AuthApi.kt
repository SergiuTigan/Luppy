package com.tigan.dobbypet.data.remote.api

import com.tigan.dobbypet.data.remote.dto.AuthResponse
import com.tigan.dobbypet.data.remote.dto.AuthUser
import com.tigan.dobbypet.data.remote.dto.LoginRequest
import com.tigan.dobbypet.data.remote.dto.RefreshTokenRequest
import com.tigan.dobbypet.data.remote.dto.TokenResponse
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST

interface AuthApi {

    @POST("api/v1/auth/login")
    suspend fun login(@Body body: LoginRequest): AuthResponse

    @POST("api/v1/auth/refresh")
    suspend fun refresh(@Body body: RefreshTokenRequest): TokenResponse

    @POST("api/v1/auth/logout")
    suspend fun logout(@Body body: RefreshTokenRequest)

    @GET("api/v1/auth/me")
    suspend fun me(): AuthUser
}
