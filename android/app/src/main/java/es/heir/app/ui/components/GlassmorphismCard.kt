package es.heir.app.ui.components

import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import es.heir.app.ui.theme.*

/**
 * A glassmorphism-styled card with frosted glass effect
 * 
 * @param modifier Modifier for the card
 * @param cornerRadius Corner radius for the card shape
 * @param borderGradient Optional gradient brush for the border
 * @param glowColor Optional glow color for pressed/focused state
 * @param content Content to display inside the card
 */
@Composable
fun GlassmorphismCard(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 16.dp,
    borderGradient: Brush? = null,
    backgroundColor: Color = GlassSurface,
    borderColor: Color = GlassBorder,
    glowColor: Color? = null,
    content: @Composable BoxScope.() -> Unit
) {
    val shape = RoundedCornerShape(cornerRadius)
    
    Box(
        modifier = modifier
            .clip(shape)
            .then(
                if (borderGradient != null) {
                    Modifier.border(1.dp, borderGradient, shape)
                } else {
                    Modifier.border(1.dp, borderColor, shape)
                }
            )
            .background(backgroundColor)
    ) {
        // Highlight overlay at top
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(1.dp)
                .background(GlassHighlight)
        )
        
        content()
    }
}

/**
 * A glassmorphism card with animated gradient border
 */
@Composable
fun AnimatedGlassCard(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 16.dp,
    accentColor: Color = HeirGold,
    isActive: Boolean = false,
    content: @Composable BoxScope.() -> Unit
) {
    val infiniteTransition = rememberInfiniteTransition(label = "border_animation")
    
    val animatedOffset by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(3000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "gradient_offset"
    )
    
    val borderGradient = if (isActive) {
        Brush.sweepGradient(
            0f to accentColor.copy(alpha = 0.3f),
            animatedOffset to accentColor.copy(alpha = 0.8f),
            1f to accentColor.copy(alpha = 0.3f)
        )
    } else {
        null
    }
    
    GlassmorphismCard(
        modifier = modifier,
        cornerRadius = cornerRadius,
        borderGradient = borderGradient,
        borderColor = if (isActive) accentColor.copy(alpha = 0.3f) else GlassBorder,
        content = content
    )
}

/**
 * Elevated glass card with subtle shadow
 */
@Composable
fun ElevatedGlassCard(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 16.dp,
    elevation: Dp = 8.dp,
    content: @Composable BoxScope.() -> Unit
) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(cornerRadius),
        color = Color.Transparent,
        shadowElevation = elevation
    ) {
        GlassmorphismCard(
            cornerRadius = cornerRadius,
            content = content
        )
    }
}
