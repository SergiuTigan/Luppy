package com.tigan.dobbypet.data.remote.dto

import com.squareup.moshi.JsonClass

/**
 * Generic paginated list envelope returned by collection endpoints.
 * Adjust fields to match your backend's pagination contract.
 */
@JsonClass(generateAdapter = true)
data class PaginatedResponse<T>(
    val data: List<T>,
    val total: Int,
    val page: Int,
    val limit: Int,
    val totalPages: Int,
    val hasNextPage: Boolean,
)
