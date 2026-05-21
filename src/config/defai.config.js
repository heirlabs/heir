// DeFAI Token Migration & Points Configuration for HEIR.ES

export const DEFAI_CONFIG = {
  // Token Details
  TOKEN: {
    SYMBOL: 'DEFAI',
    NAME: 'DeFAI Token',
    DECIMALS: 18,
    TOTAL_SUPPLY: 1000000000, // 1 billion
    AIRDROP_POOL: 100000000, // 100 million for airdrops
    MIGRATION_POOL: 50000000, // 50 million for migrations
  },

  // HEIR Points System (Estate Planning Rewards)
  HEIR_POINTS: {
    LABEL: 'HEIR',
    
    // Estate Planning Actions
    ESTATE_CREATED: 500,
    BENEFICIARY_ADDED: 100,
    ASSET_DOCUMENTED: 150,
    SMART_CONTRACT_DEPLOYED: 1000,
    WILL_COMPLETED: 750,
    TRUST_ESTABLISHED: 1500,
    
    // Verification & Compliance
    KYC_COMPLETED: 200,
    LEGAL_REVIEW_PASSED: 300,
    TAX_DOCS_SUBMITTED: 250,
    
    // Social & Referral
    PROFILE_SHARE: 50,
    ESTATE_SHARE: 75,
    REFERRAL_BONUS: 100,
    REFERRED_USER_BONUS: 50,
    
    // Milestone Achievements
    FIRST_ESTATE: 250,
    FIVE_BENEFICIARIES: 500,
    TEN_ASSETS: 750,
    CROSS_BORDER_ESTATE: 1000,
    MULTI_CHAIN_DEPLOYMENT: 2000,
    
    // Governance Participation
    VOTE_CAST: 25,
    PROPOSAL_CREATED: 500,
    PROPOSAL_PASSED: 1000,
  },

  // Migration Tiers (from DeFAI ecosystem)
  MIGRATION_TIERS: {
    BRONZE: { min: 0, max: 999, multiplier: 1.0, badge: '🥉' },
    SILVER: { min: 1000, max: 4999, multiplier: 1.1, badge: '🥈' },
    GOLD: { min: 5000, max: 9999, multiplier: 1.25, badge: '🥇' },
    PLATINUM: { min: 10000, max: 24999, multiplier: 1.5, badge: '💎' },
    DIAMOND: { min: 25000, max: 49999, multiplier: 1.75, badge: '💠' },
    MASTER: { min: 50000, max: 99999, multiplier: 2.0, badge: '👑' },
    GRANDMASTER: { min: 100000, max: 499999, multiplier: 2.5, badge: '🏆' },
    LEGEND: { min: 500000, max: Infinity, multiplier: 3.0, badge: '🌟' },
  },

  // Conversion Rates
  CONVERSION: {
    POINTS_TO_TOKEN_RATE: 0.01, // 100 points = 1 DEFAI token
    LEGACY_TOKEN_RATE: 1.5, // 1 old token = 1.5 DEFAI tokens
    ESTATE_VALUE_MULTIPLIER: 0.0001, // $10,000 estate = 1 DEFAI bonus
  },

  // Vesting Schedule
  VESTING: {
    IMMEDIATE_UNLOCK: 0.25, // 25% unlocked immediately
    CLIFF_MONTHS: 3,
    VESTING_MONTHS: 12,
    LINEAR_RELEASE: true,
  },

  // Network Configuration
  NETWORKS: {
    ETHEREUM: {
      chainId: 1,
      rpcUrl: process.env.VITE_ETH_RPC_URL,
      contractAddress: process.env.VITE_DEFAI_ETH_CONTRACT,
    },
    POLYGON: {
      chainId: 137,
      rpcUrl: process.env.VITE_POLYGON_RPC_URL,
      contractAddress: process.env.VITE_DEFAI_POLYGON_CONTRACT,
    },
    BASE: {
      chainId: 8453,
      rpcUrl: process.env.VITE_BASE_RPC_URL,
      contractAddress: process.env.VITE_DEFAI_BASE_CONTRACT,
    },
    SOLANA: {
      cluster: 'mainnet-beta',
      rpcUrl: process.env.VITE_SOLANA_RPC_URL,
      programId: process.env.VITE_DEFAI_SOLANA_PROGRAM,
    },
  },

  // API Endpoints
  API: {
    POINTS_BASE: '/api/defai/points',
    MIGRATION_BASE: '/api/defai/migration',
    AIRDROP_BASE: '/api/defai/airdrop',
    STATS_BASE: '/api/defai/stats',
  },
};

// Action Type Mapping for Points
export const ACTION_POINTS_MAP = {
  'estate_created': DEFAI_CONFIG.HEIR_POINTS.ESTATE_CREATED,
  'beneficiary_added': DEFAI_CONFIG.HEIR_POINTS.BENEFICIARY_ADDED,
  'asset_documented': DEFAI_CONFIG.HEIR_POINTS.ASSET_DOCUMENTED,
  'smart_contract_deployed': DEFAI_CONFIG.HEIR_POINTS.SMART_CONTRACT_DEPLOYED,
  'will_completed': DEFAI_CONFIG.HEIR_POINTS.WILL_COMPLETED,
  'trust_established': DEFAI_CONFIG.HEIR_POINTS.TRUST_ESTABLISHED,
  'kyc_completed': DEFAI_CONFIG.HEIR_POINTS.KYC_COMPLETED,
  'legal_review_passed': DEFAI_CONFIG.HEIR_POINTS.LEGAL_REVIEW_PASSED,
  'tax_docs_submitted': DEFAI_CONFIG.HEIR_POINTS.TAX_DOCS_SUBMITTED,
  'profile_shared': DEFAI_CONFIG.HEIR_POINTS.PROFILE_SHARE,
  'estate_shared': DEFAI_CONFIG.HEIR_POINTS.ESTATE_SHARE,
  'referral_bonus': DEFAI_CONFIG.HEIR_POINTS.REFERRAL_BONUS,
  'referred_user': DEFAI_CONFIG.HEIR_POINTS.REFERRED_USER_BONUS,
  'first_estate': DEFAI_CONFIG.HEIR_POINTS.FIRST_ESTATE,
  'five_beneficiaries': DEFAI_CONFIG.HEIR_POINTS.FIVE_BENEFICIARIES,
  'ten_assets': DEFAI_CONFIG.HEIR_POINTS.TEN_ASSETS,
  'cross_border_estate': DEFAI_CONFIG.HEIR_POINTS.CROSS_BORDER_ESTATE,
  'multi_chain_deployment': DEFAI_CONFIG.HEIR_POINTS.MULTI_CHAIN_DEPLOYMENT,
  'vote_cast': DEFAI_CONFIG.HEIR_POINTS.VOTE_CAST,
  'proposal_created': DEFAI_CONFIG.HEIR_POINTS.PROPOSAL_CREATED,
  'proposal_passed': DEFAI_CONFIG.HEIR_POINTS.PROPOSAL_PASSED,
};

// Calculate user tier based on points
export function getUserTier(points) {
  for (const [tierName, tierConfig] of Object.entries(DEFAI_CONFIG.MIGRATION_TIERS)) {
    if (points >= tierConfig.min && points <= tierConfig.max) {
      return { name: tierName, ...tierConfig };
    }
  }
  return { name: 'BRONZE', ...DEFAI_CONFIG.MIGRATION_TIERS.BRONZE };
}

// Calculate token allocation based on points and tier
export function calculateTokenAllocation(points, includeMultiplier = true) {
  const baseTokens = points * DEFAI_CONFIG.CONVERSION.POINTS_TO_TOKEN_RATE;
  
  if (!includeMultiplier) {
    return baseTokens;
  }
  
  const tier = getUserTier(points);
  return baseTokens * tier.multiplier;
}

// Calculate vested amount based on allocation and time
export function calculateVestedAmount(totalAllocation, startDate) {
  const now = Date.now();
  const start = new Date(startDate).getTime();
  const elapsedMonths = (now - start) / (1000 * 60 * 60 * 24 * 30);
  
  // Immediate unlock
  const immediateAmount = totalAllocation * DEFAI_CONFIG.VESTING.IMMEDIATE_UNLOCK;
  
  // Still in cliff period
  if (elapsedMonths < DEFAI_CONFIG.VESTING.CLIFF_MONTHS) {
    return immediateAmount;
  }
  
  // Calculate vested amount after cliff
  const vestingProgress = Math.min(
    (elapsedMonths - DEFAI_CONFIG.VESTING.CLIFF_MONTHS) / DEFAI_CONFIG.VESTING.VESTING_MONTHS,
    1
  );
  
  const vestedFromSchedule = (totalAllocation - immediateAmount) * vestingProgress;
  
  return immediateAmount + vestedFromSchedule;
}

export default DEFAI_CONFIG;