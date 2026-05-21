export const CRITICAL_MIRROR_MODELS = new Set([
  'User',
  'DeployedContract',
  'Subscription',
  'AuditLog',
  'RecoveryCase',
  'RecoveryClaim',
  'RecoveryCredit',
  'RecoverySearch',
  'IntegrationConnection',
  'OAuthCredential',
  'ApiKey',
  'Webhook'
]);

export const CACHE_OR_LOG_MIRROR_MODELS = new Set([
  'UsageLog',
  'NotificationLog',
  'RelayerTransaction',
  'ComputeSavingsLedgerEntry'
]);

export function classifyMirrorModel(modelName) {
  if (CRITICAL_MIRROR_MODELS.has(modelName)) {
    return 'critical';
  }

  if (CACHE_OR_LOG_MIRROR_MODELS.has(modelName)) {
    return 'log_or_cache';
  }

  return 'standard';
}

export function buildModelInventory(models) {
  return models
    .map(model => ({
      modelName: model.modelName,
      collectionName: model.collection.name,
      mirrorPriority: classifyMirrorModel(model.modelName),
      hasTimestamps: Boolean(model.schema?.options?.timestamps)
    }))
    .sort((a, b) => {
      const priorityRank = { critical: 0, standard: 1, log_or_cache: 2 };
      return priorityRank[a.mirrorPriority] - priorityRank[b.mirrorPriority]
        || a.collectionName.localeCompare(b.collectionName);
    });
}
