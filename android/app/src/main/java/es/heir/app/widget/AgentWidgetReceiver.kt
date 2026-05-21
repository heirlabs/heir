package es.heir.app.widget

import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver

/**
 * Broadcast receiver for the Heir Agent widget.
 * This is required by Android to receive widget update broadcasts.
 */
class AgentWidgetReceiver : GlanceAppWidgetReceiver() {
    
    override val glanceAppWidget: GlanceAppWidget = AgentWidget()
}

