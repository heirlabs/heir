#!/usr/bin/env node

/**
 * Relayer Monitoring Script
 * Run this script to monitor the relayer service status and transactions
 * Usage: node scripts/monitor-relayer.js
 */

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { ethers } from 'ethers';
import RelayerTransaction from '../models/RelayerTransaction.js';
import { connectDB } from '../db/mongo.js';

dotenv.config();

const COLORS = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

class RelayerMonitor {
  constructor() {
    this.provider = null;
    this.wallet = null;
  }

  async initialize() {
    // Connect to database
    await connectDB();
    
    // Initialize provider if configured
    if (process.env.RELAYER_PRIVATE_KEY && process.env.RPC_URL) {
      this.provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
      this.wallet = new ethers.Wallet(process.env.RELAYER_PRIVATE_KEY, this.provider);
      return true;
    }
    return false;
  }

  async getRelayerStatus() {
    if (!this.wallet) {
      return { status: 'Not configured' };
    }

    try {
      const balance = await this.wallet.provider.getBalance(this.wallet.address);
      const network = await this.provider.getNetwork();
      const blockNumber = await this.provider.getBlockNumber();
      const gasPrice = await this.provider.getFeeData();

      return {
        status: 'Active',
        address: this.wallet.address,
        network: network.name || `Chain ${network.chainId}`,
        chainId: network.chainId.toString(),
        balance: ethers.formatEther(balance),
        blockNumber,
        gasPrice: {
          standard: gasPrice.gasPrice ? ethers.formatUnits(gasPrice.gasPrice, 'gwei') : 'N/A',
          maxFee: gasPrice.maxFeePerGas ? ethers.formatUnits(gasPrice.maxFeePerGas, 'gwei') : 'N/A',
          priority: gasPrice.maxPriorityFeePerGas ? ethers.formatUnits(gasPrice.maxPriorityFeePerGas, 'gwei') : 'N/A'
        }
      };
    } catch (error) {
      return {
        status: 'Error',
        error: error.message
      };
    }
  }

  async getTransactionStats() {
    const now = new Date();
    const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const [total, pending, confirmed, failed, daily, weekly] = await Promise.all([
      RelayerTransaction.countDocuments(),
      RelayerTransaction.countDocuments({ status: 'pending' }),
      RelayerTransaction.countDocuments({ status: 'confirmed' }),
      RelayerTransaction.countDocuments({ status: 'failed' }),
      RelayerTransaction.countDocuments({ createdAt: { $gte: oneDayAgo } }),
      RelayerTransaction.countDocuments({ createdAt: { $gte: oneWeekAgo } })
    ]);

    return {
      total,
      pending,
      confirmed,
      failed,
      daily,
      weekly
    };
  }

  async getRecentTransactions(limit = 10) {
    return RelayerTransaction
      .find()
      .sort({ createdAt: -1 })
      .limit(limit);
  }

  async calculateCosts() {
    const confirmed = await RelayerTransaction.find({
      status: 'confirmed',
      totalCost: { $exists: true }
    });

    let totalWei = 0n;
    confirmed.forEach(tx => {
      if (tx.totalCost) {
        totalWei += BigInt(tx.totalCost);
      }
    });

    return {
      totalEth: ethers.formatEther(totalWei),
      transactionCount: confirmed.length,
      averagePerTx: confirmed.length > 0 ? 
        ethers.formatEther(totalWei / BigInt(confirmed.length)) : '0'
    };
  }

  formatStatus(status) {
    switch(status) {
      case 'pending': return `${COLORS.yellow}⏳ Pending${COLORS.reset}`;
      case 'submitted': return `${COLORS.blue}📤 Submitted${COLORS.reset}`;
      case 'confirmed': return `${COLORS.green}✅ Confirmed${COLORS.reset}`;
      case 'failed': return `${COLORS.red}❌ Failed${COLORS.reset}`;
      default: return status;
    }
  }

  async displayDashboard() {
    console.clear();
    console.log(`${COLORS.cyan}╔════════════════════════════════════════════════════════════╗${COLORS.reset}`);
    console.log(`${COLORS.cyan}║            HEIR PROTOCOL - RELAYER MONITOR                 ║${COLORS.reset}`);
    console.log(`${COLORS.cyan}╚════════════════════════════════════════════════════════════╝${COLORS.reset}\n`);

    // Relayer Status
    const status = await this.getRelayerStatus();
    console.log(`${COLORS.magenta}📡 Relayer Status${COLORS.reset}`);
    console.log('─'.repeat(60));
    
    if (status.status === 'Active') {
      console.log(`Status: ${COLORS.green}● Active${COLORS.reset}`);
      console.log(`Address: ${status.address}`);
      console.log(`Network: ${status.network} (Chain ID: ${status.chainId})`);
      console.log(`Balance: ${parseFloat(status.balance) < 0.01 ? COLORS.red : COLORS.green}${status.balance} ETH${COLORS.reset}`);
      console.log(`Block: ${status.blockNumber}`);
      console.log(`Gas Price: ${status.gasPrice.standard} gwei`);
      
      if (parseFloat(status.balance) < 0.01) {
        console.log(`\n${COLORS.red}⚠️  WARNING: Relayer balance is low!${COLORS.reset}`);
      }
    } else {
      console.log(`Status: ${COLORS.red}● ${status.status}${COLORS.reset}`);
      if (status.error) {
        console.log(`Error: ${status.error}`);
      }
    }

    // Transaction Statistics
    console.log(`\n${COLORS.magenta}📊 Transaction Statistics${COLORS.reset}`);
    console.log('─'.repeat(60));
    
    const stats = await this.getTransactionStats();
    console.log(`Total Transactions: ${stats.total}`);
    console.log(`Status Breakdown:`);
    console.log(`  • Pending: ${COLORS.yellow}${stats.pending}${COLORS.reset}`);
    console.log(`  • Confirmed: ${COLORS.green}${stats.confirmed}${COLORS.reset}`);
    console.log(`  • Failed: ${COLORS.red}${stats.failed}${COLORS.reset}`);
    console.log(`Activity:`);
    console.log(`  • Last 24 hours: ${stats.daily}`);
    console.log(`  • Last 7 days: ${stats.weekly}`);

    // Cost Analysis
    console.log(`\n${COLORS.magenta}💰 Cost Analysis${COLORS.reset}`);
    console.log('─'.repeat(60));
    
    const costs = await this.calculateCosts();
    console.log(`Total Gas Spent: ${costs.totalEth} ETH`);
    console.log(`Average per Transaction: ${costs.averagePerTx} ETH`);
    console.log(`Sponsored Transactions: ${costs.transactionCount}`);

    // Recent Transactions
    console.log(`\n${COLORS.magenta}🔄 Recent Transactions${COLORS.reset}`);
    console.log('─'.repeat(60));
    
    const recent = await this.getRecentTransactions(5);
    if (recent.length === 0) {
      console.log('No transactions yet');
    } else {
      recent.forEach(tx => {
        const time = new Date(tx.createdAt).toLocaleString();
        console.log(`\n${time}`);
        console.log(`  ID: ${tx.transactionId}`);
        console.log(`  Type: ${tx.type}`);
        console.log(`  Status: ${this.formatStatus(tx.status)}`);
        console.log(`  Contract: ${tx.contractAddress.slice(0, 10)}...`);
        if (tx.txHash) {
          console.log(`  Tx Hash: ${tx.txHash.slice(0, 10)}...`);
        }
        if (tx.error) {
          console.log(`  Error: ${COLORS.red}${tx.error}${COLORS.reset}`);
        }
      });
    }

    console.log(`\n${COLORS.cyan}${'─'.repeat(60)}${COLORS.reset}`);
    console.log(`Last updated: ${new Date().toLocaleTimeString()}`);
    console.log(`Press Ctrl+C to exit\n`);
  }

  async startMonitoring(interval = 10000) {
    await this.displayDashboard();
    
    setInterval(async () => {
      await this.displayDashboard();
    }, interval);
  }
}

// Main execution
async function main() {
  const monitor = new RelayerMonitor();
  
  console.log(`${COLORS.cyan}Initializing Relayer Monitor...${COLORS.reset}`);
  
  const initialized = await monitor.initialize();
  
  if (!initialized) {
    console.log(`${COLORS.yellow}⚠️  Relayer not configured. Showing transaction data only.${COLORS.reset}`);
    console.log(`To enable full monitoring, set RELAYER_PRIVATE_KEY and RPC_URL in .env\n`);
  }

  // Start monitoring (updates every 10 seconds)
  await monitor.startMonitoring(10000);
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log(`\n${COLORS.cyan}Shutting down monitor...${COLORS.reset}`);
  process.exit(0);
});

// Run the monitor
main().catch(error => {
  console.error(`${COLORS.red}Error:${COLORS.reset}`, error);
  process.exit(1);
});