package es.heir.app.ui.components

import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import es.heir.app.ui.theme.*

/**
 * Shimmer loading effect for skeleton screens
 */
@Composable
fun ShimmerBox(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(8.dp),
    baseColor: Color = HeirDarkSurfaceCard,
    highlightColor: Color = HeirDarkSurfaceElevated
) {
    val infiniteTransition = rememberInfiniteTransition(label = "shimmer")
    
    val translateX by infiniteTransition.animateFloat(
        initialValue = -300f,
        targetValue = 1000f,
        animationSpec = infiniteRepeatable(
            animation = tween(1200, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "shimmer_translate"
    )
    
    val shimmerGradient = Brush.linearGradient(
        colors = listOf(
            baseColor,
            highlightColor,
            baseColor
        ),
        start = Offset(translateX, 0f),
        end = Offset(translateX + 300f, 0f)
    )
    
    Box(
        modifier = modifier
            .clip(shape)
            .background(shimmerGradient)
    )
}

/**
 * Shimmer text placeholder
 */
@Composable
fun ShimmerText(
    width: Dp,
    modifier: Modifier = Modifier,
    height: Dp = 16.dp
) {
    ShimmerBox(
        modifier = modifier
            .width(width)
            .height(height),
        shape = RoundedCornerShape(4.dp)
    )
}

/**
 * Shimmer circle placeholder (avatars, icons)
 */
@Composable
fun ShimmerCircle(
    size: Dp,
    modifier: Modifier = Modifier
) {
    ShimmerBox(
        modifier = modifier.size(size),
        shape = CircleShape
    )
}

/**
 * Shimmer card placeholder
 */
@Composable
fun ShimmerCard(
    modifier: Modifier = Modifier,
    height: Dp = 120.dp
) {
    ShimmerBox(
        modifier = modifier
            .fillMaxWidth()
            .height(height),
        shape = RoundedCornerShape(16.dp)
    )
}

/**
 * Full message bubble skeleton
 */
@Composable
fun ShimmerMessageBubble(
    modifier: Modifier = Modifier,
    isFromUser: Boolean = false,
    width: Dp = 200.dp
) {
    Column(
        modifier = modifier
            .width(width)
            .padding(if (isFromUser) PaddingValues(start = 60.dp) else PaddingValues(end = 60.dp))
    ) {
        ShimmerBox(
            modifier = Modifier
                .fillMaxWidth()
                .height(60.dp),
            shape = RoundedCornerShape(
                topStart = 16.dp,
                topEnd = 16.dp,
                bottomStart = if (isFromUser) 16.dp else 4.dp,
                bottomEnd = if (isFromUser) 4.dp else 16.dp
            )
        )
    }
}

/**
 * Agent card skeleton
 */
@Composable
fun ShimmerAgentCard(
    modifier: Modifier = Modifier
) {
    GlassmorphismCard(
        modifier = modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier.padding(20.dp)
        ) {
            Row {
                ShimmerCircle(size = 48.dp)
                Spacer(modifier = Modifier.width(16.dp))
                Column(modifier = Modifier.weight(1f)) {
                    ShimmerText(width = 100.dp, height = 20.dp)
                    Spacer(modifier = Modifier.height(8.dp))
                    ShimmerText(width = 150.dp, height = 14.dp)
                }
            }
            Spacer(modifier = Modifier.height(16.dp))
            ShimmerText(width = 250.dp, height = 14.dp)
            Spacer(modifier = Modifier.height(4.dp))
            ShimmerText(width = 200.dp, height = 14.dp)
        }
    }
}
