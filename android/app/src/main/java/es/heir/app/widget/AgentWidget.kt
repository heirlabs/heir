package es.heir.app.widget

import android.content.Context
import android.content.Intent
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.glance.*
import androidx.glance.action.ActionParameters
import androidx.glance.action.actionParametersOf
import androidx.glance.action.clickable
import androidx.glance.appwidget.*
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.cornerRadius
import androidx.glance.layout.*
import androidx.glance.state.GlanceStateDefinition
import androidx.glance.state.PreferencesGlanceStateDefinition
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import es.heir.app.MainActivity
import java.text.SimpleDateFormat
import java.util.*

/**
 * Enhanced Heir Agent Home Screen Widget
 * 
 * Features:
 * - Status indicators (online/last check-in)
 * - Quick stats preview
 * - Voice activation button
 * - Dynamic theming
 * - Multiple size layouts
 */
class AgentWidget : GlanceAppWidget() {
    
    override val stateDefinition: GlanceStateDefinition<*> = PreferencesGlanceStateDefinition
    
    override val sizeMode = SizeMode.Responsive(
        setOf(
            DpSize(180.dp, 60.dp),   // 2x1 compact
            DpSize(250.dp, 60.dp),   // 4x1 standard
            DpSize(250.dp, 120.dp),  // 4x2 expanded
            DpSize(320.dp, 180.dp),  // 4x3 large
        )
    )
    
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            AgentWidgetContent()
        }
    }
    
    @Composable
    private fun AgentWidgetContent() {
        val size = LocalSize.current
        val isCompact = size.height < 80.dp
        val isExpanded = size.height >= 100.dp
        val isLarge = size.height >= 160.dp
        
        Box(
            modifier = GlanceModifier
                .fillMaxSize()
                .background(WidgetColors.surface)
                .cornerRadius(20.dp)
        ) {
            // Subtle gradient overlay
            Box(
                modifier = GlanceModifier
                    .fillMaxSize()
                    .background(WidgetColors.gradientOverlay)
            ) {}
            
            when {
                isLarge -> LargeWidgetLayout()
                isExpanded -> ExpandedWidgetLayout()
                else -> CompactWidgetLayout()
            }
        }
    }
    
    @Composable
    private fun CompactWidgetLayout() {
        Row(
            modifier = GlanceModifier
                .fillMaxSize()
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Logo
            Box(
                modifier = GlanceModifier
                    .size(40.dp)
                    .background(WidgetColors.gold)
                    .cornerRadius(10.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "H",
                    style = TextStyle(
                        color = ColorProvider(WidgetColors.black),
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Bold
                    )
                )
            }
            
            Spacer(modifier = GlanceModifier.width(12.dp))
            
            Column(modifier = GlanceModifier.defaultWeight()) {
                Row(
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "HEIR",
                        style = TextStyle(
                            color = ColorProvider(WidgetColors.gold),
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                    Spacer(modifier = GlanceModifier.width(6.dp))
                    // Online indicator
                    Box(
                        modifier = GlanceModifier
                            .size(6.dp)
                            .background(WidgetColors.success)
                            .cornerRadius(3.dp)
                    ) {}
                }
                Text(
                    text = "Tap to ask agent",
                    style = TextStyle(
                        color = ColorProvider(WidgetColors.textMuted),
                        fontSize = 11.sp
                    )
                )
            }
            
            // Quick chat button
            Box(
                modifier = GlanceModifier
                    .size(44.dp)
                    .background(WidgetColors.eliza)
                    .cornerRadius(22.dp)
                    .clickable(actionRunCallback<OpenAgentAction>(
                        parameters = actionParametersOf(AgentTypeKey to "eliza")
                    )),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "💬",
                    style = TextStyle(fontSize = 20.sp)
                )
            }
        }
    }
    
    @Composable
    private fun ExpandedWidgetLayout() {
        Column(
            modifier = GlanceModifier
                .fillMaxSize()
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Header with status
            Row(
                modifier = GlanceModifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = GlanceModifier
                        .size(36.dp)
                        .background(WidgetColors.gold)
                        .cornerRadius(10.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "H",
                        style = TextStyle(
                            color = ColorProvider(WidgetColors.black),
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                }
                
                Spacer(modifier = GlanceModifier.width(10.dp))
                
                Column(modifier = GlanceModifier.defaultWeight()) {
                    Text(
                        text = "HEIR Agents",
                        style = TextStyle(
                            color = ColorProvider(WidgetColors.gold),
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            modifier = GlanceModifier
                                .size(5.dp)
                                .background(WidgetColors.success)
                                .cornerRadius(3.dp)
                        ) {}
                        Spacer(modifier = GlanceModifier.width(4.dp))
                        Text(
                            text = "Online",
                            style = TextStyle(
                                color = ColorProvider(WidgetColors.success),
                                fontSize = 10.sp
                            )
                        )
                    }
                }
                
                // Voice button
                Box(
                    modifier = GlanceModifier
                        .size(36.dp)
                        .background(WidgetColors.goldDim)
                        .cornerRadius(18.dp)
                        .clickable(actionRunCallback<VoiceInputAction>()),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "🎤",
                        style = TextStyle(fontSize = 16.sp)
                    )
                }
            }
            
            Spacer(modifier = GlanceModifier.height(12.dp))
            
            // Agent buttons
            Row(
                modifier = GlanceModifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                AgentButton(
                    name = "Eliza",
                    subtitle = "Estate",
                    emoji = "👨‍👩‍👧",
                    color = WidgetColors.eliza,
                    agentType = "eliza",
                    modifier = GlanceModifier.defaultWeight()
                )
                
                Spacer(modifier = GlanceModifier.width(8.dp))
                
                AgentButton(
                    name = "Elysium",
                    subtitle = "Ceremony",
                    emoji = "✨",
                    color = WidgetColors.elysium,
                    agentType = "elysium",
                    modifier = GlanceModifier.defaultWeight()
                )
            }
        }
    }
    
    @Composable
    private fun LargeWidgetLayout() {
        Column(
            modifier = GlanceModifier
                .fillMaxSize()
                .padding(16.dp)
        ) {
            // Header
            Row(
                modifier = GlanceModifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = GlanceModifier
                        .size(40.dp)
                        .background(WidgetColors.gold)
                        .cornerRadius(12.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "H",
                        style = TextStyle(
                            color = ColorProvider(WidgetColors.black),
                            fontSize = 20.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                }
                
                Spacer(modifier = GlanceModifier.width(12.dp))
                
                Column(modifier = GlanceModifier.defaultWeight()) {
                    Text(
                        text = "HEIR",
                        style = TextStyle(
                            color = ColorProvider(WidgetColors.gold),
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                    Text(
                        text = "Secure. Immutable. Eternal.",
                        style = TextStyle(
                            color = ColorProvider(WidgetColors.textMuted),
                            fontSize = 10.sp
                        )
                    )
                }
                
                // Voice activation
                Box(
                    modifier = GlanceModifier
                        .size(40.dp)
                        .background(WidgetColors.goldDim)
                        .cornerRadius(20.dp)
                        .clickable(actionRunCallback<VoiceInputAction>()),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "🎤",
                        style = TextStyle(fontSize = 18.sp)
                    )
                }
            }
            
            Spacer(modifier = GlanceModifier.height(12.dp))
            
            // Stats row
            Row(
                modifier = GlanceModifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                StatItem(
                    value = "0",
                    label = "Contracts",
                    modifier = GlanceModifier.defaultWeight()
                )
                StatItem(
                    value = "0",
                    label = "Beneficiaries",
                    modifier = GlanceModifier.defaultWeight()
                )
                StatItem(
                    value = "Now",
                    label = "Last Check-in",
                    modifier = GlanceModifier.defaultWeight()
                )
            }
            
            Spacer(modifier = GlanceModifier.height(12.dp))
            
            // Agent cards
            Row(
                modifier = GlanceModifier.fillMaxWidth()
            ) {
                LargeAgentCard(
                    name = "Eliza",
                    description = "Estate Planning",
                    emoji = "👨‍👩‍👧",
                    color = WidgetColors.eliza,
                    agentType = "eliza",
                    modifier = GlanceModifier.defaultWeight()
                )
                
                Spacer(modifier = GlanceModifier.width(8.dp))
                
                LargeAgentCard(
                    name = "Elysium",
                    description = "Ceremony Design",
                    emoji = "✨",
                    color = WidgetColors.elysium,
                    agentType = "elysium",
                    modifier = GlanceModifier.defaultWeight()
                )
            }
        }
    }
    
    @Composable
    private fun StatItem(
        value: String,
        label: String,
        modifier: GlanceModifier = GlanceModifier
    ) {
        Column(
            modifier = modifier,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = value,
                style = TextStyle(
                    color = ColorProvider(WidgetColors.textPrimary),
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold
                )
            )
            Text(
                text = label,
                style = TextStyle(
                    color = ColorProvider(WidgetColors.textMuted),
                    fontSize = 9.sp
                )
            )
        }
    }
    
    @Composable
    private fun AgentButton(
        name: String,
        subtitle: String,
        emoji: String,
        color: Color,
        agentType: String,
        modifier: GlanceModifier = GlanceModifier
    ) {
        Box(
            modifier = modifier
                .fillMaxWidth()
                .height(48.dp)
                .background(color.copy(alpha = 0.15f))
                .cornerRadius(14.dp)
                .clickable(actionRunCallback<OpenAgentAction>(
                    parameters = actionParametersOf(AgentTypeKey to agentType)
                ))
                .padding(horizontal = 10.dp),
            contentAlignment = Alignment.Center
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    text = emoji,
                    style = TextStyle(fontSize = 16.sp)
                )
                
                Spacer(modifier = GlanceModifier.width(8.dp))
                
                Column {
                    Text(
                        text = name,
                        style = TextStyle(
                            color = ColorProvider(WidgetColors.textPrimary),
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                    Text(
                        text = subtitle,
                        style = TextStyle(
                            color = ColorProvider(color),
                            fontSize = 9.sp
                        )
                    )
                }
            }
        }
    }
    
    @Composable
    private fun LargeAgentCard(
        name: String,
        description: String,
        emoji: String,
        color: Color,
        agentType: String,
        modifier: GlanceModifier = GlanceModifier
    ) {
        Box(
            modifier = modifier
                .fillMaxWidth()
                .background(color.copy(alpha = 0.1f))
                .cornerRadius(16.dp)
                .clickable(actionRunCallback<OpenAgentAction>(
                    parameters = actionParametersOf(AgentTypeKey to agentType)
                ))
                .padding(12.dp)
        ) {
            Column {
                Row(
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = emoji,
                        style = TextStyle(fontSize = 20.sp)
                    )
                    Spacer(modifier = GlanceModifier.width(8.dp))
                    Text(
                        text = name,
                        style = TextStyle(
                            color = ColorProvider(WidgetColors.textPrimary),
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                }
                Spacer(modifier = GlanceModifier.height(4.dp))
                Text(
                    text = description,
                    style = TextStyle(
                        color = ColorProvider(color),
                        fontSize = 10.sp
                    )
                )
                Spacer(modifier = GlanceModifier.height(6.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = GlanceModifier
                            .size(5.dp)
                            .background(WidgetColors.success)
                            .cornerRadius(3.dp)
                    ) {}
                    Spacer(modifier = GlanceModifier.width(4.dp))
                    Text(
                        text = "Online",
                        style = TextStyle(
                            color = ColorProvider(WidgetColors.success),
                            fontSize = 9.sp
                        )
                    )
                }
            }
        }
    }
}

// Action parameters
val AgentTypeKey = ActionParameters.Key<String>("agent_type")

/**
 * Action callback to open the agent chat screen
 */
class OpenAgentAction : ActionCallback {
    override suspend fun onAction(
        context: Context,
        glanceId: GlanceId,
        parameters: ActionParameters
    ) {
        val agentType = parameters[AgentTypeKey] ?: "eliza"
        
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("action", "open_agent")
            putExtra("agent_type", agentType)
        }
        
        context.startActivity(intent)
    }
}

/**
 * Action callback for voice input
 */
class VoiceInputAction : ActionCallback {
    override suspend fun onAction(
        context: Context,
        glanceId: GlanceId,
        parameters: ActionParameters
    ) {
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("action", "voice_input")
        }
        
        context.startActivity(intent)
    }
}

/**
 * Widget color constants with enhanced palette
 */
object WidgetColors {
    // Brand colors
    val gold = Color(0xFFCFB53B)
    val goldLight = Color(0xFFE8D171)
    val goldDim = Color(0xFF3D3623)
    val goldGlow = Color(0xFF2A2518)
    
    // Background
    val black = Color(0xFF0A0A0A)
    val surface = Color(0xFF111111)
    val surfaceElevated = Color(0xFF1A1A1A)
    val gradientOverlay = Color(0x08FFFFFF)
    
    // Text
    val textPrimary = Color(0xFFFFFFFF)
    val textSecondary = Color(0xFFB3B3B3)
    val textMuted = Color(0xFF666666)
    
    // Agent colors
    val eliza = Color(0xFF4ECDC4)
    val elysium = Color(0xFF9B59B6)
    
    // Status
    val success = Color(0xFF4CAF50)
    val warning = Color(0xFFFFC107)
}
