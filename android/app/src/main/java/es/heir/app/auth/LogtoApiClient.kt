package es.heir.app.auth

import android.util.Log
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.net.URLEncoder

/**
 * Logto API Client for custom UI authentication.
 * Uses Logto's Experience API for native sign-in flows.
 * 
 * IMPORTANT: Only used when Logto is enabled via feature flags.
 * Legacy auth continues to work alongside this.
 */
class LogtoApiClient {
    
    companion object {
        private const val TAG = "LogtoApiClient"
        private const val REDIRECT_URI = "heires://callback"
    }
    
    private val endpoint: String
        get() = AuthFeatureFlags.logtoEndpoint ?: ""
    
    private val appId: String
        get() = AuthFeatureFlags.logtoAppId ?: ""
    
    private val client = OkHttpClient.Builder()
        .cookieJar(InMemoryCookieJar())
        .build()
    
    private val json = Json { ignoreUnknownKeys = true }
    
    /**
     * Check if Logto is ready to use
     */
    fun isReady(): Boolean = AuthFeatureFlags.isLogtoEnabled && AuthFeatureFlags.isLogtoConfigured
    
    /**
     * Initialize a sign-in interaction
     */
    suspend fun initSignIn() = withContext(Dispatchers.IO) {
        if (!isReady()) throw LogtoException.NotConfigured
        
        val body = json.encodeToString(mapOf(
            "interactionEvent" to "SignIn",
            "client_id" to appId,
            "redirect_uri" to REDIRECT_URI
        ))
        
        val request = Request.Builder()
            .url("$endpoint/api/experience")
            .put(body.toRequestBody("application/json".toMediaType()))
            .build()
        
        val response = client.newCall(request).execute()
        
        if (!response.isSuccessful) {
            throw LogtoException.InitFailed
        }
        
        Log.d(TAG, "Sign-in interaction initialized")
    }
    
    /**
     * Send verification code to email
     */
    suspend fun sendVerificationCode(email: String) = withContext(Dispatchers.IO) {
        if (!isReady()) throw LogtoException.NotConfigured
        
        val body = json.encodeToString(mapOf(
            "identifier" to mapOf("type" to "email", "value" to email),
            "interactionEvent" to "SignIn"
        ))
        
        val request = Request.Builder()
            .url("$endpoint/api/experience/verification/verification-code")
            .post(body.toRequestBody("application/json".toMediaType()))
            .build()
        
        val response = client.newCall(request).execute()
        
        if (!response.isSuccessful) {
            throw LogtoException.SendCodeFailed
        }
        
        Log.d(TAG, "Verification code sent to: $email")
    }
    
    /**
     * Verify code and complete sign-in
     */
    suspend fun verifyCodeAndSignIn(email: String, code: String): LogtoTokenResponse = withContext(Dispatchers.IO) {
        if (!isReady()) throw LogtoException.NotConfigured
        
        // Step 1: Verify the code
        val verifyBody = json.encodeToString(mapOf(
            "identifier" to mapOf("type" to "email", "value" to email),
            "verificationCode" to code
        ))
        
        val verifyRequest = Request.Builder()
            .url("$endpoint/api/experience/verification/verification-code/verify")
            .post(verifyBody.toRequestBody("application/json".toMediaType()))
            .build()
        
        val verifyResponse = client.newCall(verifyRequest).execute()
        
        if (!verifyResponse.isSuccessful) {
            throw LogtoException.InvalidCode
        }
        
        val verifyResult = json.decodeFromString<VerificationResponse>(
            verifyResponse.body?.string() ?: throw LogtoException.InvalidCode
        )
        
        Log.d(TAG, "Code verified, verification ID: ${verifyResult.verificationId}")
        
        // Step 2: Identify user
        val identifyBody = json.encodeToString(mapOf(
            "identifier" to mapOf("type" to "email", "value" to email),
            "verificationId" to verifyResult.verificationId
        ))
        
        val identifyRequest = Request.Builder()
            .url("$endpoint/api/experience/identification")
            .post(identifyBody.toRequestBody("application/json".toMediaType()))
            .build()
        
        val identifyResponse = client.newCall(identifyRequest).execute()
        
        if (!identifyResponse.isSuccessful) {
            throw LogtoException.IdentifyFailed
        }
        
        Log.d(TAG, "User identified: $email")
        
        // Step 3: Submit and get redirect URL
        val submitRequest = Request.Builder()
            .url("$endpoint/api/experience/submit")
            .post("".toRequestBody("application/json".toMediaType()))
            .build()
        
        val submitResponse = client.newCall(submitRequest).execute()
        
        if (!submitResponse.isSuccessful) {
            throw LogtoException.SubmitFailed
        }
        
        val submitResult = json.decodeFromString<SubmitResponse>(
            submitResponse.body?.string() ?: throw LogtoException.SubmitFailed
        )
        
        Log.d(TAG, "Sign-in submitted")
        
        // Step 4: Extract code from redirect URL and exchange for tokens
        val redirectUrl = submitResult.redirectTo ?: throw LogtoException.NoAuthCode
        val authCode = extractCodeFromUrl(redirectUrl) ?: throw LogtoException.NoAuthCode
        
        exchangeCodeForTokens(authCode)
    }
    
    /**
     * Get social sign-in authorization URL
     */
    suspend fun getSocialAuthUrl(connector: String): String = withContext(Dispatchers.IO) {
        if (!isReady()) throw LogtoException.NotConfigured
        
        // First init sign-in interaction
        initSignIn()
        
        val body = json.encodeToString(mapOf(
            "redirectUri" to "$REDIRECT_URI/social",
            "state" to java.util.UUID.randomUUID().toString()
        ))
        
        val request = Request.Builder()
            .url("$endpoint/api/experience/verification/social/$connector/authorization-uri")
            .post(body.toRequestBody("application/json".toMediaType()))
            .build()
        
        val response = client.newCall(request).execute()
        
        if (!response.isSuccessful) {
            throw LogtoException.SocialAuthFailed
        }
        
        val result = json.decodeFromString<SocialAuthResponse>(
            response.body?.string() ?: throw LogtoException.SocialAuthFailed
        )
        
        Log.d(TAG, "Social auth URL generated for: $connector")
        
        // Mark that we're using Logto
        AuthFeatureFlags.setActiveProvider(AuthProvider.LOGTO)
        
        result.authorizationUri
    }
    
    /**
     * Exchange authorization code for tokens
     */
    private suspend fun exchangeCodeForTokens(code: String): LogtoTokenResponse = withContext(Dispatchers.IO) {
        val params = listOf(
            "grant_type" to "authorization_code",
            "client_id" to appId,
            "code" to code,
            "redirect_uri" to REDIRECT_URI
        ).joinToString("&") { (k, v) -> 
            "${URLEncoder.encode(k, "UTF-8")}=${URLEncoder.encode(v, "UTF-8")}" 
        }
        
        val request = Request.Builder()
            .url("$endpoint/oidc/token")
            .post(params.toRequestBody("application/x-www-form-urlencoded".toMediaType()))
            .build()
        
        val response = client.newCall(request).execute()
        
        if (!response.isSuccessful) {
            throw LogtoException.TokenExchangeFailed
        }
        
        val tokens = json.decodeFromString<LogtoTokenResponse>(
            response.body?.string() ?: throw LogtoException.TokenExchangeFailed
        )
        
        // Mark that we're using Logto
        AuthFeatureFlags.setActiveProvider(AuthProvider.LOGTO)
        
        Log.d(TAG, "Tokens obtained successfully")
        
        tokens
    }
    
    private fun extractCodeFromUrl(url: String): String? {
        return try {
            val uri = android.net.Uri.parse(url)
            uri.getQueryParameter("code")
        } catch (e: Exception) {
            null
        }
    }
}

// MARK: - Response Models

@Serializable
data class VerificationResponse(
    val verificationId: String
)

@Serializable
data class SubmitResponse(
    val redirectTo: String? = null
)

@Serializable
data class SocialAuthResponse(
    val authorizationUri: String
)

@Serializable
data class LogtoTokenResponse(
    @SerialName("access_token") val accessToken: String,
    @SerialName("refresh_token") val refreshToken: String? = null,
    @SerialName("id_token") val idToken: String? = null,
    @SerialName("token_type") val tokenType: String,
    @SerialName("expires_in") val expiresIn: Int
)

// MARK: - Exceptions

sealed class LogtoException(message: String) : Exception(message) {
    object NotConfigured : LogtoException("Logto is not configured")
    object InitFailed : LogtoException("Failed to initialize sign-in")
    object SendCodeFailed : LogtoException("Failed to send verification code")
    object InvalidCode : LogtoException("Invalid or expired verification code")
    object IdentifyFailed : LogtoException("Failed to identify user")
    object SubmitFailed : LogtoException("Failed to complete sign-in")
    object NoAuthCode : LogtoException("No authorization code received")
    object TokenExchangeFailed : LogtoException("Failed to exchange code for tokens")
    object SocialAuthFailed : LogtoException("Social sign-in failed")
}

// MARK: - Cookie Jar (for session persistence)

class InMemoryCookieJar : okhttp3.CookieJar {
    private val cookies = mutableMapOf<String, MutableList<okhttp3.Cookie>>()
    
    override fun saveFromResponse(url: okhttp3.HttpUrl, cookies: List<okhttp3.Cookie>) {
        this.cookies.getOrPut(url.host) { mutableListOf() }.apply {
            clear()
            addAll(cookies)
        }
    }
    
    override fun loadForRequest(url: okhttp3.HttpUrl): List<okhttp3.Cookie> {
        return cookies[url.host] ?: emptyList()
    }
}
