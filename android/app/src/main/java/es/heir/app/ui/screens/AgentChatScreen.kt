package es.heir.app.ui.screens

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import es.heir.app.HeirApiClient
import es.heir.app.data.Beneficiary
import es.heir.app.data.ChatMessage
import es.heir.app.ui.components.*
import es.heir.app.ui.theme.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json
import java.util.UUID

data class UIMessage(
    val id: String = UUID.randomUUID().toString(),
    val role: String,
    val content: String,
    val beneficiaries: List<Beneficiary> = emptyList(),
    val isLoading: Boolean = false,
    val timestamp: Long = System.currentTimeMillis()
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AgentChatScreen(
    apiClient: HeirApiClient,
    initialAgentType: AgentType,
    onNavigateBack: () -> Unit
) {
    var currentAgent by remember { mutableStateOf(initialAgentType) }
    var inputText by remember { mutableStateOf("") }
    var messages by remember { mutableStateOf(listOf<UIMessage>()) }
    var isLoading by remember { mutableStateOf(false) }
    var sessionId by remember { mutableStateOf<String?>(null) }
    var showScrollToBottom by remember { mutableStateOf(false) }
    
    val scope = rememberCoroutineScope()
    val listState = rememberLazyListState()
    val keyboardController = LocalSoftwareKeyboardController.current
    val haptic = LocalHapticFeedback.current
    
    val accentColor = when (currentAgent) {
        AgentType.ELIZA -> ElizaAccent
        AgentType.ELYSIUM -> ElysiumAccent
    }
    
    val agentGradient = when (currentAgent) {
        AgentType.ELIZA -> ElizaGradient
        AgentType.ELYSIUM -> ElysiumGradient
    }
    
    val agentName = when (currentAgent) {
        AgentType.ELIZA -> "Eliza"
        AgentType.ELYSIUM -> "Elysium Architect"
    }
    
    val quickReplies = when (currentAgent) {
        AgentType.ELIZA -> if (messages.size <= 1) QuickReplies.elizaStarters else QuickReplies.elizaFollowUps
        AgentType.ELYSIUM -> if (messages.size <= 1) QuickReplies.elysiumStarters else QuickReplies.elysiumFollowUps
    }
    
    // Add initial greeting when agent changes
    LaunchedEffect(currentAgent) {
        if (messages.isEmpty() || messages.last().role != "assistant") {
            val greeting = when (currentAgent) {
                AgentType.ELIZA -> "Hello! I'm Eliza, your Estate Planning Companion. I'm here to help you plan your inheritance in a way that honors your values and legal traditions.\n\nWhat would you like to discuss today?"
                AgentType.ELYSIUM -> "Welcome to the Synthesis Sanctuary. I am the Elysium Architect, here to guide you in designing a meaningful farewell ceremony.\n\nThis is a safe space to explore your beliefs and wishes. Tell me, what does a meaningful goodbye look like to you?"
            }
            messages = listOf(UIMessage(role = "assistant", content = greeting))
        }
    }
    
    // Track scroll position for FAB visibility
    LaunchedEffect(listState) {
        snapshotFlow { 
            val lastVisibleItem = listState.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0
            val totalItems = listState.layoutInfo.totalItemsCount
            totalItems - lastVisibleItem > 2
        }.collect { shouldShow ->
            showScrollToBottom = shouldShow
        }
    }
    
    fun sendMessage(messageText: String = inputText) {
        if (messageText.isBlank() || isLoading) return
        
        val userMessage = messageText.trim()
        inputText = ""
        keyboardController?.hide()
        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
        
        // Add user message to UI
        messages = messages + UIMessage(role = "user", content = userMessage)
        isLoading = true
        
        scope.launch {
            // Add loading message
            val loadingId = UUID.randomUUID().toString()
            messages = messages + UIMessage(id = loadingId, role = "assistant", content = "", isLoading = true)
            
            // Scroll to bottom
            delay(100)
            listState.animateScrollToItem(messages.size - 1)
            
            // Prepare chat history for API
            val chatHistory = messages
                .filter { !it.isLoading }
                .map { ChatMessage(role = it.role, content = it.content) }
            
            val result = when (currentAgent) {
                AgentType.ELIZA -> apiClient.chatWithEliza(chatHistory)
                AgentType.ELYSIUM -> apiClient.chatWithElysium(chatHistory, sessionId)
            }
            
            result.fold(
                onSuccess = { response ->
                    val beneficiaries = extractBeneficiaries(response.content)
                    val cleanedContent = cleanActionBlocks(response.content)
                    
                    messages = messages.map {
                        if (it.id == loadingId) {
                            it.copy(
                                content = cleanedContent,
                                beneficiaries = beneficiaries,
                                isLoading = false
                            )
                        } else it
                    }
                },
                onFailure = { error ->
                    messages = messages.map {
                        if (it.id == loadingId) {
                            it.copy(
                                content = "I apologize, but I encountered an error. Please try again.",
                                isLoading = false
                            )
                        } else it
                    }
                }
            )
            
            isLoading = false
            delay(100)
            listState.animateScrollToItem(messages.size - 1)
        }
    }
    
    Scaffold(
        topBar = {
            TopAppBar(
                navigationIcon = {
                    IconButton(onClick = {
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        onNavigateBack()
                    }) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                title = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        // Agent avatar with gradient border
                        Box(
                            modifier = Modifier
                                .size(40.dp)
                                .border(
                                    width = 2.dp,
                                    brush = agentGradient,
                                    shape = CircleShape
                                )
                                .padding(2.dp)
                                .background(
                                    color = accentColor.copy(alpha = 0.15f),
                                    shape = CircleShape
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = when (currentAgent) {
                                    AgentType.ELIZA -> Icons.Default.FamilyRestroom
                                    AgentType.ELYSIUM -> Icons.Default.AutoAwesome
                                },
                                contentDescription = null,
                                tint = accentColor,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                        
                        Spacer(modifier = Modifier.width(12.dp))
                        
                        Column {
                            Text(
                                text = agentName,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = HeirTextPrimary
                            )
                            Row(
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                if (isLoading) {
                                    TypingIndicator(
                                        color = accentColor,
                                        dotSize = 4.dp
                                    )
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(
                                        text = "typing",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = HeirTextMuted
                                    )
                                } else {
                                    StatusIndicator(
                                        label = "Online",
                                        isOnline = true,
                                        color = accentColor
                                    )
                                }
                            }
                        }
                    }
                },
                actions = {
                    // Agent switcher
                    IconButton(onClick = {
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        currentAgent = when (currentAgent) {
                            AgentType.ELIZA -> AgentType.ELYSIUM
                            AgentType.ELYSIUM -> AgentType.ELIZA
                        }
                        messages = emptyList()
                    }) {
                        Icon(
                            Icons.Default.SwapHoriz,
                            contentDescription = "Switch agent",
                            tint = HeirTextSecondary
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = HeirBlack,
                    titleContentColor = HeirTextPrimary,
                    navigationIconContentColor = HeirTextSecondary
                )
            )
        },
        containerColor = HeirBlack,
        floatingActionButton = {
            AnimatedVisibility(
                visible = showScrollToBottom,
                enter = fadeIn() + scaleIn(),
                exit = fadeOut() + scaleOut()
            ) {
                SmallFloatingActionButton(
                    onClick = {
                        scope.launch {
                            listState.animateScrollToItem(messages.size - 1)
                        }
                    },
                    containerColor = accentColor,
                    contentColor = HeirBlack,
                    modifier = Modifier.padding(bottom = 80.dp)
                ) {
                    Icon(
                        Icons.Default.KeyboardArrowDown,
                        contentDescription = "Scroll to bottom"
                    )
                }
            }
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            // Messages list
            LazyColumn(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                state = listState,
                verticalArrangement = Arrangement.spacedBy(12.dp),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp)
            ) {
                items(messages, key = { it.id }) { message ->
                    EnhancedMessageBubble(
                        message = message,
                        accentColor = accentColor,
                        agentGradient = agentGradient
                    )
                }
            }
            
            // Quick replies
            AnimatedVisibility(
                visible = !isLoading && messages.isNotEmpty(),
                enter = fadeIn() + slideInVertically { it },
                exit = fadeOut() + slideOutVertically { it }
            ) {
                QuickReplySuggestions(
                    suggestions = quickReplies,
                    onSuggestionClick = { suggestion ->
                        sendMessage(suggestion)
                    },
                    accentColor = accentColor,
                    enabled = !isLoading,
                    modifier = Modifier.padding(vertical = 8.dp)
                )
            }
            
            // Input area
            EnhancedInputArea(
                inputText = inputText,
                onInputChange = { inputText = it },
                onSend = { sendMessage() },
                isLoading = isLoading,
                accentColor = accentColor,
                agentName = agentName,
                haptic = haptic
            )
        }
    }
}

@Composable
private fun EnhancedMessageBubble(
    message: UIMessage,
    accentColor: Color,
    agentGradient: Brush
) {
    val isUser = message.role == "user"
    
    Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = if (isUser) Alignment.End else Alignment.Start
    ) {
        Box(
            modifier = Modifier
                .widthIn(max = 320.dp)
                .then(
                    if (!isUser && !message.isLoading) {
                        Modifier.border(
                            width = 1.dp,
                            brush = Brush.linearGradient(
                                colors = listOf(
                                    accentColor.copy(alpha = 0.3f),
                                    accentColor.copy(alpha = 0.1f),
                                    Color.Transparent
                                )
                            ),
                            shape = RoundedCornerShape(
                                topStart = 20.dp,
                                topEnd = 20.dp,
                                bottomStart = 4.dp,
                                bottomEnd = 20.dp
                            )
                        )
                    } else Modifier
                )
                .background(
                    color = if (isUser) {
                        accentColor.copy(alpha = 0.15f)
                    } else {
                        HeirDarkSurfaceCard
                    },
                    shape = RoundedCornerShape(
                        topStart = 20.dp,
                        topEnd = 20.dp,
                        bottomStart = if (isUser) 20.dp else 4.dp,
                        bottomEnd = if (isUser) 4.dp else 20.dp
                    )
                )
        ) {
            Column(modifier = Modifier.padding(14.dp)) {
                if (message.isLoading) {
                    TypingIndicator(
                        color = accentColor,
                        dotSize = 10.dp,
                        modifier = Modifier.padding(8.dp)
                    )
                } else {
                    // Parse and render message content with basic markdown
                    FormattedMessageContent(
                        content = message.content,
                        isUser = isUser
                    )
                    
                    // Show beneficiary cards if any
                    if (message.beneficiaries.isNotEmpty()) {
                        Spacer(modifier = Modifier.height(12.dp))
                        
                        Text(
                            text = "Beneficiaries Added:",
                            style = MaterialTheme.typography.labelMedium,
                            color = accentColor,
                            fontWeight = FontWeight.SemiBold
                        )
                        
                        Spacer(modifier = Modifier.height(8.dp))
                        
                        message.beneficiaries.forEach { beneficiary ->
                            EnhancedBeneficiaryCard(
                                beneficiary = beneficiary,
                                accentColor = accentColor
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun FormattedMessageContent(
    content: String,
    isUser: Boolean
) {
    // Simple markdown-like formatting
    val lines = content.split("\n")
    
    Column {
        lines.forEachIndexed { index, line ->
            when {
                line.startsWith("**") && line.endsWith("**") -> {
                    // Bold text
                    Text(
                        text = line.removeSurrounding("**"),
                        style = MaterialTheme.typography.bodyLarge,
                        fontWeight = FontWeight.Bold,
                        color = HeirTextPrimary
                    )
                }
                line.startsWith("• ") || line.startsWith("- ") -> {
                    // List item
                    Row {
                        Text(
                            text = "•  ",
                            style = MaterialTheme.typography.bodyMedium,
                            color = HeirGold
                        )
                        Text(
                            text = line.removePrefix("• ").removePrefix("- "),
                            style = MaterialTheme.typography.bodyMedium,
                            color = HeirTextPrimary
                        )
                    }
                }
                line.isBlank() -> {
                    Spacer(modifier = Modifier.height(8.dp))
                }
                else -> {
                    Text(
                        text = line,
                        style = MaterialTheme.typography.bodyMedium,
                        color = HeirTextPrimary,
                        lineHeight = 22.sp
                    )
                }
            }
            
            if (index < lines.size - 1 && lines[index].isNotBlank() && lines[index + 1].isNotBlank()) {
                Spacer(modifier = Modifier.height(4.dp))
            }
        }
    }
}

@Composable
private fun EnhancedBeneficiaryCard(
    beneficiary: Beneficiary,
    accentColor: Color
) {
    GlassmorphismCard(
        cornerRadius = 12.dp,
        borderColor = accentColor.copy(alpha = 0.3f)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically
            ) {
                // Avatar
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .background(
                            color = accentColor.copy(alpha = 0.2f),
                            shape = CircleShape
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Default.Person,
                        contentDescription = null,
                        tint = accentColor,
                        modifier = Modifier.size(20.dp)
                    )
                }
                
                Spacer(modifier = Modifier.width(12.dp))
                
                Column {
                    Text(
                        text = beneficiary.name,
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = HeirTextPrimary
                    )
                    Text(
                        text = "${beneficiary.relationship} • ${beneficiary.type}",
                        style = MaterialTheme.typography.bodySmall,
                        color = HeirTextMuted
                    )
                }
            }
            
            beneficiary.percentage?.let { pct ->
                Surface(
                    color = HeirGold.copy(alpha = 0.2f),
                    shape = RoundedCornerShape(8.dp)
                ) {
                    Text(
                        text = "$pct%",
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = HeirGold
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun EnhancedInputArea(
    inputText: String,
    onInputChange: (String) -> Unit,
    onSend: () -> Unit,
    isLoading: Boolean,
    accentColor: Color,
    agentName: String,
    haptic: androidx.compose.ui.hapticfeedback.HapticFeedback
) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        color = HeirDarkSurface,
        tonalElevation = 8.dp
    ) {
        Column {
            // Top border
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(1.dp)
                    .background(HeirDarkBorder)
            )
            
            Row(
                modifier = Modifier
                    .padding(horizontal = 12.dp, vertical = 12.dp),
                verticalAlignment = Alignment.Bottom
            ) {
                // Voice input button (placeholder)
                IconButton(
                    onClick = {
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        // TODO: Implement voice input
                    },
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(
                        Icons.Default.Mic,
                        contentDescription = "Voice input",
                        tint = HeirTextMuted
                    )
                }
                
                // Text input
                OutlinedTextField(
                    value = inputText,
                    onValueChange = onInputChange,
                    placeholder = {
                        Text(
                            "Message $agentName...",
                            color = HeirTextMuted
                        )
                    },
                    modifier = Modifier.weight(1f),
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                    keyboardActions = KeyboardActions(onSend = { onSend() }),
                    maxLines = 4,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = accentColor,
                        unfocusedBorderColor = HeirDarkBorder,
                        cursorColor = accentColor,
                        focusedTextColor = HeirTextPrimary,
                        unfocusedTextColor = HeirTextPrimary
                    ),
                    shape = RoundedCornerShape(24.dp)
                )
                
                Spacer(modifier = Modifier.width(8.dp))
                
                // Send button
                val sendEnabled = inputText.isNotBlank() && !isLoading
                val buttonScale by animateFloatAsState(
                    targetValue = if (sendEnabled) 1f else 0.9f,
                    animationSpec = spring(dampingRatio = 0.6f),
                    label = "send_scale"
                )
                
                FilledIconButton(
                    onClick = {
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        onSend()
                    },
                    enabled = sendEnabled,
                    colors = IconButtonDefaults.filledIconButtonColors(
                        containerColor = accentColor,
                        contentColor = HeirBlack,
                        disabledContainerColor = HeirDarkBorder,
                        disabledContentColor = HeirTextMuted
                    ),
                    modifier = Modifier
                        .size(48.dp)
                        .scale(buttonScale)
                ) {
                    Icon(
                        Icons.AutoMirrored.Filled.Send,
                        contentDescription = "Send"
                    )
                }
            }
        }
    }
}

// Helper to extract beneficiaries from ACTION blocks in AI response
private fun extractBeneficiaries(content: String): List<Beneficiary> {
    val pattern = """\|\|ACTION:(\{[^}]+\})\|\|""".toRegex()
    val json = Json { ignoreUnknownKeys = true }
    
    return pattern.findAll(content).mapNotNull { match ->
        try {
            json.decodeFromString<Beneficiary>(match.groupValues[1])
        } catch (e: Exception) {
            null
        }
    }.toList()
}

// Helper to clean ACTION blocks from displayed text
private fun cleanActionBlocks(content: String): String {
    return content.replace("""\|\|ACTION:\{[^}]+\}\|\|""".toRegex(), "").trim()
}
