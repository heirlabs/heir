package es.heir.app.auth

import android.content.Context
import android.content.SharedPreferences
import es.heir.app.BuildConfig
import kotlin.math.abs

/**
 * Auth provider types
 */
enum class AuthProvider {
    LEGACY,
    LOGTO,
    DUAL
}

/**
 * Feature flags for authentication provider selection.
 * Logto is disabled by default - legacy auth continues to work.
 */
object AuthFeatureFlags {
    
    private const val PREFS_NAME = "heir_auth_prefs"
    private const val KEY_ACTIVE_PROVIDER = "active_provider"
    private const val KEY_ROLLOUT_HASH = "rollout_hash"
    
    private var prefs: SharedPreferences? = null
    
    /**
     * Initialize with context (call from Application.onCreate)
     */
    fun init(context: Context) {
        prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    }
    
    /**
     * Master switch - is Logto enabled at all?
     */
    val isLogtoEnabled: Boolean
        get() = BuildConfig.LOGTO_ENABLED
    
    /**
     * Auth provider mode
     */
    val authProvider: AuthProvider
        get() = when (BuildConfig.AUTH_PROVIDER.lowercase()) {
            "logto" -> AuthProvider.LOGTO
            "dual" -> AuthProvider.DUAL
            else -> AuthProvider.LEGACY
        }
    
    /**
     * Logto endpoint URL
     */
    val logtoEndpoint: String?
        get() = BuildConfig.LOGTO_ENDPOINT.takeIf { it.isNotBlank() }
    
    /**
     * Logto App ID
     */
    val logtoAppId: String?
        get() = BuildConfig.LOGTO_APP_ID.takeIf { it.isNotBlank() }
    
    /**
     * Rollout percentage (0-100)
     */
    val rolloutPercentage: Int
        get() = BuildConfig.LOGTO_ROLLOUT_PERCENTAGE
    
    /**
     * Beta email addresses
     */
    val betaEmails: List<String>
        get() = BuildConfig.LOGTO_BETA_EMAILS
            .split(",")
            .map { it.trim().lowercase() }
            .filter { it.isNotEmpty() }
    
    /**
     * Check if Logto is properly configured
     */
    val isLogtoConfigured: Boolean
        get() = !logtoEndpoint.isNullOrBlank() && !logtoAppId.isNullOrBlank()
    
    /**
     * Check if a specific email should use Logto
     */
    fun shouldUseLogto(email: String?): Boolean {
        if (!isLogtoEnabled || !isLogtoConfigured) return false
        if (email.isNullOrBlank()) return false
        
        val normalizedEmail = email.lowercase()
        
        // Beta email list takes priority
        if (betaEmails.contains(normalizedEmail)) {
            android.util.Log.d("AuthFeatureFlags", "Email in beta list, using Logto: $normalizedEmail")
            return true
        }
        
        // Check rollout percentage
        if (rolloutPercentage > 0) {
            val hash = getUserRolloutHash()
            val shouldUse = (hash * 100) < rolloutPercentage
            if (shouldUse) {
                android.util.Log.d("AuthFeatureFlags", "User in rollout percentage, using Logto")
            }
            return shouldUse
        }
        
        return false
    }
    
    /**
     * Get the currently active auth provider
     */
    fun getActiveProvider(): AuthProvider {
        if (!isLogtoEnabled || !isLogtoConfigured) return AuthProvider.LEGACY
        
        // Check stored preference
        prefs?.getString(KEY_ACTIVE_PROVIDER, null)?.let { stored ->
            try {
                return AuthProvider.valueOf(stored)
            } catch (e: Exception) {
                // Invalid value, ignore
            }
        }
        
        return AuthProvider.LEGACY
    }
    
    /**
     * Set the active auth provider for this session
     */
    fun setActiveProvider(provider: AuthProvider) {
        prefs?.edit()?.putString(KEY_ACTIVE_PROVIDER, provider.name)?.apply()
    }
    
    /**
     * Clear auth provider preference (on logout)
     */
    fun clearActiveProvider() {
        prefs?.edit()?.remove(KEY_ACTIVE_PROVIDER)?.apply()
    }
    
    /**
     * Get deterministic rollout hash for user
     */
    private fun getUserRolloutHash(): Double {
        prefs?.let { p ->
            val stored = p.getFloat(KEY_ROLLOUT_HASH, -1f)
            if (stored >= 0) return stored.toDouble()
            
            val hash = Math.random().toFloat()
            p.edit().putFloat(KEY_ROLLOUT_HASH, hash).apply()
            return hash.toDouble()
        }
        return Math.random()
    }
    
    /**
     * Get current configuration for debugging
     */
    fun getConfig(): Map<String, Any> = mapOf(
        "isLogtoEnabled" to isLogtoEnabled,
        "isLogtoConfigured" to isLogtoConfigured,
        "authProvider" to authProvider.name,
        "rolloutPercentage" to rolloutPercentage,
        "betaEmailsCount" to betaEmails.size,
        "activeProvider" to getActiveProvider().name
    )
}
