/**
 * Sprite configuration for the Law Firm visualization
 * 
 * For MVP, we use CSS-based pixel art. This config can be updated
 * to reference actual PNG sprite sheets when available.
 */

export const TILE_SIZE = 64; // Base tile size in pixels
export const SPRITE_SCALE = 2; // Scale factor for retina displays

/**
 * Agent sprite definitions
 * Each agent has outfit colors and accessories
 */
export const AGENT_SPRITES = {
  lead_wealth_advisor: {
    outfitColor: '#4F46E5',
    accessory: 'crown', // Crown for orchestrator
    deskStyle: 'executive',
    floorAccent: '#4F46E520',
  },
  estate_attorney: {
    outfitColor: '#7C3AED',
    accessory: 'glasses',
    deskStyle: 'law',
    floorAccent: '#7C3AED20',
  },
  tax_specialist: {
    outfitColor: '#2563EB',
    accessory: 'calculator',
    deskStyle: 'modern',
    floorAccent: '#2563EB20',
  },
  trust_officer: {
    outfitColor: '#0891B2',
    accessory: 'folder',
    deskStyle: 'modern',
    floorAccent: '#0891B220',
  },
  wealth_manager: {
    outfitColor: '#059669',
    accessory: 'chart',
    deskStyle: 'executive',
    floorAccent: '#05966920',
  },
  portfolio_manager: {
    outfitColor: '#65A30D',
    accessory: 'screen',
    deskStyle: 'trading',
    floorAccent: '#65A30D20',
  },
  family_wealth_strategist: {
    outfitColor: '#CA8A04',
    accessory: 'heart',
    deskStyle: 'cozy',
    floorAccent: '#CA8A0420',
  },
  business_succession_planner: {
    outfitColor: '#EA580C',
    accessory: 'briefcase',
    deskStyle: 'modern',
    floorAccent: '#EA580C20',
  },
  philanthropy_advisor: {
    outfitColor: '#DC2626',
    accessory: 'ribbon',
    deskStyle: 'warm',
    floorAccent: '#DC262620',
  },
  private_banker: {
    outfitColor: '#DB2777',
    accessory: 'vault',
    deskStyle: 'luxe',
    floorAccent: '#DB277720',
  },
  islamic_scholar: {
    outfitColor: '#9333EA',
    accessory: 'book',
    deskStyle: 'traditional',
    floorAccent: '#9333EA20',
  },
  digital_assets_specialist: {
    outfitColor: '#6366F1',
    accessory: 'crypto',
    deskStyle: 'tech',
    floorAccent: '#6366F120',
  },
  insurance_specialist: {
    outfitColor: '#14B8A6',
    accessory: 'shield',
    deskStyle: 'modern',
    floorAccent: '#14B8A620',
  },
  real_estate_specialist: {
    outfitColor: '#F59E0B',
    accessory: 'house',
    deskStyle: 'warm',
    floorAccent: '#F59E0B20',
  },
  cross_border_specialist: {
    outfitColor: '#EF4444',
    accessory: 'globe',
    deskStyle: 'international',
    floorAccent: '#EF444420',
  },
};

/**
 * Accessory emoji/icons for quick visual identification
 */
export const ACCESSORY_ICONS = {
  crown: '👑',
  glasses: '👓',
  calculator: '🧮',
  folder: '📁',
  chart: '📈',
  screen: '🖥️',
  heart: '💝',
  briefcase: '💼',
  ribbon: '🎗️',
  vault: '🏦',
  book: '📚',
  crypto: '₿',
  shield: '🛡️',
  house: '🏠',
  globe: '🌍',
};

/**
 * Floor tile patterns (CSS gradients)
 */
export const FLOOR_PATTERNS = {
  wood: `
    repeating-linear-gradient(
      90deg,
      #3d2914 0px,
      #3d2914 20px,
      #4a3520 20px,
      #4a3520 40px
    )
  `,
  carpet: `
    linear-gradient(135deg, #1a1a3e 25%, transparent 25%),
    linear-gradient(225deg, #1a1a3e 25%, transparent 25%),
    linear-gradient(45deg, #1a1a3e 25%, transparent 25%),
    linear-gradient(315deg, #1a1a3e 25%, #16213e 25%)
  `,
  marble: `
    linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 50%, #f5f5f5 100%)
  `,
};

/**
 * Status indicator animations
 */
export const STATUS_ANIMATIONS = {
  available: 'none',
  active: 'pulse 1.5s ease-in-out infinite',
  busy: 'blink 0.5s ease-in-out infinite',
  offline: 'none',
};

export default {
  TILE_SIZE,
  SPRITE_SCALE,
  AGENT_SPRITES,
  ACCESSORY_ICONS,
  FLOOR_PATTERNS,
  STATUS_ANIMATIONS,
};
