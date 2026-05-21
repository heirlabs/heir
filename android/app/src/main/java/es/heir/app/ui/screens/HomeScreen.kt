package es.heir.app.ui.screens

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import es.heir.app.HeirApiClient
import es.heir.app.ui.components.*
import es.heir.app.ui.theme.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.util.Calendar

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    apiClient: HeirApiClient,
    onNavigateToAgent: (AgentType) -> Unit,
    onLogout: () -> Unit
) {
    val scope = rememberCoroutineScope()
    val userEmail by apiClient.userEmail.collectAsState()
    val haptic = LocalHapticFeedback.current
    
    // Animation states for staggered entrance
    var isVisible by remember { mutableStateOf(false) }
    
    LaunchedEffect(Unit) {
        delay(100)
        isVisible = true
    }
    
    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        AnimatedLogo()
                        
                        Spacer(modifier = Modifier.width(12.dp))
                        
                        GradientText(
                            text = "HEIR",
                            gradient = GoldShimmer,
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 3.sp
                        )
                    }
                },
                actions = {
                    IconButton(
                        onClick = {
                            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                            scope.launch {
                                apiClient.logout()
                                onLogout()
                            }
                        }
                    ) {
                        Icon(
                            Icons.AutoMirrored.Filled.Logout,
                            contentDescription = "Logout",
                            tint = HeirTextMuted
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = HeirBlack,
                    titleContentColor = HeirTextPrimary
                )
            )
        },
        containerColor = HeirBlack
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
            verticalArrangement = Arrangement.spacedBy(20.dp),
            contentPadding = PaddingValues(bottom = 24.dp)
        ) {
            // Welcome section with time-based greeting
            item {
                AnimatedVisibility(
                    visible = isVisible,
                    enter = fadeIn(tween(400)) + slideInVertically(tween(400)) { -40 }
                ) {
                    WelcomeSection(userEmail = userEmail)
                }
            }
            
            // Quick Stats
            item {
                AnimatedVisibility(
                    visible = isVisible,
                    enter = fadeIn(tween(400, delayMillis = 100)) + slideInVertically(tween(400, delayMillis = 100)) { -40 }
                ) {
                    QuickStatsRow()
                }
            }
            
            // AI Agents section header
            item {
                AnimatedVisibility(
                    visible = isVisible,
                    enter = fadeIn(tween(400, delayMillis = 200))
                ) {
                    SectionHeader(
                        title = "AI Agents",
                        icon = Icons.Default.AutoAwesome
                    )
                }
            }
            
            // Agent Cards
            item {
                AnimatedVisibility(
                    visible = isVisible,
                    enter = fadeIn(tween(400, delayMillis = 250)) + slideInHorizontally(tween(500, delayMillis = 250)) { -100 }
                ) {
                    EnhancedAgentCard(
                        title = "Eliza",
                        subtitle = "Estate Planning Companion",
                        description = "Plan your inheritance with culturally-aware AI guidance. Supports Islamic, Common Law, Civil Law, and more.",
                        icon = Icons.Default.FamilyRestroom,
                        accentColor = ElizaAccent,
                        gradient = ElizaGradient,
                        onClick = {
                            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                            onNavigateToAgent(AgentType.ELIZA)
                        }
                    )
                }
            }
            
            item {
                AnimatedVisibility(
                    visible = isVisible,
                    enter = fadeIn(tween(400, delayMillis = 350)) + slideInHorizontally(tween(500, delayMillis = 350)) { 100 }
                ) {
                    EnhancedAgentCard(
                        title = "Elysium Architect",
                        subtitle = "Funeral Planning Guide",
                        description = "Design a meaningful farewell ceremony that honors your beliefs, values, and cultural heritage.",
                        icon = Icons.Default.AutoAwesome,
                        accentColor = ElysiumAccent,
                        gradient = ElysiumGradient,
                        onClick = {
                            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                            onNavigateToAgent(AgentType.ELYSIUM)
                        }
                    )
                }
            }
            
            // Quick Actions section
            item {
                AnimatedVisibility(
                    visible = isVisible,
                    enter = fadeIn(tween(400, delayMillis = 400))
                ) {
                    SectionHeader(
                        title = "Quick Actions",
                        icon = Icons.Outlined.TouchApp
                    )
                }
            }
            
            // Quick action buttons
            item {
                AnimatedVisibility(
                    visible = isVisible,
                    enter = fadeIn(tween(400, delayMillis = 450)) + slideInVertically(tween(400, delayMillis = 450)) { 40 }
                ) {
                    QuickActionsGrid(haptic = haptic)
                }
            }
            
            // Recent Activity section
            item {
                AnimatedVisibility(
                    visible = isVisible,
                    enter = fadeIn(tween(400, delayMillis = 500))
                ) {
                    SectionHeader(
                        title = "Recent Activity",
                        icon = Icons.Outlined.History
                    )
                }
            }
            
            item {
                AnimatedVisibility(
                    visible = isVisible,
                    enter = fadeIn(tween(400, delayMillis = 550)) + slideInVertically(tween(400, delayMillis = 550)) { 40 }
                ) {
                    RecentActivityCard()
                }
            }
        }
    }
}

@Composable
private fun AnimatedLogo() {
    val infiniteTransition = rememberInfiniteTransition(label = "logo")
    
    val glowAlpha by infiniteTransition.animateFloat(
        initialValue = 0.4f,
        targetValue = 0.7f,
        animationSpec = infiniteRepeatable(
            animation = tween(2000, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "glow"
    )
    
    Box(
        modifier = Modifier
            .size(36.dp)
            .background(
                brush = Brush.radialGradient(
                    colors = listOf(
                        HeirGold.copy(alpha = glowAlpha * 0.5f),
                        Color.Transparent
                    )
                )
            ),
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .size(32.dp)
                .background(
                    brush = GoldGradient,
                    shape = RoundedCornerShape(8.dp)
                )
                .border(
                    width = 1.dp,
                    brush = Brush.linearGradient(
                        colors = listOf(
                            Color.White.copy(alpha = 0.3f),
                            Color.Transparent
                        )
                    ),
                    shape = RoundedCornerShape(8.dp)
                ),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = "H",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = HeirBlack
            )
        }
    }
}

@Composable
private fun WelcomeSection(userEmail: String?) {
    val greeting = remember {
        when (Calendar.getInstance().get(Calendar.HOUR_OF_DAY)) {
            in 5..11 -> "Good morning"
            in 12..16 -> "Good afternoon"
            in 17..20 -> "Good evening"
            else -> "Welcome back"
        }
    }
    
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp)
    ) {
        Text(
            text = greeting,
            style = MaterialTheme.typography.titleMedium,
            color = HeirTextMuted
        )
        
        Spacer(modifier = Modifier.height(4.dp))
        
        Text(
            text = userEmail?.substringBefore("@") ?: "User",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
            color = HeirTextPrimary
        )
    }
}

@Composable
private fun QuickStatsRow() {
    LazyRow(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        contentPadding = PaddingValues(horizontal = 16.dp)
    ) {
        item {
            StatCard(
                value = "0",
                label = "Active Contracts",
                icon = Icons.Outlined.Description,
                color = HeirGold
            )
        }
        item {
            StatCard(
                value = "0",
                label = "Beneficiaries",
                icon = Icons.Outlined.People,
                color = ElizaAccent
            )
        }
        item {
            StatCard(
                value = "Now",
                label = "Last Check-in",
                icon = Icons.Outlined.AccessTime,
                color = HeirSuccess
            )
        }
    }
}

@Composable
private fun StatCard(
    value: String,
    label: String,
    icon: ImageVector,
    color: Color
) {
    GlassmorphismCard(
        modifier = Modifier.width(140.dp),
        cornerRadius = 16.dp,
        borderColor = color.copy(alpha = 0.2f)
    ) {
        Column(
            modifier = Modifier.padding(16.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = color,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.weight(1f))
                PulsingDot(color = color, size = 6.dp, isActive = true)
            }
            
            Spacer(modifier = Modifier.height(12.dp))
            
            Text(
                text = value,
                style = MaterialTheme.typography.headlineMedium,
                fontWeight = FontWeight.Bold,
                color = HeirTextPrimary
            )
            
            Text(
                text = label,
                style = MaterialTheme.typography.bodySmall,
                color = HeirTextMuted
            )
        }
    }
}

@Composable
private fun SectionHeader(
    title: String,
    icon: ImageVector
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = HeirGold,
            modifier = Modifier.size(20.dp)
        )
        
        Spacer(modifier = Modifier.width(8.dp))
        
        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold,
            color = HeirGold
        )
    }
}

@Composable
private fun EnhancedAgentCard(
    title: String,
    subtitle: String,
    description: String,
    icon: ImageVector,
    accentColor: Color,
    gradient: Brush,
    onClick: () -> Unit
) {
    var isPressed by remember { mutableStateOf(false) }
    
    val scale by animateFloatAsState(
        targetValue = if (isPressed) 0.98f else 1f,
        animationSpec = spring(dampingRatio = 0.8f),
        label = "card_scale"
    )
    
    Card(
        onClick = {
            isPressed = true
            onClick()
        },
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp)
            .scale(scale),
        colors = CardDefaults.cardColors(containerColor = Color.Transparent),
        shape = RoundedCornerShape(20.dp)
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(HeirDarkSurfaceCard)
                .border(
                    width = 1.dp,
                    brush = Brush.linearGradient(
                        colors = listOf(
                            accentColor.copy(alpha = 0.3f),
                            accentColor.copy(alpha = 0.1f),
                            Color.Transparent
                        )
                    ),
                    shape = RoundedCornerShape(20.dp)
                )
        ) {
            // Subtle gradient glow in corner
            Box(
                modifier = Modifier
                    .size(150.dp)
                    .align(Alignment.TopEnd)
                    .background(
                        brush = Brush.radialGradient(
                            colors = listOf(
                                accentColor.copy(alpha = 0.08f),
                                Color.Transparent
                            )
                        )
                    )
            )
            
            Column(
                modifier = Modifier.padding(20.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    // Icon with gradient background
                    Box(
                        modifier = Modifier
                            .size(52.dp)
                            .background(
                                color = accentColor.copy(alpha = 0.15f),
                                shape = RoundedCornerShape(14.dp)
                            )
                            .border(
                                width = 1.dp,
                                color = accentColor.copy(alpha = 0.3f),
                                shape = RoundedCornerShape(14.dp)
                            ),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = icon,
                            contentDescription = null,
                            tint = accentColor,
                            modifier = Modifier.size(28.dp)
                        )
                    }
                    
                    Spacer(modifier = Modifier.width(16.dp))
                    
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = title,
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold,
                            color = HeirTextPrimary
                        )
                        
                        StatusIndicator(
                            label = subtitle,
                            isOnline = true,
                            color = accentColor
                        )
                    }
                    
                    // Chat icon
                    Surface(
                        modifier = Modifier.size(40.dp),
                        color = accentColor.copy(alpha = 0.1f),
                        shape = CircleShape
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.Chat,
                                contentDescription = "Start chat",
                                tint = accentColor,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }
                }
                
                Spacer(modifier = Modifier.height(16.dp))
                
                Text(
                    text = description,
                    style = MaterialTheme.typography.bodyMedium,
                    color = HeirTextSecondary,
                    lineHeight = 22.sp
                )
            }
        }
    }
    
    LaunchedEffect(isPressed) {
        if (isPressed) {
            delay(100)
            isPressed = false
        }
    }
}

@Composable
private fun QuickActionsGrid(haptic: androidx.compose.ui.hapticfeedback.HapticFeedback) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            EnhancedQuickAction(
                icon = Icons.Outlined.Description,
                label = "My Contracts",
                color = HeirGold,
                modifier = Modifier.weight(1f),
                onClick = { haptic.performHapticFeedback(HapticFeedbackType.LongPress) }
            )
            
            EnhancedQuickAction(
                icon = Icons.Outlined.AccountBalanceWallet,
                label = "Wallets",
                color = ElizaAccent,
                modifier = Modifier.weight(1f),
                onClick = { haptic.performHapticFeedback(HapticFeedbackType.LongPress) }
            )
        }
        
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            EnhancedQuickAction(
                icon = Icons.Outlined.Verified,
                label = "Beneficiary",
                color = ElysiumAccent,
                modifier = Modifier.weight(1f),
                onClick = { haptic.performHapticFeedback(HapticFeedbackType.LongPress) }
            )
            
            EnhancedQuickAction(
                icon = Icons.Outlined.Settings,
                label = "Settings",
                color = HeirTextSecondary,
                modifier = Modifier.weight(1f),
                onClick = { haptic.performHapticFeedback(HapticFeedbackType.LongPress) }
            )
        }
    }
}

@Composable
private fun EnhancedQuickAction(
    icon: ImageVector,
    label: String,
    color: Color,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    var isPressed by remember { mutableStateOf(false) }
    
    val scale by animateFloatAsState(
        targetValue = if (isPressed) 0.95f else 1f,
        animationSpec = spring(dampingRatio = 0.8f),
        label = "action_scale"
    )
    
    GlassmorphismCard(
        modifier = modifier
            .scale(scale)
            .clip(RoundedCornerShape(16.dp)),
        cornerRadius = 16.dp,
        borderColor = color.copy(alpha = 0.2f)
    ) {
        Surface(
            onClick = {
                isPressed = true
                onClick()
            },
            color = Color.Transparent
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = color,
                    modifier = Modifier.size(28.dp)
                )
                
                Spacer(modifier = Modifier.height(10.dp))
                
                Text(
                    text = label,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Medium,
                    color = HeirTextSecondary
                )
            }
        }
    }
    
    LaunchedEffect(isPressed) {
        if (isPressed) {
            delay(100)
            isPressed = false
        }
    }
}

@Composable
private fun RecentActivityCard() {
    GlassmorphismCard(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp),
        cornerRadius = 16.dp
    ) {
        Column(
            modifier = Modifier.padding(20.dp)
        ) {
            // Empty state
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = Icons.Outlined.History,
                    contentDescription = null,
                    tint = HeirTextMuted,
                    modifier = Modifier.size(24.dp)
                )
                
                Spacer(modifier = Modifier.width(12.dp))
                
                Text(
                    text = "No recent activity",
                    style = MaterialTheme.typography.bodyMedium,
                    color = HeirTextMuted
                )
            }
            
            Spacer(modifier = Modifier.height(12.dp))
            
            Text(
                text = "Start a conversation with Eliza to plan your inheritance or chat with Elysium Architect to design your ceremony.",
                style = MaterialTheme.typography.bodySmall,
                color = HeirTextMuted,
                lineHeight = 18.sp,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

enum class AgentType {
    ELIZA,
    ELYSIUM
}
