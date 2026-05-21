package es.heir.app.api

import es.heir.app.data.*
import retrofit2.Response
import retrofit2.http.*

/**
 * Retrofit API interface for HEIR backend.
 * All endpoints based on the headless API documentation.
 */
interface HeirApi {
    
    // ==================== Authentication ====================
    
    /**
     * Request a magic link for passwordless login
     */
    @POST("api/auth/magic-link")
    suspend fun requestMagicLink(
        @Body body: MagicLinkRequest
    ): Response<MagicLinkResponse>
    
    /**
     * Verify magic link token and complete login
     */
    @POST("api/auth/verify")
    suspend fun verifyMagicLink(
        @Body body: VerifyRequest
    ): Response<AuthResponse>
    
    /**
     * Refresh access token using refresh token
     */
    @POST("api/auth/refresh")
    suspend fun refreshToken(
        @Body body: RefreshRequest
    ): Response<RefreshResponse>
    
    /**
     * Get current user session
     */
    @GET("api/auth/me")
    suspend fun getCurrentUser(
        @Header("Authorization") token: String
    ): Response<UserResponse>
    
    /**
     * Logout and revoke refresh token
     */
    @POST("api/auth/logout")
    suspend fun logout(
        @Body body: LogoutRequest
    ): Response<SuccessResponse>
    
    // ==================== AI Chat - Eliza (Estate Planning) ====================
    
    /**
     * Send message to Eliza (Estate Planning AI)
     */
    @POST("api/chat")
    suspend fun chatWithEliza(
        @Header("Authorization") token: String,
        @Body body: ChatRequest
    ): Response<ChatResponse>
    
    // ==================== AI Chat - Elysium (Funeral Planning) ====================
    
    /**
     * Send message to Elysium Architect (Funeral Planning AI)
     */
    @POST("api/elysium")
    suspend fun chatWithElysium(
        @Header("Authorization") token: String,
        @Body body: ElysiumChatRequest
    ): Response<ChatResponse>
    
    // ==================== Contracts ====================
    
    /**
     * Get available inheritance templates
     */
    @GET("api/contracts/templates")
    suspend fun getTemplates(): Response<TemplatesResponse>
    
    /**
     * Get user's deployed contracts
     */
    @GET("api/contracts/user/{address}")
    suspend fun getUserContracts(
        @Header("Authorization") token: String,
        @Path("address") address: String
    ): Response<ContractsResponse>
    
    /**
     * Get contracts where user is a beneficiary
     */
    @GET("api/contracts/beneficiary/{identity}")
    suspend fun getBeneficiaryContracts(
        @Header("Authorization") token: String,
        @Path("identity") identity: String
    ): Response<ContractsResponse>
}

// Request body classes
@kotlinx.serialization.Serializable
data class MagicLinkRequest(val email: String)

@kotlinx.serialization.Serializable
data class VerifyRequest(
    val email: String,
    val token: String,
    val deviceId: String? = null
)

@kotlinx.serialization.Serializable
data class RefreshRequest(val refreshToken: String)

@kotlinx.serialization.Serializable
data class LogoutRequest(val refreshToken: String? = null)

@kotlinx.serialization.Serializable
data class UserResponse(val user: User? = null, val error: String? = null)

@kotlinx.serialization.Serializable
data class SuccessResponse(val success: Boolean, val error: String? = null)

