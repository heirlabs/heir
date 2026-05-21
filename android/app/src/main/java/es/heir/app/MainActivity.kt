package es.heir.app

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import androidx.navigation.navDeepLink
import es.heir.app.ui.navigation.NavAnimations
import es.heir.app.ui.screens.*
import es.heir.app.ui.theme.HeirTheme

/**
 * Data class to hold magic link verification parameters
 */
data class MagicLinkParams(
    val email: String,
    val token: String
)

class MainActivity : ComponentActivity() {
    
    private val apiClient: HeirApiClient by lazy {
        (application as HeirApplication).heirApi
    }
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        
        val magicLinkParams = extractMagicLinkParams(intent)
        
        setContent {
            HeirTheme {
                HeirApp(
                    apiClient = apiClient,
                    initialRoute = getInitialRoute(intent),
                    magicLinkParams = magicLinkParams
                )
            }
        }
    }
    
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        
        // Handle magic link when app is already running
        val magicLinkParams = extractMagicLinkParams(intent)
        if (magicLinkParams != null) {
            // Recreate to handle the new magic link
            recreate()
        }
    }
    
    /**
     * Extract magic link verification parameters from intent
     * URL format: https://www.heir.es/login/verify?token=xxx&email=xxx
     */
    private fun extractMagicLinkParams(intent: Intent?): MagicLinkParams? {
        intent?.data?.let { uri ->
            if (uri.path?.contains("/login/verify") == true) {
                val token = uri.getQueryParameter("token")
                val email = uri.getQueryParameter("email")
                if (!token.isNullOrBlank() && !email.isNullOrBlank()) {
                    return MagicLinkParams(email, token)
                }
            }
        }
        return null
    }
    
    private fun getInitialRoute(intent: Intent?): String? {
        // Check for deep link to specific agent
        intent?.data?.let { uri ->
            return when {
                uri.pathSegments.contains("agent") -> {
                    val agentType = uri.getQueryParameter("type") ?: "eliza"
                    "agent/$agentType"
                }
                uri.pathSegments.contains("chat") -> "agent/eliza"
                // Magic link verification goes to login screen
                uri.path?.contains("/login/verify") == true -> null
                else -> null
            }
        }
        
        // Check for widget action
        intent?.getStringExtra("action")?.let { action ->
            when (action) {
                "open_agent" -> return "agent/${intent.getStringExtra("agent_type") ?: "eliza"}"
                "voice_input" -> return "agent/eliza" // TODO: Add voice input support
            }
        }
        
        return null
    }
}

sealed class Screen(val route: String) {
    data object Login : Screen("login")
    data object Home : Screen("home")
    data object Agent : Screen("agent/{agentType}") {
        fun createRoute(agentType: AgentType) = "agent/${agentType.name.lowercase()}"
    }
}

@Composable
fun HeirApp(
    apiClient: HeirApiClient,
    initialRoute: String? = null,
    magicLinkParams: MagicLinkParams? = null
) {
    val navController = rememberNavController()
    val isAuthenticated by apiClient.isAuthenticated.collectAsState()
    
    // Determine start destination
    val startDestination = remember(isAuthenticated, initialRoute) {
        when {
            !isAuthenticated -> Screen.Login.route
            initialRoute != null -> Screen.Home.route // We'll navigate after
            else -> Screen.Home.route
        }
    }
    
    // Handle initial deep link navigation
    LaunchedEffect(initialRoute, isAuthenticated) {
        if (isAuthenticated && initialRoute != null) {
            navController.navigate(initialRoute) {
                popUpTo(Screen.Home.route)
            }
        }
    }
    
    NavHost(
        navController = navController,
        startDestination = startDestination,
        modifier = Modifier.fillMaxSize(),
        enterTransition = {
            slideInHorizontally(
                initialOffsetX = { fullWidth -> fullWidth / 4 },
                animationSpec = tween(400, easing = FastOutSlowInEasing)
            ) + fadeIn(animationSpec = tween(400))
        },
        exitTransition = {
            slideOutHorizontally(
                targetOffsetX = { fullWidth -> -fullWidth / 4 },
                animationSpec = tween(300, easing = FastOutSlowInEasing)
            ) + fadeOut(animationSpec = tween(300))
        },
        popEnterTransition = {
            slideInHorizontally(
                initialOffsetX = { fullWidth -> -fullWidth / 4 },
                animationSpec = tween(400, easing = FastOutSlowInEasing)
            ) + fadeIn(animationSpec = tween(400))
        },
        popExitTransition = {
            slideOutHorizontally(
                targetOffsetX = { fullWidth -> fullWidth / 4 },
                animationSpec = tween(300, easing = FastOutSlowInEasing)
            ) + fadeOut(animationSpec = tween(300))
        }
    ) {
        composable(Screen.Login.route) {
            LoginScreen(
                apiClient = apiClient,
                magicLinkParams = magicLinkParams,
                onLoginSuccess = {
                    navController.navigate(Screen.Home.route) {
                        popUpTo(Screen.Login.route) { inclusive = true }
                    }
                }
            )
        }
        
        composable(Screen.Home.route) {
            HomeScreen(
                apiClient = apiClient,
                onNavigateToAgent = { agentType ->
                    navController.navigate(Screen.Agent.createRoute(agentType))
                },
                onLogout = {
                    navController.navigate(Screen.Login.route) {
                        popUpTo(0) { inclusive = true }
                    }
                }
            )
        }
        
        composable(
            route = Screen.Agent.route,
            arguments = listOf(
                navArgument("agentType") {
                    type = NavType.StringType
                    defaultValue = "eliza"
                }
            ),
            deepLinks = listOf(
                navDeepLink {
                    uriPattern = "heir://app/agent/{agentType}"
                },
                navDeepLink {
                    uriPattern = "https://heir.es/app/agent/{agentType}"
                }
            )
        ) { backStackEntry ->
            val agentTypeStr = backStackEntry.arguments?.getString("agentType") ?: "eliza"
            val agentType = when (agentTypeStr.lowercase()) {
                "elysium" -> AgentType.ELYSIUM
                else -> AgentType.ELIZA
            }
            
            AgentChatScreen(
                apiClient = apiClient,
                initialAgentType = agentType,
                onNavigateBack = {
                    navController.popBackStack()
                }
            )
        }
    }
}

