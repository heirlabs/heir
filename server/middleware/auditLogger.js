import AuditLog from '../models/AuditLog.js';

/**
 * Extract actor info from request
 */
function getActorFromRequest(req) {
  const actor = {
    ip: req.ip || req.headers['x-forwarded-for'] || req.connection?.remoteAddress,
    userAgent: req.headers['user-agent']
  };
  
  if (req.user) {
    actor.userId = req.user._id;
    actor.email = req.user.email;
  }
  
  if (req.userAddress) {
    actor.walletAddress = req.userAddress;
  }
  
  return actor;
}

/**
 * Log an audit event
 * @param {Object} options
 * @param {string} options.entityType - Type of entity (trust, user, beneficiary, etc.)
 * @param {string} options.entityId - ID of the entity
 * @param {string} options.action - Action performed
 * @param {Object} [options.actor] - Actor info (auto-extracted from req if provided)
 * @param {Object} [options.changes] - Before/after state
 * @param {Object} [options.metadata] - Additional context
 * @param {string} [options.contractAddress] - Related contract address
 * @param {string} [options.network] - Blockchain network
 * @param {string} [options.txHash] - Transaction hash
 * @param {string} [options.severity] - Severity level
 * @param {Object} [req] - Express request object for auto-extracting actor
 */
export async function logAudit(options, req = null) {
  try {
    const data = { ...options };
    
    // Extract actor from request if not provided
    if (!data.actor && req) {
      data.actor = getActorFromRequest(req);
    }
    
    await AuditLog.log(data);
  } catch (err) {
    console.error('logAudit failed:', err.message);
    // Never throw - audit logging should be silent
  }
}

/**
 * Middleware factory to auto-log specific actions
 * @param {Object} config
 * @param {string} config.entityType - Type of entity
 * @param {string} config.action - Action being performed
 * @param {Function} [config.getEntityId] - Function to extract entity ID from req
 * @param {Function} [config.getContractAddress] - Function to extract contract address
 * @param {Function} [config.getMetadata] - Function to extract additional metadata
 */
export function auditMiddleware(config) {
  return async (req, res, next) => {
    // Store original json method
    const originalJson = res.json.bind(res);
    
    // Capture response
    res.json = function(data) {
      // Only log on successful responses
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const logData = {
          entityType: config.entityType,
          entityId: typeof config.getEntityId === 'function' 
            ? config.getEntityId(req, data) 
            : req.params.id,
          action: config.action,
          actor: getActorFromRequest(req),
          metadata: typeof config.getMetadata === 'function'
            ? config.getMetadata(req, data)
            : undefined
        };
        
        if (typeof config.getContractAddress === 'function') {
          logData.contractAddress = config.getContractAddress(req, data);
        }
        
        // Log asynchronously, don't wait
        AuditLog.log(logData).catch(err => {
          console.error('Audit middleware logging failed:', err.message);
        });
      }
      
      return originalJson(data);
    };
    
    next();
  };
}

/**
 * Log contract deployment
 */
export async function logContractDeployment(req, contractData) {
  await logAudit({
    entityType: 'contract',
    entityId: contractData.contractAddress,
    contractAddress: contractData.contractAddress,
    action: 'deploy',
    network: contractData.network,
    txHash: contractData.deploymentTxHash,
    severity: 'medium',
    metadata: {
      contractName: contractData.contractName,
      templateType: contractData.templateType,
      beneficiaryCount: contractData.contractInfo?.distribution?.length || 0
    }
  }, req);
}

/**
 * Log vault/draft update
 */
export async function logVaultUpdate(req, vaultId, before, after) {
  const changedFields = [];
  
  // Detect changed fields
  if (before && after) {
    const allKeys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})]);
    for (const key of allKeys) {
      if (JSON.stringify(before?.[key]) !== JSON.stringify(after?.[key])) {
        changedFields.push(key);
      }
    }
  }
  
  await logAudit({
    entityType: 'vault',
    entityId: vaultId,
    action: before ? 'update' : 'create',
    changes: {
      before: before || null,
      after: after,
      fields: changedFields
    },
    severity: 'info'
  }, req);
}

/**
 * Log beneficiary change
 */
export async function logBeneficiaryChange(req, contractAddress, action, beneficiaryData) {
  await logAudit({
    entityType: 'beneficiary',
    entityId: beneficiaryData.address || beneficiaryData.id,
    contractAddress,
    action: action, // beneficiary_add, beneficiary_remove, beneficiary_update
    metadata: {
      share: beneficiaryData.share,
      name: beneficiaryData.name
    },
    severity: 'medium'
  }, req);
}

/**
 * Log document event
 */
export async function logDocumentEvent(req, documentId, action, metadata = {}) {
  await logAudit({
    entityType: 'document',
    entityId: documentId,
    action,
    metadata,
    severity: action === 'document_request' ? 'low' : 'info'
  }, req);
}

/**
 * Log KYC event
 */
export async function logKycEvent(req, userId, action, metadata = {}) {
  await logAudit({
    entityType: 'user',
    entityId: userId,
    action,
    metadata,
    severity: action === 'kyc_reject' ? 'medium' : 'info'
  }, req);
}

/**
 * Log on-chain transaction event
 */
export async function logOnChainEvent(contractAddress, network, txData) {
  await logAudit({
    entityType: 'trust',
    entityId: contractAddress,
    contractAddress,
    action: txData.eventType || 'transfer',
    network,
    txHash: txData.txHash,
    blockNumber: txData.blockNumber,
    severity: txData.amount > 50000 ? 'high' : 'medium',
    metadata: {
      eventName: txData.eventName,
      from: txData.from,
      to: txData.to,
      amount: txData.amount,
      token: txData.token
    },
    actor: {
      walletAddress: txData.from,
      isSystem: true
    }
  });
}

// Alias for backwards compatibility
export const logContractDeploy = logContractDeployment;

/**
 * Log VIP certification event
 */
export async function logVipEvent(req, action, metadata = {}) {
  await logAudit({
    entityType: 'vip',
    entityId: req.user?._id?.toString() || metadata.userId,
    action,
    metadata,
    severity: action === 'vip_revoke' ? 'high' : action === 'vip_issue' ? 'medium' : 'info'
  }, req);
}

/**
 * Log VIP copilot interaction
 */
export async function logVipCopilot(req, sessionId, messageLength, hasContext = false) {
  await logAudit({
    entityType: 'vip',
    entityId: req.user?._id?.toString(),
    action: 'vip_copilot_chat',
    metadata: {
      sessionId,
      messageLength,
      hasContext
    },
    severity: 'info'
  }, req);
}

/**
 * Log SPACE ID namespace event
 * @param {Object} req - Express request
 * @param {string} contractAddress - Trust contract address
 * @param {string} action - Action type (namespace_search, namespace_quote, namespace_register, namespace_attach, namespace_remove)
 * @param {Object} metadata - Event metadata
 */
export async function logSpaceIdEvent(req, contractAddress, action, metadata = {}) {
  await logAudit({
    entityType: 'namespace',
    entityId: contractAddress,
    contractAddress,
    action,
    metadata: {
      domain: metadata.domain,
      tld: metadata.tld,
      chainId: metadata.chainId,
      network: metadata.network,
      txHash: metadata.txHash,
      setPrimaryName: metadata.setPrimaryName,
      ...metadata
    },
    severity: action === 'namespace_register' || action === 'namespace_attach' ? 'medium' : 'info'
  }, req);
}

export default {
  logAudit,
  auditMiddleware,
  logContractDeployment,
  logContractDeploy,
  logVaultUpdate,
  logBeneficiaryChange,
  logDocumentEvent,
  logKycEvent,
  logOnChainEvent,
  logVipEvent,
  logVipCopilot,
  logSpaceIdEvent
};
