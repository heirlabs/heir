import { GovAlert } from '../models/GovAlert.js';
import { DeployedContract } from '../models/DeployedContract.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('AlertDetection');

// Configurable thresholds (can be overridden via env vars)
const THRESHOLDS = {
  LARGE_TRANSFER_USD: parseFloat(process.env.ALERT_LARGE_TRANSFER_USD || '50000'),
  RAPID_TX_COUNT: parseInt(process.env.ALERT_RAPID_TX_COUNT || '3', 10),
  RAPID_TX_WINDOW_HOURS: parseInt(process.env.ALERT_RAPID_TX_WINDOW_HOURS || '24', 10),
  HIGH_FREQUENCY_COUNT: parseInt(process.env.ALERT_HIGH_FREQ_COUNT || '10', 10),
  HIGH_FREQUENCY_WINDOW_HOURS: parseInt(process.env.ALERT_HIGH_FREQ_WINDOW_HOURS || '1', 10),
  DORMANT_DAYS: parseInt(process.env.ALERT_DORMANT_DAYS || '180', 10),
};

// Simple price cache (in production, use a proper price oracle)
const priceCache = {
  ETH: 2000,  // Default fallback
  MATIC: 0.5,
  SOL: 100,
  lastUpdate: 0
};

/**
 * Get approximate USD value for a token amount
 */
function getUsdValue(amount, symbol = 'ETH') {
  const price = priceCache[symbol.toUpperCase()] || 1;
  return parseFloat(amount) * price;
}

/**
 * Determine severity based on amount and type
 */
function determineSeverity(type, metadata = {}) {
  const { amountUsd = 0, matchCount = 0 } = metadata;
  
  switch (type) {
    case 'watchlist_match':
      return 'critical';
    case 'large_transfer':
      if (amountUsd >= 500000) return 'critical';
      if (amountUsd >= 100000) return 'high';
      return 'medium';
    case 'rapid_distribution':
      if (matchCount >= 5) return 'high';
      return 'medium';
    case 'unusual_pattern':
    case 'beneficiary_change':
      return 'medium';
    case 'early_claim':
      return 'high';
    case 'high_frequency_activity':
      return 'medium';
    case 'dormant_activation':
      return 'medium';
    case 'cross_chain_movement':
      return 'low';
    case 'kyc_mismatch':
      return 'high';
    default:
      return 'low';
  }
}

/**
 * Check for large transfer alert
 */
export async function checkLargeTransfer(txData) {
  const { contractAddress, network, txHash, amount, symbol = 'ETH', from, to, blockNumber, timestamp } = txData;
  
  const amountUsd = getUsdValue(amount, symbol);
  
  if (amountUsd >= THRESHOLDS.LARGE_TRANSFER_USD) {
    const severity = determineSeverity('large_transfer', { amountUsd });
    
    await GovAlert.createAlert({
      type: 'large_transfer',
      severity,
      contractAddress,
      userAddress: from,
      network,
      title: `Large Transfer Detected: $${amountUsd.toLocaleString()}`,
      description: `A transfer of ${amount} ${symbol} (~$${amountUsd.toLocaleString()} USD) was detected on ${network}. From: ${from}, To: ${to}.`,
      triggerTxHash: txHash,
      triggerBlockNumber: blockNumber,
      triggerTimestamp: timestamp ? new Date(timestamp) : new Date(),
      metadata: {
        amount,
        symbol,
        amountUsd,
        from,
        to,
        threshold: THRESHOLDS.LARGE_TRANSFER_USD
      }
    });
    
    logger.info('Large transfer alert created', { contractAddress, amountUsd, txHash });
    return true;
  }
  
  return false;
}

/**
 * Check for rapid distribution (multiple distributions in short time)
 */
export async function checkRapidDistribution(contractAddress, network, recentTxs = []) {
  const windowMs = THRESHOLDS.RAPID_TX_WINDOW_HOURS * 60 * 60 * 1000;
  const cutoff = Date.now() - windowMs;
  
  // Filter to distribution-type transactions in the window
  const recentDistributions = recentTxs.filter(tx => {
    const txTime = tx.timestamp ? new Date(tx.timestamp).getTime() : 0;
    const isDistribution = ['distribution', 'claim', 'transfer'].includes(tx.eventType?.toLowerCase());
    return txTime >= cutoff && isDistribution;
  });
  
  if (recentDistributions.length >= THRESHOLDS.RAPID_TX_COUNT) {
    const severity = determineSeverity('rapid_distribution', { matchCount: recentDistributions.length });
    
    await GovAlert.createAlert({
      type: 'rapid_distribution',
      severity,
      contractAddress,
      network,
      title: `Rapid Distribution Activity: ${recentDistributions.length} transactions in ${THRESHOLDS.RAPID_TX_WINDOW_HOURS}h`,
      description: `${recentDistributions.length} distribution transactions detected within ${THRESHOLDS.RAPID_TX_WINDOW_HOURS} hours for contract ${contractAddress} on ${network}.`,
      metadata: {
        transactionCount: recentDistributions.length,
        windowHours: THRESHOLDS.RAPID_TX_WINDOW_HOURS,
        transactions: recentDistributions.slice(0, 10).map(tx => tx.txHash) // First 10 tx hashes
      }
    });
    
    logger.info('Rapid distribution alert created', { contractAddress, count: recentDistributions.length });
    return true;
  }
  
  return false;
}

/**
 * Check for beneficiary change alerts
 */
export async function checkBeneficiaryChange(contractAddress, network, changeData) {
  const { action, beneficiaryAddress, share, previousShare, changedBy } = changeData;
  
  // Alert on any beneficiary removal or significant share change
  const isRemoval = action === 'remove';
  const isSignificantChange = previousShare && Math.abs(share - previousShare) >= 10; // 10% or more change
  
  if (isRemoval || isSignificantChange) {
    const severity = isRemoval ? 'medium' : 'low';
    
    await GovAlert.createAlert({
      type: 'beneficiary_change',
      severity,
      contractAddress,
      userAddress: changedBy,
      network,
      title: isRemoval 
        ? `Beneficiary Removed from Trust`
        : `Significant Beneficiary Share Change`,
      description: isRemoval
        ? `Beneficiary ${beneficiaryAddress} was removed from trust ${contractAddress} on ${network}.`
        : `Beneficiary ${beneficiaryAddress}'s share changed from ${previousShare}% to ${share}% on trust ${contractAddress}.`,
      metadata: {
        action,
        beneficiaryAddress,
        share,
        previousShare,
        changedBy
      }
    });
    
    logger.info('Beneficiary change alert created', { contractAddress, action });
    return true;
  }
  
  return false;
}

/**
 * Check for high frequency activity
 */
export async function checkHighFrequencyActivity(contractAddress, network, txCount, windowHours = 1) {
  if (txCount >= THRESHOLDS.HIGH_FREQUENCY_COUNT) {
    await GovAlert.createAlert({
      type: 'high_frequency_activity',
      severity: 'medium',
      contractAddress,
      network,
      title: `High Frequency Activity: ${txCount} transactions in ${windowHours}h`,
      description: `Unusually high transaction count (${txCount}) detected for contract ${contractAddress} on ${network} within ${windowHours} hour(s).`,
      metadata: {
        transactionCount: txCount,
        windowHours,
        threshold: THRESHOLDS.HIGH_FREQUENCY_COUNT
      }
    });
    
    logger.info('High frequency alert created', { contractAddress, txCount });
    return true;
  }
  
  return false;
}

/**
 * Check for dormant account activation
 */
export async function checkDormantActivation(contractAddress, network, lastActivityDate) {
  const daysSinceActivity = Math.floor((Date.now() - new Date(lastActivityDate).getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysSinceActivity >= THRESHOLDS.DORMANT_DAYS) {
    await GovAlert.createAlert({
      type: 'dormant_activation',
      severity: 'medium',
      contractAddress,
      network,
      title: `Dormant Account Activated After ${daysSinceActivity} Days`,
      description: `Trust contract ${contractAddress} on ${network} became active after ${daysSinceActivity} days of inactivity.`,
      metadata: {
        daysSinceActivity,
        lastActivityDate,
        threshold: THRESHOLDS.DORMANT_DAYS
      }
    });
    
    logger.info('Dormant activation alert created', { contractAddress, daysSinceActivity });
    return true;
  }
  
  return false;
}

/**
 * Check against a watchlist (addresses to monitor)
 */
export async function checkWatchlist(address, context = {}) {
  // Watchlist loaded from env or database
  const watchlistRaw = process.env.ALERT_WATCHLIST || '';
  const watchlist = watchlistRaw.split(',').map(a => a.trim().toLowerCase()).filter(Boolean);
  
  if (watchlist.length === 0) return false;
  
  const normalizedAddress = address?.toLowerCase();
  
  if (watchlist.includes(normalizedAddress)) {
    await GovAlert.createAlert({
      type: 'watchlist_match',
      severity: 'critical',
      contractAddress: context.contractAddress,
      userAddress: address,
      network: context.network,
      title: `Watchlist Address Match`,
      description: `Address ${address} matches a monitored watchlist entry. Context: ${context.action || 'unknown'} on ${context.contractAddress || 'unknown contract'}.`,
      triggerTxHash: context.txHash,
      metadata: {
        matchedAddress: address,
        context
      }
    });
    
    logger.warn('Watchlist match alert created', { address });
    return true;
  }
  
  return false;
}

/**
 * Process a transaction event and run all applicable checks
 */
export async function processTransactionEvent(txData) {
  const results = {
    alertsCreated: 0,
    checks: []
  };
  
  try {
    // Check for large transfers
    if (txData.amount) {
      const largeTransfer = await checkLargeTransfer(txData);
      results.checks.push({ check: 'large_transfer', triggered: largeTransfer });
      if (largeTransfer) results.alertsCreated++;
    }
    
    // Check watchlist for all addresses involved
    const addressesToCheck = [txData.from, txData.to, txData.userAddress].filter(Boolean);
    for (const addr of addressesToCheck) {
      const watchlistMatch = await checkWatchlist(addr, {
        contractAddress: txData.contractAddress,
        network: txData.network,
        txHash: txData.txHash,
        action: txData.eventType
      });
      if (watchlistMatch) {
        results.checks.push({ check: 'watchlist', address: addr, triggered: true });
        results.alertsCreated++;
      }
    }
    
  } catch (err) {
    logger.error('Error processing transaction event', { error: err.message, txData });
  }
  
  return results;
}

/**
 * Run periodic analysis on all active contracts
 * Should be called by a cron job or scheduler
 */
export async function runPeriodicAnalysis() {
  logger.info('Starting periodic alert analysis');
  
  try {
    // Get all active contracts
    const activeContracts = await DeployedContract.find({ status: 'active' })
      .select('contractAddress network lastActivity createdAt')
      .lean();
    
    let alertCount = 0;
    
    for (const contract of activeContracts) {
      // Check for dormant activation if there's recent activity but was dormant
      if (contract.lastActivity) {
        const dormant = await checkDormantActivation(
          contract.contractAddress,
          contract.network,
          contract.lastActivity
        );
        if (dormant) alertCount++;
      }
    }
    
    logger.info('Periodic analysis complete', { contractsAnalyzed: activeContracts.length, alertsCreated: alertCount });
    
    return { contractsAnalyzed: activeContracts.length, alertsCreated: alertCount };
  } catch (err) {
    logger.error('Periodic analysis failed', { error: err.message });
    throw err;
  }
}

export default {
  checkLargeTransfer,
  checkRapidDistribution,
  checkBeneficiaryChange,
  checkHighFrequencyActivity,
  checkDormantActivation,
  checkWatchlist,
  processTransactionEvent,
  runPeriodicAnalysis,
  THRESHOLDS
};

