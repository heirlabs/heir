package es.heir.app.data

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Secure token storage using EncryptedSharedPreferences.
 * Handles access token, refresh token, and user data persistence.
 */
class TokenManager(context: Context) {
    
    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()
    
    private val securePrefs: SharedPreferences = EncryptedSharedPreferences.create(
        context,
        "heir_secure_prefs",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )
    
    private val _isAuthenticated = MutableStateFlow(hasValidTokens())
    val isAuthenticated: StateFlow<Boolean> = _isAuthenticated.asStateFlow()
    
    private val _userEmail = MutableStateFlow(getUserEmail())
    val userEmail: StateFlow<String?> = _userEmail.asStateFlow()
    
    companion object {
        private const val KEY_ACCESS_TOKEN = "access_token"
        private const val KEY_REFRESH_TOKEN = "refresh_token"
        private const val KEY_TOKEN_EXPIRY = "token_expiry"
        private const val KEY_USER_EMAIL = "user_email"
        private const val KEY_USER_STABLE_ID = "user_stable_id"
    }
    
    /**
     * Save authentication tokens after successful login
     */
    fun saveTokens(accessToken: String, refreshToken: String, expiresIn: Int) {
        val expiryTime = System.currentTimeMillis() + (expiresIn * 1000L)
        securePrefs.edit().apply {
            putString(KEY_ACCESS_TOKEN, accessToken)
            putString(KEY_REFRESH_TOKEN, refreshToken)
            putLong(KEY_TOKEN_EXPIRY, expiryTime)
            apply()
        }
        _isAuthenticated.value = true
    }
    
    /**
     * Save user info after successful login
     */
    fun saveUser(email: String, stableId: String?) {
        securePrefs.edit().apply {
            putString(KEY_USER_EMAIL, email)
            stableId?.let { putString(KEY_USER_STABLE_ID, it) }
            apply()
        }
        _userEmail.value = email
    }
    
    /**
     * Update access token after refresh
     */
    fun updateAccessToken(accessToken: String, expiresIn: Int) {
        val expiryTime = System.currentTimeMillis() + (expiresIn * 1000L)
        securePrefs.edit().apply {
            putString(KEY_ACCESS_TOKEN, accessToken)
            putLong(KEY_TOKEN_EXPIRY, expiryTime)
            apply()
        }
    }
    
    /**
     * Get current access token
     */
    fun getAccessToken(): String? {
        return securePrefs.getString(KEY_ACCESS_TOKEN, null)
    }
    
    /**
     * Get refresh token for token refresh flow
     */
    fun getRefreshToken(): String? {
        return securePrefs.getString(KEY_REFRESH_TOKEN, null)
    }
    
    /**
     * Get saved user email
     */
    fun getUserEmail(): String? {
        return securePrefs.getString(KEY_USER_EMAIL, null)
    }
    
    /**
     * Get saved user stable ID
     */
    fun getUserStableId(): String? {
        return securePrefs.getString(KEY_USER_STABLE_ID, null)
    }
    
    /**
     * Check if access token is expired or will expire soon (within 60 seconds)
     */
    fun isAccessTokenExpired(): Boolean {
        val expiryTime = securePrefs.getLong(KEY_TOKEN_EXPIRY, 0L)
        return System.currentTimeMillis() >= (expiryTime - 60_000L)
    }
    
    /**
     * Check if we have valid tokens stored
     */
    fun hasValidTokens(): Boolean {
        val accessToken = getAccessToken()
        val refreshToken = getRefreshToken()
        return !accessToken.isNullOrBlank() && !refreshToken.isNullOrBlank()
    }
    
    /**
     * Clear all tokens and user data (logout)
     */
    fun clearAll() {
        securePrefs.edit().clear().apply()
        _isAuthenticated.value = false
        _userEmail.value = null
    }
}

