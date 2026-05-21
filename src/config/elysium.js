// Elysium Experience Configuration - Simplified

export const ELYSIUM_CONFIG = {
  // Simplified 3-Tier Pricing
  pricing: {
    simple: {
      name: 'Simple',
      range: '$3,000 - $5,000',
      baseEstimate: 4000,
      breakdown: {
        service: 1500,
        vessel: 800,
        ceremony: 1000,
        other: 700
      },
      description: 'Direct cremation or simple burial with minimal services'
    },
    standard: {
      name: 'Standard',
      range: '$8,000 - $12,000',
      baseEstimate: 10000,
      breakdown: {
        service: 3500,
        vessel: 2500,
        ceremony: 2500,
        other: 1500
      },
      description: 'Traditional service with viewing and ceremony'
    },
    premium: {
      name: 'Premium',
      range: '$15,000+',
      baseEstimate: 18000,
      breakdown: {
        service: 6000,
        vessel: 5000,
        ceremony: 4500,
        other: 2500
      },
      description: 'Full service with premium options and personalization'
    }
  },

  // Service Types
  serviceTypes: {
    cremation: {
      name: 'Cremation',
      multiplier: 0.85,
      description: 'Cremation with memorial service'
    },
    burial: {
      name: 'Traditional Burial',
      multiplier: 1.0,
      description: 'Traditional burial with casket and cemetery plot'
    },
    green: {
      name: 'Green/Natural Burial',
      multiplier: 0.9,
      description: 'Eco-friendly burial with biodegradable materials'
    }
  },

  // Ceremony Styles
  ceremonyStyles: {
    religious: {
      name: 'Religious',
      description: 'Traditional religious ceremony with faith-based elements'
    },
    secular: {
      name: 'Secular',
      description: 'Non-religious ceremony focused on life celebration'
    },
    celebration: {
      name: 'Celebration of Life',
      description: 'Uplifting gathering celebrating the person\'s life'
    }
  },

  // Multi-chain Yield Sources
  yieldSources: {
    base: {
      protocol: 'Aave V3',
      asset: 'USDC',
      estimatedAPY: 4.5,
      url: 'https://app.aave.com'
    },
    solana: {
      protocol: 'Kamino Finance',
      asset: 'USDC',
      estimatedAPY: 6.0,
      url: 'https://kamino.finance'
    },
    ton: {
      protocol: 'STON.fi',
      asset: 'USDe',
      estimatedAPY: 12.0,
      url: 'https://ston.fi'
    }
  },

  // Session Configuration
  session: {
    storageKey: 'elysium-plan',
    goalKey: 'elysium-goal',
  },

  // API Endpoints
  api: {
    development: 'http://localhost:3001/api/elysium',
    production: '/api/elysium',
    timeout: 30000,
  },

  // UI Theme
  ui: {
    theme: {
      primary: '#10b981',
      secondary: '#1f2937',
      accent: '#fbbf24',
      background: 'rgba(0, 0, 0, 0.85)',
      text: '#e5e5e5',
    }
  }
};

// Helper: Get API URL
export const getApiUrl = () => {
  return import.meta.env.PROD
    ? ELYSIUM_CONFIG.api.production
    : ELYSIUM_CONFIG.api.development;
};

// Helper: Calculate estimated cost
export const calculateEstimatedCost = (budgetTier, serviceType) => {
  const tierConfig = ELYSIUM_CONFIG.pricing[budgetTier];
  const serviceConfig = ELYSIUM_CONFIG.serviceTypes[serviceType];

  if (!tierConfig || !serviceConfig) return 0;

  return Math.round(tierConfig.baseEstimate * serviceConfig.multiplier);
};

// Helper: Get cost breakdown
export const getCostBreakdown = (budgetTier, serviceType) => {
  const tierConfig = ELYSIUM_CONFIG.pricing[budgetTier];
  const serviceConfig = ELYSIUM_CONFIG.serviceTypes[serviceType];

  if (!tierConfig || !serviceConfig) return {};

  const multiplier = serviceConfig.multiplier;
  return Object.entries(tierConfig.breakdown).reduce((acc, [key, value]) => {
    acc[key] = Math.round(value * multiplier);
    return acc;
  }, {});
};

// Helper: Get yield info for chain
export const getYieldInfo = (chain) => {
  return ELYSIUM_CONFIG.yieldSources[chain] || ELYSIUM_CONFIG.yieldSources.base;
};

// Helper: Calculate projected yield
export const calculateProjectedYield = (balance, apy, months = 12) => {
  const annualYield = balance * (apy / 100);
  return Math.round((annualYield / 12) * months);
};

// Helper: Calculate months to goal
export const calculateMonthsToGoal = (currentBalance, goal, monthlyDeposit, apy) => {
  if (monthlyDeposit <= 0) return Infinity;

  const monthlyRate = apy / 100 / 12;
  let balance = currentBalance;
  let months = 0;

  while (balance < goal && months < 600) {
    balance = balance * (1 + monthlyRate) + monthlyDeposit;
    months++;
  }

  return months;
};

// Helper: Save plan to localStorage
export const savePlan = (plan) => {
  localStorage.setItem(ELYSIUM_CONFIG.session.storageKey, JSON.stringify(plan));
};

// Helper: Load plan from localStorage
export const loadPlan = () => {
  const stored = localStorage.getItem(ELYSIUM_CONFIG.session.storageKey);
  return stored ? JSON.parse(stored) : null;
};

// Helper: Save savings goal
export const saveGoal = (vaultAddress, goal) => {
  const goals = JSON.parse(localStorage.getItem(ELYSIUM_CONFIG.session.goalKey) || '{}');
  goals[vaultAddress] = goal;
  localStorage.setItem(ELYSIUM_CONFIG.session.goalKey, JSON.stringify(goals));
};

// Helper: Load savings goal
export const loadGoal = (vaultAddress) => {
  const goals = JSON.parse(localStorage.getItem(ELYSIUM_CONFIG.session.goalKey) || '{}');
  return goals[vaultAddress] || null;
};
