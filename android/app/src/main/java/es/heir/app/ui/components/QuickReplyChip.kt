package es.heir.app.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import es.heir.app.ui.theme.*

/**
 * Quick reply chip for suggested prompts
 */
@Composable
fun QuickReplyChip(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    accentColor: Color = HeirGold,
    icon: ImageVector? = null,
    enabled: Boolean = true
) {
    val haptic = LocalHapticFeedback.current
    
    var isPressed by remember { mutableStateOf(false) }
    
    val backgroundColor by animateColorAsState(
        targetValue = if (isPressed) accentColor.copy(alpha = 0.2f) else Color.Transparent,
        animationSpec = tween(100),
        label = "chip_bg"
    )
    
    val borderColor by animateColorAsState(
        targetValue = if (isPressed) accentColor else accentColor.copy(alpha = 0.5f),
        animationSpec = tween(100),
        label = "chip_border"
    )
    
    AssistChip(
        onClick = {
            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
            onClick()
        },
        label = {
            Text(
                text = text,
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.Medium,
                color = if (enabled) HeirTextPrimary else HeirTextDisabled
            )
        },
        modifier = modifier,
        enabled = enabled,
        leadingIcon = icon?.let { 
            {
                Icon(
                    imageVector = it,
                    contentDescription = null,
                    modifier = Modifier.size(16.dp),
                    tint = if (enabled) accentColor else HeirTextDisabled
                )
            }
        },
        shape = RoundedCornerShape(20.dp),
        colors = AssistChipDefaults.assistChipColors(
            containerColor = backgroundColor,
            labelColor = HeirTextPrimary,
            disabledContainerColor = Color.Transparent,
            disabledLabelColor = HeirTextDisabled
        ),
        border = AssistChipDefaults.assistChipBorder(
            enabled = enabled,
            borderColor = borderColor,
            disabledBorderColor = HeirDarkBorder
        )
    )
}

/**
 * Row of quick reply suggestions
 */
@Composable
fun QuickReplySuggestions(
    suggestions: List<String>,
    onSuggestionClick: (String) -> Unit,
    modifier: Modifier = Modifier,
    accentColor: Color = HeirGold,
    enabled: Boolean = true
) {
    LazyRow(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        contentPadding = PaddingValues(horizontal = 16.dp)
    ) {
        items(suggestions) { suggestion ->
            QuickReplyChip(
                text = suggestion,
                onClick = { onSuggestionClick(suggestion) },
                accentColor = accentColor,
                enabled = enabled
            )
        }
    }
}

/**
 * Predefined quick replies for different agent types
 */
object QuickReplies {
    val elizaStarters = listOf(
        "How do I start planning?",
        "What is a dead man's switch?",
        "Add a beneficiary",
        "Review my will"
    )
    
    val elizaFollowUps = listOf(
        "Tell me more",
        "What are my options?",
        "How does that work?",
        "Show example"
    )
    
    val elysiumStarters = listOf(
        "Begin ceremony planning",
        "Religious preferences",
        "Music selections",
        "Final messages"
    )
    
    val elysiumFollowUps = listOf(
        "Continue",
        "More details",
        "Different option",
        "Save preference"
    )
}
