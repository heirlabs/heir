package es.heir.app.data

import kotlinx.serialization.Serializable

/**
 * User profile data
 */
@Serializable
data class UserProfile(
    val name: String? = null,
    val jurisdiction: String? = null,
    val templateName: String? = null
)

/**
 * Wallet information
 */
@Serializable
data class Wallet(
    val address: String,
    val type: String? = null,
    val isVerified: Boolean = false
)

/**
 * User data returned from API
 */
@Serializable
data class User(
    val email: String,
    val stableId: String? = null,
    val profile: UserProfile? = null,
    val wallets: List<Wallet> = emptyList()
)

/**
 * Authentication response from /auth/verify
 */
@Serializable
data class AuthResponse(
    val success: Boolean,
    val accessToken: String? = null,
    val refreshToken: String? = null,
    val expiresIn: Int? = null,
    val user: User? = null,
    val error: String? = null
)

/**
 * Magic link request response
 */
@Serializable
data class MagicLinkResponse(
    val success: Boolean,
    val devLink: String? = null,
    val isTestAccount: Boolean? = null,
    val error: String? = null
)

/**
 * Token refresh response
 */
@Serializable
data class RefreshResponse(
    val success: Boolean,
    val accessToken: String? = null,
    val expiresIn: Int? = null,
    val user: User? = null,
    val error: String? = null
)

/**
 * Chat message structure
 */
@Serializable
data class ChatMessage(
    val role: String, // "user" or "assistant"
    val content: String
)

/**
 * Chat request body for /api/chat (Eliza)
 */
@Serializable
data class ChatRequest(
    val messages: List<ChatMessage>,
    val templateName: String? = null,
    val jurisdiction: String? = null,
    val contextData: String? = null
)

/**
 * Elysium chat request body for /api/elysium
 */
@Serializable
data class ElysiumChatRequest(
    val messages: List<ChatMessage>,
    val userContext: ElysiumUserContext? = null
)

@Serializable
data class ElysiumUserContext(
    val sessionId: String? = null
)

/**
 * Chat response from AI endpoints
 */
@Serializable
data class ChatResponse(
    val message: ChatMessage? = null,
    val sessionId: String? = null,
    val mock: Boolean? = null,
    val error: String? = null
)

/**
 * Beneficiary extracted from AI chat ACTION blocks
 */
@Serializable
data class Beneficiary(
    val name: String,
    val relationship: String,
    val type: String, // "individual", "charity", "service"
    val percentage: Int? = null,
    val gender: String? = null
)

/**
 * Contract template info
 */
@Serializable
data class ContractTemplate(
    val type: String,
    val name: String,
    val description: String
)

/**
 * Contract templates response
 */
@Serializable
data class TemplatesResponse(
    val templates: List<ContractTemplate>
)

/**
 * Deployed contract info
 */
@Serializable
data class DeployedContract(
    val userAddress: String,
    val contractAddress: String,
    val network: String,
    val deploymentTx: String? = null,
    val status: String? = null,
    val createdAt: String? = null
)

/**
 * User contracts response
 */
@Serializable
data class ContractsResponse(
    val contracts: List<DeployedContract>
)

