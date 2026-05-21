#!/bin/bash

# Stop OpenClaw Gateway

echo "🛑 Stopping OpenClaw Estate Planning Assistant..."

if [ -f openclaw/.pid ]; then
    PID=$(cat openclaw/.pid)
    if ps -p $PID > /dev/null; then
        kill $PID
        echo "✅ OpenClaw stopped (PID: $PID)"
        rm openclaw/.pid
    else
        echo "⚠️  OpenClaw process not found (PID: $PID)"
        rm openclaw/.pid
    fi
else
    echo "❌ No PID file found. Trying to find OpenClaw process..."
    pkill -f "openclaw gateway"
    echo "✅ Attempted to stop any running OpenClaw processes"
fi

echo "👋 OpenClaw Estate Planning Assistant stopped"