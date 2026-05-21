#!/bin/bash
# Setup DeFAI Platform Submodule
# Run this script to add the DeFAI platform as a git submodule

set -e

echo "🚀 Setting up DeFAI Platform submodule..."

# Check if submodule already exists
if [ -d "defai-platform" ]; then
    echo "⚠️  defai-platform directory already exists"
    echo "   To update: cd defai-platform && git pull origin main"
    exit 0
fi

# Add submodule with shallow clone for faster setup
echo "📦 Adding DeFAI platform submodule (shallow clone)..."
git submodule add --depth 1 https://github.com/heirlabs/platform.git defai-platform

# Initialize and update
git submodule update --init --recursive --depth 1

echo "✅ DeFAI Platform submodule added successfully!"
echo ""
echo "Key directories:"
echo "  - defai-platform/programs/        # Solana smart contracts (reference for porting)"
echo "  - defai-platform/frontend/        # DeFAI UI components"
echo "  - defai-platform/backend/         # DeFAI API services"
echo ""
echo "Next steps:"
echo "  1. Review programs/defai_staking/src/lib.rs for Solidity porting"
echo "  2. Review programs/defai_estate/src/lib.rs for estate NFT logic"
echo "  3. Run: cd contracts/base && npm install (to set up Hardhat)"
