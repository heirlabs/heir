package es.heir.app.ui.navigation

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.ui.unit.IntOffset

/**
 * Navigation animation specifications for smooth page transitions
 */
object NavAnimations {
    
    // Duration constants
    private const val ENTER_DURATION = 400
    private const val EXIT_DURATION = 300
    
    // Slide + Fade Enter
    val enterTransition: AnimatedContentTransitionScope<*>.() -> EnterTransition = {
        slideInHorizontally(
            initialOffsetX = { fullWidth -> fullWidth / 4 },
            animationSpec = tween(ENTER_DURATION, easing = FastOutSlowInEasing)
        ) + fadeIn(
            animationSpec = tween(ENTER_DURATION, easing = FastOutSlowInEasing)
        )
    }
    
    // Slide + Fade Exit
    val exitTransition: AnimatedContentTransitionScope<*>.() -> ExitTransition = {
        slideOutHorizontally(
            targetOffsetX = { fullWidth -> -fullWidth / 4 },
            animationSpec = tween(EXIT_DURATION, easing = FastOutSlowInEasing)
        ) + fadeOut(
            animationSpec = tween(EXIT_DURATION, easing = FastOutSlowInEasing)
        )
    }
    
    // Pop Enter (coming back)
    val popEnterTransition: AnimatedContentTransitionScope<*>.() -> EnterTransition = {
        slideInHorizontally(
            initialOffsetX = { fullWidth -> -fullWidth / 4 },
            animationSpec = tween(ENTER_DURATION, easing = FastOutSlowInEasing)
        ) + fadeIn(
            animationSpec = tween(ENTER_DURATION, easing = FastOutSlowInEasing)
        )
    }
    
    // Pop Exit (going back)
    val popExitTransition: AnimatedContentTransitionScope<*>.() -> ExitTransition = {
        slideOutHorizontally(
            targetOffsetX = { fullWidth -> fullWidth / 4 },
            animationSpec = tween(EXIT_DURATION, easing = FastOutSlowInEasing)
        ) + fadeOut(
            animationSpec = tween(EXIT_DURATION, easing = FastOutSlowInEasing)
        )
    }
    
    // Vertical transitions for modals/overlays
    val verticalEnter: AnimatedContentTransitionScope<*>.() -> EnterTransition = {
        slideInVertically(
            initialOffsetY = { fullHeight -> fullHeight / 3 },
            animationSpec = spring(dampingRatio = 0.8f, stiffness = Spring.StiffnessMedium)
        ) + fadeIn(
            animationSpec = tween(300)
        )
    }
    
    val verticalExit: AnimatedContentTransitionScope<*>.() -> ExitTransition = {
        slideOutVertically(
            targetOffsetY = { fullHeight -> fullHeight / 3 },
            animationSpec = tween(250)
        ) + fadeOut(
            animationSpec = tween(200)
        )
    }
    
    // Scale transitions for dialogs
    val scaleEnter: EnterTransition = scaleIn(
        initialScale = 0.9f,
        animationSpec = spring(dampingRatio = 0.7f)
    ) + fadeIn(animationSpec = tween(200))
    
    val scaleExit: ExitTransition = scaleOut(
        targetScale = 0.9f,
        animationSpec = tween(150)
    ) + fadeOut(animationSpec = tween(100))
}

/**
 * Animation specs for common UI interactions
 */
object UIAnimations {
    
    // Button press animation
    val buttonPressSpec = spring<Float>(
        dampingRatio = 0.6f,
        stiffness = Spring.StiffnessMedium
    )
    
    // Card elevation animation
    val cardElevationSpec = tween<Float>(
        durationMillis = 200,
        easing = FastOutSlowInEasing
    )
    
    // List item stagger delay
    fun staggerDelay(index: Int, baseDelay: Int = 50): Int = baseDelay * index
    
    // Stagger animation for list items
    fun staggeredEnter(index: Int): EnterTransition {
        val delay = staggerDelay(index)
        return fadeIn(
            animationSpec = tween(300, delayMillis = delay)
        ) + slideInVertically(
            initialOffsetY = { 40 },
            animationSpec = tween(300, delayMillis = delay, easing = FastOutSlowInEasing)
        )
    }
    
    // Shimmer animation spec
    val shimmerSpec = infiniteRepeatable<Float>(
        animation = tween(1200, easing = LinearEasing),
        repeatMode = RepeatMode.Restart
    )
    
    // Pulse animation spec
    val pulseSpec = infiniteRepeatable<Float>(
        animation = tween(800, easing = FastOutSlowInEasing),
        repeatMode = RepeatMode.Reverse
    )
    
    // Bounce animation
    val bounceSpec = spring<Float>(
        dampingRatio = 0.5f,
        stiffness = Spring.StiffnessLow
    )
}
