package es.heir.app.ui.screens

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Error
import androidx.compose.material.icons.filled.Key
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import es.heir.app.HeirApiClient
import es.heir.app.MagicLinkParams
import es.heir.app.ui.components.*
import es.heir.app.ui.theme.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

enum class LoginState {
    EMAIL_INPUT,
    WAITING_FOR_LINK,
    LINK_SENT,
    TOKEN_INPUT,
    LOGGING_IN,
    AUTO_VERIFYING,
    SUCCESS
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LoginScreen(
    apiClient: HeirApiClient,
    magicLinkParams: MagicLinkParams? = null,
    onLoginSuccess: () -> Unit
) {
    var email by remember { mutableStateOf(magicLinkParams?.email ?: "") }
    var token by remember { mutableStateOf(magicLinkParams?.token ?: "") }
    var loginState by remember { 
        mutableStateOf(
            if (magicLinkParams != null) LoginState.AUTO_VERIFYING else LoginState.EMAIL_INPUT
        ) 
    }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var sentToEmail by remember { mutableStateOf<String?>(null) }
    
    val scope = rememberCoroutineScope()
    val keyboardController = LocalSoftwareKeyboardController.current
    val tokenFocusRequester = remember { FocusRequester() }
    val haptic = LocalHapticFeedback.current
    
    // Auto-verify if magic link params provided
    LaunchedEffect(magicLinkParams) {
        if (magicLinkParams != null) {
            loginState = LoginState.AUTO_VERIFYING
            val result = apiClient.verifyMagicLink(magicLinkParams.email, magicLinkParams.token)
            result.fold(
                onSuccess = { 
                    loginState = LoginState.SUCCESS
                    delay(1000)
                    onLoginSuccess() 
                },
                onFailure = { e ->
                    errorMessage = "Verification failed: ${e.message}"
                    loginState = LoginState.EMAIL_INPUT
                    email = magicLinkParams.email
                }
            )
        }
    }
    
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(HeirBlack)
    ) {
        // Animated background
        AnimatedGoldBackground()
        
        // Main content
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            // Animated Logo
            AnimatedLogo(
                isSuccess = loginState == LoginState.SUCCESS
            )
            
            Spacer(modifier = Modifier.height(24.dp))
            
            // Brand name with gradient
            GradientText(
                text = "HEIR",
                gradient = GoldShimmer,
                style = MaterialTheme.typography.headlineLarge,
                fontWeight = FontWeight.Bold,
                letterSpacing = 6.sp
            )
            
            Spacer(modifier = Modifier.height(8.dp))
            
            Text(
                text = "Secure. Immutable. Eternal.",
                style = MaterialTheme.typography.bodyMedium,
                color = HeirTextMuted,
                letterSpacing = 2.sp
            )
            
            Spacer(modifier = Modifier.height(48.dp))
            
            // Glass card container for form
            AnimatedContent(
                targetState = loginState,
                transitionSpec = {
                    (fadeIn(animationSpec = tween(300)) + 
                     slideInVertically(animationSpec = spring(dampingRatio = 0.8f)))
                        .togetherWith(
                            fadeOut(animationSpec = tween(200)) + 
                            slideOutVertically(animationSpec = tween(200))
                        )
                },
                label = "login_state_animation"
            ) { state ->
                GlassmorphismCard(
                    modifier = Modifier.fillMaxWidth(),
                    cornerRadius = 24.dp,
                    borderColor = when (state) {
                        LoginState.SUCCESS -> HeirSuccess.copy(alpha = 0.5f)
                        LoginState.LINK_SENT -> HeirGold.copy(alpha = 0.3f)
                        else -> GlassBorder
                    }
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        when (state) {
                            LoginState.EMAIL_INPUT -> EmailInputContent(
                                email = email,
                                onEmailChange = { 
                                    email = it.trim()
                                    errorMessage = null
                                },
                                onSubmit = {
                                    if (email.isNotBlank() && email.contains("@")) {
                                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                                        keyboardController?.hide()
                                        scope.launch {
                                            errorMessage = null
                                            loginState = LoginState.WAITING_FOR_LINK
                                            val result = apiClient.requestMagicLink(email)
                                            result.fold(
                                                onSuccess = { 
                                                    sentToEmail = email
                                                    loginState = LoginState.LINK_SENT
                                                },
                                                onFailure = { e ->
                                                    errorMessage = e.message
                                                    loginState = LoginState.EMAIL_INPUT
                                                }
                                            )
                                        }
                                    }
                                }
                            )
                            
                            LoginState.WAITING_FOR_LINK, LoginState.LOGGING_IN, LoginState.AUTO_VERIFYING -> {
                                LoadingContent(
                                    message = when (state) {
                                        LoginState.WAITING_FOR_LINK -> "Sending magic link..."
                                        LoginState.AUTO_VERIFYING -> "Verifying magic link..."
                                        else -> "Logging in..."
                                    }
                                )
                            }
                            
                            LoginState.LINK_SENT -> LinkSentContent(
                                email = sentToEmail ?: email,
                                onEnterManually = { loginState = LoginState.TOKEN_INPUT },
                                onUseDifferentEmail = {
                                    loginState = LoginState.EMAIL_INPUT
                                    sentToEmail = null
                                }
                            )
                            
                            LoginState.TOKEN_INPUT -> TokenInputContent(
                                token = token,
                                onTokenChange = { token = it.trim() },
                                focusRequester = tokenFocusRequester,
                                onSubmit = {
                                    if (token.isNotBlank()) {
                                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                                        keyboardController?.hide()
                                        val verifyEmail = sentToEmail ?: email
                                        scope.launch {
                                            loginState = LoginState.LOGGING_IN
                                            val result = apiClient.verifyMagicLink(verifyEmail, token)
                                            result.fold(
                                                onSuccess = { 
                                                    loginState = LoginState.SUCCESS
                                                    delay(1000)
                                                    onLoginSuccess() 
                                                },
                                                onFailure = { e ->
                                                    errorMessage = e.message
                                                    loginState = LoginState.TOKEN_INPUT
                                                }
                                            )
                                        }
                                    }
                                },
                                onBack = { loginState = LoginState.LINK_SENT },
                                onUseDifferentEmail = {
                                    loginState = LoginState.EMAIL_INPUT
                                    token = ""
                                    sentToEmail = null
                                }
                            )
                            
                            LoginState.SUCCESS -> SuccessContent()
                        }
                    }
                }
            }
            
            // Error message
            AnimatedVisibility(
                visible = errorMessage != null,
                enter = fadeIn() + slideInVertically { it },
                exit = fadeOut() + slideOutVertically { it }
            ) {
                errorMessage?.let { error ->
                    Spacer(modifier = Modifier.height(16.dp))
                    
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        color = HeirError.copy(alpha = 0.15f),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Row(
                            modifier = Modifier.padding(16.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Default.Error,
                                contentDescription = null,
                                tint = HeirError,
                                modifier = Modifier.size(20.dp)
                            )
                            Spacer(modifier = Modifier.width(12.dp))
                            Text(
                                text = error,
                                color = HeirErrorLight,
                                style = MaterialTheme.typography.bodyMedium
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AnimatedGoldBackground() {
    val infiniteTransition = rememberInfiniteTransition(label = "bg_animation")
    
    val offset1 by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(20000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "offset1"
    )
    
    val offset2 by infiniteTransition.animateFloat(
        initialValue = 360f,
        targetValue = 0f,
        animationSpec = infiniteRepeatable(
            animation = tween(25000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "offset2"
    )
    
    Canvas(
        modifier = Modifier
            .fillMaxSize()
            .blur(80.dp)
    ) {
        val canvasWidth = size.width
        val canvasHeight = size.height
        
        // Animated gold orb 1
        drawCircle(
            color = HeirGold.copy(alpha = 0.08f),
            radius = canvasWidth * 0.4f,
            center = Offset(
                x = canvasWidth * 0.3f + cos(Math.toRadians(offset1.toDouble())).toFloat() * 100,
                y = canvasHeight * 0.2f + sin(Math.toRadians(offset1.toDouble())).toFloat() * 50
            )
        )
        
        // Animated gold orb 2
        drawCircle(
            color = HeirGold.copy(alpha = 0.05f),
            radius = canvasWidth * 0.5f,
            center = Offset(
                x = canvasWidth * 0.8f + cos(Math.toRadians(offset2.toDouble())).toFloat() * 80,
                y = canvasHeight * 0.7f + sin(Math.toRadians(offset2.toDouble())).toFloat() * 60
            )
        )
        
        // Subtle purple accent (Elysium hint)
        drawCircle(
            color = ElysiumAccent.copy(alpha = 0.03f),
            radius = canvasWidth * 0.3f,
            center = Offset(
                x = canvasWidth * 0.1f,
                y = canvasHeight * 0.8f
            )
        )
    }
}

@Composable
private fun AnimatedLogo(isSuccess: Boolean) {
    val infiniteTransition = rememberInfiniteTransition(label = "logo_animation")
    
    val glowAlpha by infiniteTransition.animateFloat(
        initialValue = 0.3f,
        targetValue = 0.6f,
        animationSpec = infiniteRepeatable(
            animation = tween(2000, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "glow_alpha"
    )
    
    val scale by animateFloatAsState(
        targetValue = if (isSuccess) 1.2f else 1f,
        animationSpec = spring(dampingRatio = 0.5f),
        label = "logo_scale"
    )
    
    val backgroundColor by animateColorAsState(
        targetValue = if (isSuccess) HeirSuccess else HeirGold,
        animationSpec = tween(500),
        label = "logo_color"
    )
    
    Box(
        contentAlignment = Alignment.Center
    ) {
        // Glow effect
        Box(
            modifier = Modifier
                .size(120.dp)
                .scale(scale * 1.2f)
                .background(
                    brush = Brush.radialGradient(
                        colors = listOf(
                            backgroundColor.copy(alpha = glowAlpha),
                            Color.Transparent
                        )
                    ),
                    shape = RoundedCornerShape(24.dp)
                )
        )
        
        // Logo box
        Box(
            modifier = Modifier
                .size(88.dp)
                .scale(scale)
                .background(
                    brush = Brush.linearGradient(
                        colors = if (isSuccess) {
                            listOf(HeirSuccessLight, HeirSuccess)
                        } else {
                            listOf(HeirGoldLight, HeirGold, HeirGoldDark)
                        }
                    ),
                    shape = RoundedCornerShape(20.dp)
                )
                .border(
                    width = 1.dp,
                    brush = Brush.linearGradient(
                        colors = listOf(
                            Color.White.copy(alpha = 0.3f),
                            Color.Transparent
                        )
                    ),
                    shape = RoundedCornerShape(20.dp)
                ),
            contentAlignment = Alignment.Center
        ) {
            if (isSuccess) {
                Icon(
                    imageVector = Icons.Default.CheckCircle,
                    contentDescription = null,
                    tint = HeirBlack,
                    modifier = Modifier.size(48.dp)
                )
            } else {
                Text(
                    text = "H",
                    style = MaterialTheme.typography.displayMedium,
                    fontWeight = FontWeight.Bold,
                    color = HeirBlack
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun EmailInputContent(
    email: String,
    onEmailChange: (String) -> Unit,
    onSubmit: () -> Unit
) {
    Text(
        text = "Sign in with Magic Link",
        style = MaterialTheme.typography.titleLarge,
        fontWeight = FontWeight.SemiBold,
        color = HeirTextPrimary
    )
    
    Spacer(modifier = Modifier.height(8.dp))
    
    Text(
        text = "Enter your email to receive a secure login link",
        style = MaterialTheme.typography.bodyMedium,
        color = HeirTextSecondary,
        textAlign = TextAlign.Center
    )
    
    Spacer(modifier = Modifier.height(24.dp))
    
    OutlinedTextField(
        value = email,
        onValueChange = onEmailChange,
        label = { Text("Email") },
        leadingIcon = {
            Icon(
                Icons.Default.Email,
                contentDescription = null,
                tint = HeirGold
            )
        },
        keyboardOptions = KeyboardOptions(
            keyboardType = KeyboardType.Email,
            imeAction = ImeAction.Done
        ),
        keyboardActions = KeyboardActions(onDone = { onSubmit() }),
        singleLine = true,
        modifier = Modifier.fillMaxWidth(),
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = HeirGold,
            unfocusedBorderColor = HeirDarkBorder,
            focusedLabelColor = HeirGold,
            cursorColor = HeirGold,
            focusedTextColor = HeirTextPrimary,
            unfocusedTextColor = HeirTextPrimary
        ),
        shape = RoundedCornerShape(12.dp)
    )
    
    Spacer(modifier = Modifier.height(24.dp))
    
    Button(
        onClick = onSubmit,
        enabled = email.isNotBlank() && email.contains("@"),
        modifier = Modifier
            .fillMaxWidth()
            .height(56.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = HeirGold,
            contentColor = HeirBlack,
            disabledContainerColor = HeirGold.copy(alpha = 0.3f),
            disabledContentColor = HeirBlack.copy(alpha = 0.5f)
        ),
        shape = RoundedCornerShape(28.dp)
    ) {
        Text(
            text = "Send Magic Link",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold
        )
    }
}

@Composable
private fun LoadingContent(message: String) {
    Spacer(modifier = Modifier.height(24.dp))
    
    TypingIndicator(
        color = HeirGold,
        dotSize = 12.dp
    )
    
    Spacer(modifier = Modifier.height(24.dp))
    
    Text(
        text = message,
        style = MaterialTheme.typography.bodyLarge,
        color = HeirTextSecondary
    )
    
    Spacer(modifier = Modifier.height(24.dp))
}

@Composable
private fun LinkSentContent(
    email: String,
    onEnterManually: () -> Unit,
    onUseDifferentEmail: () -> Unit
) {
    // Success icon
    Surface(
        modifier = Modifier.size(64.dp),
        color = HeirGold.copy(alpha = 0.15f),
        shape = RoundedCornerShape(32.dp)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(
                imageVector = Icons.Default.CheckCircle,
                contentDescription = null,
                tint = HeirGold,
                modifier = Modifier.size(40.dp)
            )
        }
    }
    
    Spacer(modifier = Modifier.height(24.dp))
    
    Text(
        text = "Magic Link Sent!",
        style = MaterialTheme.typography.headlineSmall,
        fontWeight = FontWeight.Bold,
        color = HeirGold
    )
    
    Spacer(modifier = Modifier.height(12.dp))
    
    Text(
        text = "We've sent a login link to",
        style = MaterialTheme.typography.bodyLarge,
        color = HeirTextSecondary,
        textAlign = TextAlign.Center
    )
    
    Text(
        text = email,
        style = MaterialTheme.typography.bodyLarge,
        fontWeight = FontWeight.SemiBold,
        color = HeirTextPrimary,
        textAlign = TextAlign.Center
    )
    
    Spacer(modifier = Modifier.height(16.dp))
    
    Text(
        text = "Click the link in your email to log in.\nThe link expires in 30 minutes.",
        style = MaterialTheme.typography.bodySmall,
        color = HeirTextMuted,
        textAlign = TextAlign.Center
    )
    
    Spacer(modifier = Modifier.height(24.dp))
    
    TextButton(onClick = onEnterManually) {
        Text(
            text = "Enter token manually",
            color = HeirGold,
            fontWeight = FontWeight.Medium
        )
    }
    
    TextButton(onClick = onUseDifferentEmail) {
        Text(
            text = "Use a different email",
            color = HeirTextMuted
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TokenInputContent(
    token: String,
    onTokenChange: (String) -> Unit,
    focusRequester: FocusRequester,
    onSubmit: () -> Unit,
    onBack: () -> Unit,
    onUseDifferentEmail: () -> Unit
) {
    LaunchedEffect(Unit) {
        focusRequester.requestFocus()
    }
    
    Text(
        text = "Enter Verification Token",
        style = MaterialTheme.typography.titleLarge,
        fontWeight = FontWeight.SemiBold,
        color = HeirTextPrimary
    )
    
    Spacer(modifier = Modifier.height(8.dp))
    
    Text(
        text = "Paste the token from your email",
        style = MaterialTheme.typography.bodyMedium,
        color = HeirTextSecondary,
        textAlign = TextAlign.Center
    )
    
    Spacer(modifier = Modifier.height(24.dp))
    
    OutlinedTextField(
        value = token,
        onValueChange = onTokenChange,
        label = { Text("Verification Token") },
        leadingIcon = {
            Icon(
                Icons.Default.Key,
                contentDescription = null,
                tint = HeirGold
            )
        },
        keyboardOptions = KeyboardOptions(
            keyboardType = KeyboardType.Text,
            imeAction = ImeAction.Done
        ),
        keyboardActions = KeyboardActions(onDone = { onSubmit() }),
        singleLine = true,
        modifier = Modifier
            .fillMaxWidth()
            .focusRequester(focusRequester),
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = HeirGold,
            unfocusedBorderColor = HeirDarkBorder,
            focusedLabelColor = HeirGold,
            cursorColor = HeirGold,
            focusedTextColor = HeirTextPrimary,
            unfocusedTextColor = HeirTextPrimary
        ),
        shape = RoundedCornerShape(12.dp)
    )
    
    Spacer(modifier = Modifier.height(24.dp))
    
    Button(
        onClick = onSubmit,
        enabled = token.isNotBlank(),
        modifier = Modifier
            .fillMaxWidth()
            .height(56.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = HeirGold,
            contentColor = HeirBlack,
            disabledContainerColor = HeirGold.copy(alpha = 0.3f),
            disabledContentColor = HeirBlack.copy(alpha = 0.5f)
        ),
        shape = RoundedCornerShape(28.dp)
    ) {
        Text(
            text = "Verify & Login",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold
        )
    }
    
    Spacer(modifier = Modifier.height(8.dp))
    
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceEvenly
    ) {
        TextButton(onClick = onBack) {
            Text(text = "Back", color = HeirTextSecondary)
        }
        
        TextButton(onClick = onUseDifferentEmail) {
            Text(text = "Different email", color = HeirTextMuted)
        }
    }
}

@Composable
private fun SuccessContent() {
    val infiniteTransition = rememberInfiniteTransition(label = "success")
    
    val scale by infiniteTransition.animateFloat(
        initialValue = 0.95f,
        targetValue = 1.05f,
        animationSpec = infiniteRepeatable(
            animation = tween(1000, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "success_scale"
    )
    
    Spacer(modifier = Modifier.height(16.dp))
    
    Surface(
        modifier = Modifier
            .size(80.dp)
            .scale(scale),
        color = HeirSuccess.copy(alpha = 0.2f),
        shape = RoundedCornerShape(40.dp)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(
                imageVector = Icons.Default.CheckCircle,
                contentDescription = null,
                tint = HeirSuccess,
                modifier = Modifier.size(48.dp)
            )
        }
    }
    
    Spacer(modifier = Modifier.height(24.dp))
    
    Text(
        text = "Welcome to Heir",
        style = MaterialTheme.typography.headlineSmall,
        fontWeight = FontWeight.Bold,
        color = HeirSuccess
    )
    
    Spacer(modifier = Modifier.height(8.dp))
    
    Text(
        text = "Logging you in...",
        style = MaterialTheme.typography.bodyMedium,
        color = HeirTextSecondary
    )
    
    Spacer(modifier = Modifier.height(16.dp))
}
