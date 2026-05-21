package es.heir.app.ui.theme

import android.app.Activity
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

// Primary Gold
val HeirGold = Color(0xFFCFB53B)
val HeirGoldLight = Color(0xFFE8D171)
val HeirGoldDark = Color(0xFFA08C2C)
val HeirGoldMuted = Color(0xFF8B7832)

// Background & Surfaces
val HeirBlack = Color(0xFF0A0A0A)
val HeirBlackPure = Color(0xFF000000)
val HeirDarkSurface = Color(0xFF111111)
val HeirDarkSurfaceElevated = Color(0xFF1A1A1A)
val HeirDarkSurfaceCard = Color(0xFF141414)

// Borders & Dividers
val HeirDarkBorder = Color(0xFF2A2A2A)
val HeirDarkBorderLight = Color(0xFF333333)
val HeirDarkBorderSubtle = Color(0xFF1F1F1F)

// Text Colors
val HeirTextPrimary = Color(0xFFFFFFFF)
val HeirTextSecondary = Color(0xFFB3B3B3)
val HeirTextMuted = Color(0xFF666666)
val HeirTextDisabled = Color(0xFF444444)

// Eliza - Estate Planning (Teal)
val ElizaAccent = Color(0xFF4ECDC4)
val ElizaAccentLight = Color(0xFF7EDCD6)
val ElizaAccentDark = Color(0xFF2A9D94)
val ElizaAccentMuted = Color(0xFF4ECDC4).copy(alpha = 0.15f)

// Elysium - Funeral Planning (Purple)
val ElysiumAccent = Color(0xFF9B59B6)
val ElysiumAccentLight = Color(0xFFBB8AD3)
val ElysiumAccentDark = Color(0xFF7B3F96)
val ElysiumAccentMuted = Color(0xFF9B59B6).copy(alpha = 0.15f)

// Status Colors
val HeirSuccess = Color(0xFF4CAF50)
val HeirSuccessLight = Color(0xFF81C784)
val HeirWarning = Color(0xFFFFC107)
val HeirWarningLight = Color(0xFFFFD54F)
val HeirError = Color(0xFFEF5350)
val HeirErrorLight = Color(0xFFEF9A9A)
val HeirInfo = Color(0xFF2196F3)

// Glassmorphism Colors
val GlassSurface = Color(0xFF1A1A1A).copy(alpha = 0.7f)
val GlassSurfaceLight = Color(0xFF252525).copy(alpha = 0.6f)
val GlassBorder = Color(0xFFFFFFFF).copy(alpha = 0.08f)
val GlassBorderLight = Color(0xFFFFFFFF).copy(alpha = 0.12f)
val GlassHighlight = Color(0xFFFFFFFF).copy(alpha = 0.05f)

// Gold gradients
val GoldGradient = Brush.linearGradient(
    colors = listOf(HeirGoldLight, HeirGold, HeirGoldDark)
)

val GoldShimmer = Brush.linearGradient(
    colors = listOf(
        HeirGold.copy(alpha = 0.8f),
        HeirGoldLight,
        HeirGold,
        HeirGoldLight.copy(alpha = 0.9f),
        HeirGold.copy(alpha = 0.8f)
    )
)

val GoldToWhite = Brush.linearGradient(
    colors = listOf(HeirGold, HeirTextPrimary)
)

val WhiteToGold = Brush.linearGradient(
    colors = listOf(HeirTextPrimary, HeirGold)
)

// Dark depth gradients
val DarkDepthGradient = Brush.verticalGradient(
    colors = listOf(HeirBlack, HeirDarkSurface, HeirBlack)
)

val DarkRadialGlow = Brush.radialGradient(
    colors = listOf(HeirDarkSurfaceElevated, HeirBlack)
)

val GoldGlow = Brush.radialGradient(
    colors = listOf(HeirGold.copy(alpha = 0.15f), Color.Transparent)
)

// Agent gradients
val ElizaGradient = Brush.linearGradient(
    colors = listOf(ElizaAccentLight, ElizaAccent, ElizaAccentDark)
)

val ElysiumGradient = Brush.linearGradient(
    colors = listOf(ElysiumAccentLight, ElysiumAccent, ElysiumAccentDark)
)

// Glassmorphism gradient overlay
val GlassOverlay = Brush.verticalGradient(
    colors = listOf(GlassHighlight, Color.Transparent, Color.Transparent, GlassBorder)
)

// Color Scheme
private val HeirDarkColorScheme = darkColorScheme(
    primary = HeirGold,
    onPrimary = HeirBlack,
    primaryContainer = HeirGoldDark,
    onPrimaryContainer = HeirTextPrimary,
    secondary = ElizaAccent,
    onSecondary = HeirBlack,
    secondaryContainer = ElizaAccentDark,
    onSecondaryContainer = HeirTextPrimary,
    tertiary = ElysiumAccent,
    onTertiary = HeirTextPrimary,
    tertiaryContainer = ElysiumAccentDark,
    onTertiaryContainer = HeirTextPrimary,
    background = HeirBlack,
    onBackground = HeirTextPrimary,
    surface = HeirDarkSurface,
    onSurface = HeirTextPrimary,
    surfaceVariant = HeirDarkSurfaceCard,
    onSurfaceVariant = HeirTextSecondary,
    surfaceContainerLowest = HeirBlackPure,
    surfaceContainerLow = HeirBlack,
    surfaceContainer = HeirDarkSurface,
    surfaceContainerHigh = HeirDarkSurfaceCard,
    surfaceContainerHighest = HeirDarkSurfaceElevated,
    outline = HeirDarkBorder,
    outlineVariant = HeirDarkBorderSubtle,
    error = HeirError,
    onError = HeirTextPrimary,
    errorContainer = HeirError.copy(alpha = 0.2f),
    onErrorContainer = HeirErrorLight,
    inverseSurface = HeirTextPrimary,
    inverseOnSurface = HeirBlack,
    inversePrimary = HeirGoldDark,
    scrim = HeirBlackPure.copy(alpha = 0.5f)
)

@Composable
fun HeirTheme(content: @Composable () -> Unit) {
    val colorScheme = HeirDarkColorScheme
    val view = LocalView.current
    
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            window.statusBarColor = HeirBlack.toArgb()
            window.navigationBarColor = HeirBlack.toArgb()
            WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars = false
        }
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = HeirTypography,
        content = content
    )
}

@Composable
fun HeirAppTheme(content: @Composable () -> Unit) = HeirTheme(content)
