#!/bin/bash

# HEIR.ES OpenClaw Integration Startup Script
# This script starts the OpenClaw gateway with estate planning configuration

echo "🦞 Starting OpenClaw Estate Planning Assistant..."
echo "================================================"

# Use Node 22
export PATH="/opt/homebrew/opt/node@22/bin:$PATH"

# Check if OpenClaw is installed
if ! command -v openclaw &> /dev/null; then
    echo "❌ OpenClaw is not installed. Installing..."
    curl -fsSL https://openclaw.ai/install.sh | bash
fi

# Set up environment variables
export OPENCLAW_AGENT_CONFIG="$PWD/openclaw/heir-agent.json"
export OPENCLAW_HOOKS_PATH="$PWD/openclaw/hooks"
export OPENCLAW_PORT=19001
export OPENCLAW_ENV="production"

# Create necessary directories
mkdir -p openclaw/sessions
mkdir -p openclaw/logs
mkdir -p openclaw/data

# Display configuration
echo ""
echo "📋 Configuration:"
echo "  - Agent: HEIR Estate Planning Assistant"
echo "  - Port: $OPENCLAW_PORT"
echo "  - Config: $OPENCLAW_AGENT_CONFIG"
echo "  - Hooks: $OPENCLAW_HOOKS_PATH"
echo ""

# Start OpenClaw gateway
echo "🚀 Starting OpenClaw Gateway..."
export PATH="/opt/homebrew/opt/node@22/bin:$PATH"
openclaw gateway --port $OPENCLAW_PORT &

# Store the process ID
OPENCLAW_PID=$!
echo $OPENCLAW_PID > openclaw/.pid

echo "✅ OpenClaw started with PID: $OPENCLAW_PID"
echo ""

# Wait for gateway to be ready
echo "⏳ Waiting for gateway to be ready..."
sleep 3

# Check gateway health
echo "🏥 Checking gateway health..."
openclaw health

echo ""
echo "================================================"
echo "✨ OpenClaw Estate Planning Assistant is ready!"
echo ""
echo "Integration Features:"
echo "  • AI-powered estate planning guidance"
echo "  • Smart contract validation and optimization"
echo "  • Legal compliance checking"
echo "  • Risk assessment and mitigation"
echo "  • Beneficiary management assistance"
echo "  • Multi-jurisdiction inheritance templates"
echo "  • Tax optimization recommendations"
echo ""
echo "WebSocket Gateway: ws://127.0.0.1:$OPENCLAW_PORT"
echo ""
echo "To stop: ./scripts/stop-openclaw.sh"
echo "To view logs: openclaw logs"
echo "================================================"