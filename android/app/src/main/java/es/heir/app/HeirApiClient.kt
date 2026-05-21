package es.heir.app

import android.content.Context
import android.util.Log
import es.heir.app.api.*
import es.heir.app.data.*
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import java.util.UUID
import java.util.concurrent.TimeUnit

/**
 * Main API client for HEIR backend.
 * Handles authentication, token refresh, and all API calls.
 */
class HeirApiClient(context: Context) {
    
    private val tokenManager = TokenManager(context)
    private val deviceId = getOrCreateDeviceId(context)
    
    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
        encodeDefaults = true
    }
    
    private val loggingInterceptor = HttpLoggingInterceptor().apply {
        level = if (BuildConfig.DEBUG) {
            HttpLoggingInterceptor.Level.BODY
        } else {
            HttpLoggingInterceptor.Level.NONE
        }
    }
    
    private val okHttpClient = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .addInterceptor(loggingInterceptor)
        .build()
    
    private val retrofit = Retrofit.Builder()
        .baseUrl(BuildConfig.API_BASE_URL + "/")
        .client(okHttpClient)
        .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
        .build()
    
    private val api: HeirApi = retrofit.create(HeirApi::class.java)
    
    val isAuthenticated get() = tokenManager.isAuthenticated
    val userEmail get() = tokenManager.userEmail
    
    // ==================== Authentication ====================
    
    /**
     * Request a magic link for the given email
     */
    suspend fun requestMagicLink(email: String): Result<MagicLinkResponse> {
        return try {
            val response = api.requestMagicLink(MagicLinkRequest(email))
            if (response.isSuccessful && response.body() != null) {
                Result.success(response.body()!!)
            } else {
                Result.failure(Exception(response.body()?.error ?: "Failed to send magic link"))
            }
        } catch (e: Exception) {
            Log.e(TAG, "requestMagicLink failed", e)
            Result.failure(e)
        }
    }
    
    /**
     * Verify magic link token and complete login
     */
    suspend fun verifyMagicLink(email: String, token: String): Result<User> {
        return try {
            val response = api.verifyMagicLink(VerifyRequest(email, token, deviceId))
            if (response.isSuccessful && response.body()?.success == true) {
                val body = response.body()!!
                // Save tokens
                if (body.accessToken != null && body.refreshToken != null && body.expiresIn != null) {
                    tokenManager.saveTokens(body.accessToken, body.refreshToken, body.expiresIn)
                }
                // Save user info
                body.user?.let { user ->
                    tokenManager.saveUser(user.email, user.stableId)
                }
                Result.success(body.user!!)
            } else {
                Result.failure(Exception(response.body()?.error ?: "Verification failed"))
            }
        } catch (e: Exception) {
            Log.e(TAG, "verifyMagicLink failed", e)
            Result.failure(e)
        }
    }
    
    /**
     * Refresh access token if needed
     */
    suspend fun refreshTokenIfNeeded(): Boolean {
        if (!tokenManager.isAccessTokenExpired()) {
            return true
        }
        
        val refreshToken = tokenManager.getRefreshToken() ?: return false
        
        return try {
            val response = api.refreshToken(RefreshRequest(refreshToken))
            if (response.isSuccessful && response.body()?.success == true) {
                val body = response.body()!!
                if (body.accessToken != null && body.expiresIn != null) {
                    tokenManager.updateAccessToken(body.accessToken, body.expiresIn)
                }
                true
            } else {
                // Refresh token invalid, need to re-authenticate
                tokenManager.clearAll()
                false
            }
        } catch (e: Exception) {
            Log.e(TAG, "Token refresh failed", e)
            false
        }
    }
    
    /**
     * Logout and clear all tokens
     */
    suspend fun logout(): Result<Unit> {
        return try {
            val refreshToken = tokenManager.getRefreshToken()
            api.logout(LogoutRequest(refreshToken))
            tokenManager.clearAll()
            Result.success(Unit)
        } catch (e: Exception) {
            // Clear tokens even if API call fails
            tokenManager.clearAll()
            Result.success(Unit)
        }
    }
    
    // ==================== AI Chat ====================
    
    /**
     * Send message to Eliza (Estate Planning AI)
     */
    suspend fun chatWithEliza(
        messages: List<ChatMessage>,
        templateName: String? = null,
        jurisdiction: String? = null
    ): Result<ChatMessage> {
        return executeAuthenticatedCall {
            val request = ChatRequest(messages, templateName, jurisdiction)
            val response = api.chatWithEliza(getAuthHeader(), request)
            if (response.isSuccessful && response.body()?.message != null) {
                Result.success(response.body()!!.message!!)
            } else {
                Result.failure(Exception(response.body()?.error ?: "Chat failed"))
            }
        }
    }
    
    /**
     * Send message to Elysium Architect (Funeral Planning AI)
     */
    suspend fun chatWithElysium(
        messages: List<ChatMessage>,
        sessionId: String? = null
    ): Result<ChatMessage> {
        return executeAuthenticatedCall {
            val request = ElysiumChatRequest(messages, sessionId?.let { ElysiumUserContext(it) })
            val response = api.chatWithElysium(getAuthHeader(), request)
            if (response.isSuccessful && response.body()?.message != null) {
                Result.success(response.body()!!.message!!)
            } else {
                Result.failure(Exception(response.body()?.error ?: "Chat failed"))
            }
        }
    }
    
    // ==================== Contracts ====================
    
    /**
     * Get available inheritance templates
     */
    suspend fun getTemplates(): Result<List<ContractTemplate>> {
        return try {
            val response = api.getTemplates()
            if (response.isSuccessful && response.body() != null) {
                Result.success(response.body()!!.templates)
            } else {
                Result.failure(Exception("Failed to load templates"))
            }
        } catch (e: Exception) {
            Log.e(TAG, "getTemplates failed", e)
            Result.failure(e)
        }
    }
    
    /**
     * Get user's deployed contracts
     */
    suspend fun getUserContracts(address: String): Result<List<DeployedContract>> {
        return executeAuthenticatedCall {
            val response = api.getUserContracts(getAuthHeader(), address)
            if (response.isSuccessful && response.body() != null) {
                Result.success(response.body()!!.contracts)
            } else {
                Result.failure(Exception("Failed to load contracts"))
            }
        }
    }
    
    // ==================== Helpers ====================
    
    private fun getAuthHeader(): String {
        return "Bearer ${tokenManager.getAccessToken()}"
    }
    
    private suspend fun <T> executeAuthenticatedCall(block: suspend () -> Result<T>): Result<T> {
        if (!refreshTokenIfNeeded()) {
            return Result.failure(Exception("Authentication required"))
        }
        return try {
            block()
        } catch (e: Exception) {
            Log.e(TAG, "API call failed", e)
            Result.failure(e)
        }
    }
    
    private fun getOrCreateDeviceId(context: Context): String {
        val prefs = context.getSharedPreferences("heir_device", Context.MODE_PRIVATE)
        var deviceId = prefs.getString("device_id", null)
        if (deviceId == null) {
            deviceId = UUID.randomUUID().toString()
            prefs.edit().putString("device_id", deviceId).apply()
        }
        return deviceId
    }
    
    companion object {
        private const val TAG = "HeirApiClient"
    }
}

