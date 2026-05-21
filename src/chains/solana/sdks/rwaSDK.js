/**
 * RWA (Real World Asset) SDK
 *
 * Ported from defai-monorepo/apps/frontend/src/utils/sdks/estateTradingSDK.ts
 * Provides specialized operations for managing Real World Assets within estates.
 *
 * RWAs represent tokenized real-world assets such as:
 * - Real Estate (property, homes, land)
 * - Vehicles (cars, boats, aircraft)
 * - Jewelry (diamonds, watches, precious metals)
 * - Artwork (paintings, sculptures, collectibles)
 * - Financial instruments (bonds, stocks, commodities)
 *
 * @module chains/solana/sdks/rwaSDK
 */

import { Program, AnchorProvider, BN } from '@coral-xyz/anchor';
import { Connection, PublicKey, SystemProgram, Keypair } from '@solana/web3.js';

/**
 * Program ID for the estate program (contains RWA functionality)
 */
export const ESTATE_PROGRAM_ID = new PublicKey(
  import.meta.env.VITE_ESTATE_PROGRAM_ID || 'ESTATExxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'
);

/**
 * Predefined RWA types with metadata
 * @type {Object.<string, RWATypeDefinition>}
 */
export const RWA_TYPES = {
  realEstate: {
    value: 'realEstate',
    label: 'Real Estate',
    description: 'Property, land, buildings, commercial real estate',
    category: 'property',
    icon: 'building',
    requiredFields: ['address', 'propertyType', 'squareFootage'],
    optionalFields: ['yearBuilt', 'zoning', 'assessedValue'],
  },
  vehicle: {
    value: 'vehicle',
    label: 'Vehicle',
    description: 'Cars, boats, aircraft, motorcycles',
    category: 'asset',
    icon: 'car',
    requiredFields: ['make', 'model', 'year', 'vin'],
    optionalFields: ['mileage', 'condition', 'registration'],
  },
  jewelry: {
    value: 'jewelry',
    label: 'Jewelry',
    description: 'Diamonds, watches, precious metals, gemstones',
    category: 'collectible',
    icon: 'gem',
    requiredFields: ['itemType', 'material', 'weight'],
    optionalFields: ['certification', 'appraisalDate', 'provenance'],
  },
  artwork: {
    value: 'artwork',
    label: 'Artwork',
    description: 'Paintings, sculptures, prints, photography',
    category: 'collectible',
    icon: 'palette',
    requiredFields: ['artist', 'title', 'medium', 'dimensions'],
    optionalFields: ['year', 'provenance', 'exhibition'],
  },
  collectible: {
    value: 'collectible',
    label: 'Collectible',
    description: 'Antiques, memorabilia, rare items',
    category: 'collectible',
    icon: 'coins',
    requiredFields: ['itemType', 'era', 'condition'],
    optionalFields: ['authentication', 'rarity', 'provenance'],
  },
  home: {
    value: 'home',
    label: 'Home',
    description: 'Primary residence, vacation homes',
    category: 'property',
    icon: 'home',
    requiredFields: ['address', 'homeType', 'bedrooms', 'bathrooms'],
    optionalFields: ['yearBuilt', 'lotSize', 'amenities'],
  },
  bond: {
    value: 'bond',
    label: 'Bond',
    description: 'Treasury bonds, corporate bonds, municipal bonds',
    category: 'financial',
    icon: 'document',
    requiredFields: ['issuer', 'couponRate', 'maturityDate', 'faceValue'],
    optionalFields: ['rating', 'cusip', 'callable'],
  },
  equity: {
    value: 'equity',
    label: 'Equity',
    description: 'Private equity, stock certificates, ownership stakes',
    category: 'financial',
    icon: 'chart',
    requiredFields: ['company', 'shares', 'shareClass'],
    optionalFields: ['certificateNumber', 'vestingSchedule', 'restrictions'],
  },
  commodity: {
    value: 'commodity',
    label: 'Commodity',
    description: 'Gold, silver, oil, agricultural products',
    category: 'financial',
    icon: 'cube',
    requiredFields: ['commodityType', 'quantity', 'unit', 'storageLocation'],
    optionalFields: ['purity', 'certification', 'deliveryTerms'],
  },
  intellectualProperty: {
    value: 'intellectualProperty',
    label: 'Intellectual Property',
    description: 'Patents, trademarks, copyrights, royalties',
    category: 'intangible',
    icon: 'lightbulb',
    requiredFields: ['ipType', 'registrationNumber', 'expirationDate'],
    optionalFields: ['jurisdiction', 'licensees', 'revenueStream'],
  },
  other: {
    value: 'other',
    label: 'Other',
    description: 'Custom asset types not covered above',
    category: 'other',
    icon: 'coins',
    requiredFields: [],
    optionalFields: [],
  },
};

/**
 * RWA Categories for filtering and organization
 */
export const RWA_CATEGORIES = {
  property: {
    label: 'Property',
    description: 'Real estate and physical property',
    types: ['realEstate', 'home'],
  },
  asset: {
    label: 'Physical Assets',
    description: 'Vehicles and tangible assets',
    types: ['vehicle'],
  },
  collectible: {
    label: 'Collectibles',
    description: 'Art, jewelry, and collectible items',
    types: ['jewelry', 'artwork', 'collectible'],
  },
  financial: {
    label: 'Financial Instruments',
    description: 'Bonds, equity, and commodities',
    types: ['bond', 'equity', 'commodity'],
  },
  intangible: {
    label: 'Intangible Assets',
    description: 'Intellectual property and rights',
    types: ['intellectualProperty'],
  },
  other: {
    label: 'Other',
    description: 'Miscellaneous assets',
    types: ['other'],
  },
};

/**
 * @typedef {Object} RWATypeDefinition
 * @property {string} value - Internal value identifier
 * @property {string} label - Display label
 * @property {string} description - Type description
 * @property {string} category - Category grouping
 * @property {string} icon - Icon identifier
 * @property {string[]} requiredFields - Required metadata fields
 * @property {string[]} optionalFields - Optional metadata fields
 */

/**
 * @typedef {Object} CreateRWAParams
 * @property {string} rwaType - Type of RWA (from RWA_TYPES)
 * @property {string} name - Asset name (max 128 chars)
 * @property {string} description - Asset description (max 256 chars)
 * @property {string} value - Estimated value string (e.g., "$500,000")
 * @property {string} [metadataUri] - URI to extended metadata JSON (max 256 chars)
 */

/**
 * @typedef {Object} RWAData
 * @property {number} rwaNumber - Unique RWA number within estate
 * @property {string} rwaType - Type of asset
 * @property {string} name - Asset name
 * @property {string} description - Asset description
 * @property {string} value - Estimated value
 * @property {string} metadataUri - URI to metadata
 * @property {number} createdAt - Unix timestamp of creation
 * @property {boolean} isActive - Whether RWA is active
 * @property {string} owner - Owner public key
 * @property {string} estate - Estate public key
 */

/**
 * @typedef {Object} RWAMetadata
 * @property {string} name - Asset name
 * @property {string} description - Detailed description
 * @property {string} image - Image URL
 * @property {string} external_url - External reference URL
 * @property {Object} attributes - Key-value attributes
 * @property {Object} properties - Extended properties
 * @property {Object} valuation - Valuation information
 * @property {Object} legal - Legal documentation references
 */

/**
 * @typedef {Object} RWAValuation
 * @property {string} currentValue - Current estimated value
 * @property {string} currency - Currency code (USD, EUR, etc.)
 * @property {string} valuationDate - Date of valuation
 * @property {string} valuationMethod - Method used (appraisal, market, etc.)
 * @property {string} appraiser - Appraiser name/organization
 * @property {Object[]} history - Historical valuations
 */

/**
 * RWA SDK for managing Real World Assets
 */
export class RWASDK {
  /**
   * Create RWA SDK instance
   *
   * @param {Connection} connection - Solana connection
   * @param {Object} wallet - Wallet adapter
   * @param {PublicKey} [programId] - Optional custom program ID
   */
  constructor(connection, wallet, programId = ESTATE_PROGRAM_ID) {
    /** @type {Connection} */
    this.connection = connection;

    /** @type {Object} */
    this.wallet = wallet;

    /** @type {PublicKey} */
    this.programId = programId;

    /** @type {Program|null} */
    this.program = null;

    /** @type {Object|null} */
    this.idl = null;
  }

  /**
   * Initialize the SDK with IDL
   * Must be called before using any SDK methods
   *
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.program) return;

    // Dynamic import of IDL
    const idlModule = await import('../../../idl/solana/defai_estate.json');
    this.idl = idlModule.default || idlModule;

    const provider = new AnchorProvider(this.connection, this.wallet, {
      commitment: 'confirmed',
      preflightCommitment: 'confirmed',
    });

    this.program = new Program(this.idl, this.programId, provider);
  }

  /**
   * Ensure SDK is initialized
   *
   * @private
   */
  async ensureInitialized() {
    if (!this.program) {
      await this.initialize();
    }
  }

  /**
   * Get owner public key
   *
   * @private
   * @returns {PublicKey}
   */
  getOwner() {
    return this.wallet.publicKey;
  }

  /**
   * Derive estate PDA
   *
   * @param {number} estateNumber - Estate number
   * @returns {[PublicKey, number]} Estate PDA and bump
   */
  deriveEstatePDA(estateNumber) {
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from('estate'),
        this.getOwner().toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.programId
    );
  }

  /**
   * Derive RWA PDA
   *
   * @param {PublicKey} estatePDA - Estate PDA
   * @param {number} rwaNumber - RWA number
   * @returns {[PublicKey, number]} RWA PDA and bump
   */
  deriveRWAPDA(estatePDA, rwaNumber) {
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from('rwa'),
        estatePDA.toBuffer(),
        new BN(rwaNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.programId
    );
  }

  /**
   * Derive estate counter PDA (tracks next RWA number)
   *
   * @param {PublicKey} estatePDA - Estate PDA
   * @returns {[PublicKey, number]} Counter PDA and bump
   */
  deriveEstateCounterPDA(estatePDA) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('estate_counter'), estatePDA.toBuffer()],
      this.programId
    );
  }

  /**
   * Create a new RWA in an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {CreateRWAParams} params - RWA parameters
   * @returns {Promise<string>} Transaction signature
   */
  async createRWA(estateNumber, params) {
    await this.ensureInitialized();

    // Validate params
    this.validateRWAParams(params);

    const owner = this.getOwner();
    const [estatePDA] = this.deriveEstatePDA(estateNumber);
    const [estateCounterPDA] = this.deriveEstateCounterPDA(estatePDA);

    // Get next RWA number from counter
    let nextRwaNumber = 0;
    try {
      const counterAccount = await this.program.account.estateCounter.fetch(estateCounterPDA);
      nextRwaNumber = counterAccount.rwaCount.toNumber();
    } catch {
      // Counter doesn't exist yet, will be initialized
    }

    const [rwaPDA] = this.deriveRWAPDA(estatePDA, nextRwaNumber);

    const tx = await this.program.methods
      .createRwa({
        rwaType: params.rwaType,
        name: params.name,
        description: params.description,
        value: params.value,
        metadataUri: params.metadataUri || '',
      })
      .accounts({
        owner,
        estate: estatePDA,
        rwa: rwaPDA,
        estateCounter: estateCounterPDA,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    return tx;
  }

  /**
   * Delete an RWA from an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {number} rwaNumber - RWA number to delete
   * @returns {Promise<string>} Transaction signature
   */
  async deleteRWA(estateNumber, rwaNumber) {
    await this.ensureInitialized();

    const owner = this.getOwner();
    const [estatePDA] = this.deriveEstatePDA(estateNumber);
    const [rwaPDA] = this.deriveRWAPDA(estatePDA, rwaNumber);

    const tx = await this.program.methods
      .deleteRwa()
      .accounts({
        owner,
        estate: estatePDA,
        rwa: rwaPDA,
      })
      .rpc();

    return tx;
  }

  /**
   * Get a specific RWA
   *
   * @param {number} estateNumber - Estate number
   * @param {number} rwaNumber - RWA number
   * @returns {Promise<RWAData|null>} RWA data or null if not found
   */
  async getRWA(estateNumber, rwaNumber) {
    await this.ensureInitialized();

    const [estatePDA] = this.deriveEstatePDA(estateNumber);
    const [rwaPDA] = this.deriveRWAPDA(estatePDA, rwaNumber);

    try {
      const rwaAccount = await this.program.account.rwa.fetch(rwaPDA);

      return {
        rwaNumber: rwaAccount.rwaNumber.toNumber(),
        rwaType: rwaAccount.rwaType,
        name: rwaAccount.name,
        description: rwaAccount.description,
        value: rwaAccount.value,
        metadataUri: rwaAccount.metadataUri,
        createdAt: rwaAccount.createdAt.toNumber(),
        isActive: rwaAccount.isActive,
        owner: rwaAccount.owner.toBase58(),
        estate: estatePDA.toBase58(),
      };
    } catch (error) {
      if (error.message?.includes('Account does not exist')) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Get all RWAs for an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {Object} [options] - Query options
   * @param {boolean} [options.activeOnly=true] - Only return active RWAs
   * @param {string} [options.category] - Filter by category
   * @param {string} [options.rwaType] - Filter by type
   * @returns {Promise<RWAData[]>} Array of RWA data
   */
  async getEstateRWAs(estateNumber, options = {}) {
    await this.ensureInitialized();

    const { activeOnly = true, category, rwaType } = options;
    const owner = this.getOwner();
    const [estatePDA] = this.deriveEstatePDA(estateNumber);

    // Fetch all RWA accounts for this estate
    const rwaAccounts = await this.program.account.rwa.all([
      {
        memcmp: {
          offset: 8 + 32, // Skip discriminator + owner
          bytes: estatePDA.toBase58(),
        },
      },
    ]);

    let rwas = rwaAccounts.map((account) => ({
      rwaNumber: account.account.rwaNumber.toNumber(),
      rwaType: account.account.rwaType,
      name: account.account.name,
      description: account.account.description,
      value: account.account.value,
      metadataUri: account.account.metadataUri,
      createdAt: account.account.createdAt.toNumber(),
      isActive: account.account.isActive,
      owner: account.account.owner.toBase58(),
      estate: estatePDA.toBase58(),
    }));

    // Apply filters
    if (activeOnly) {
      rwas = rwas.filter((rwa) => rwa.isActive);
    }

    if (rwaType) {
      rwas = rwas.filter((rwa) => rwa.rwaType === rwaType);
    }

    if (category) {
      const categoryDef = RWA_CATEGORIES[category];
      if (categoryDef) {
        rwas = rwas.filter((rwa) => categoryDef.types.includes(rwa.rwaType));
      }
    }

    // Sort by creation date (newest first)
    rwas.sort((a, b) => b.createdAt - a.createdAt);

    return rwas;
  }

  /**
   * Get RWA count for an estate
   *
   * @param {number} estateNumber - Estate number
   * @returns {Promise<{total: number, active: number}>} RWA counts
   */
  async getRWACount(estateNumber) {
    const allRWAs = await this.getEstateRWAs(estateNumber, { activeOnly: false });
    const activeRWAs = allRWAs.filter((rwa) => rwa.isActive);

    return {
      total: allRWAs.length,
      active: activeRWAs.length,
    };
  }

  /**
   * Get total value of RWAs in an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {string} [currency='USD'] - Currency for parsing values
   * @returns {Promise<{totalValue: number, currency: string, breakdown: Object}>} Value summary
   */
  async getEstateRWAValue(estateNumber, currency = 'USD') {
    const rwas = await this.getEstateRWAs(estateNumber);

    const breakdown = {};
    let totalValue = 0;

    for (const rwa of rwas) {
      const parsedValue = this.parseValueString(rwa.value);

      if (parsedValue !== null) {
        totalValue += parsedValue;

        const type = rwa.rwaType;
        if (!breakdown[type]) {
          breakdown[type] = { count: 0, value: 0 };
        }
        breakdown[type].count++;
        breakdown[type].value += parsedValue;
      }
    }

    return {
      totalValue,
      currency,
      breakdown,
    };
  }

  /**
   * Parse a value string to number
   *
   * @param {string} valueStr - Value string (e.g., "$500,000", "€45,000", "2.5 BTC")
   * @returns {number|null} Parsed numeric value or null
   */
  parseValueString(valueStr) {
    if (!valueStr) return null;

    // Remove currency symbols and whitespace
    let cleaned = valueStr.replace(/[^0-9.,]/g, '');

    // Handle European format (1.000,50 -> 1000.50)
    if (cleaned.includes(',') && cleaned.includes('.')) {
      const lastComma = cleaned.lastIndexOf(',');
      const lastDot = cleaned.lastIndexOf('.');

      if (lastComma > lastDot) {
        // European format
        cleaned = cleaned.replace(/\./g, '').replace(',', '.');
      } else {
        // US format
        cleaned = cleaned.replace(/,/g, '');
      }
    } else if (cleaned.includes(',')) {
      // Could be thousands separator or decimal
      const parts = cleaned.split(',');
      if (parts.length === 2 && parts[1].length <= 2) {
        // Likely decimal
        cleaned = cleaned.replace(',', '.');
      } else {
        // Likely thousands separator
        cleaned = cleaned.replace(/,/g, '');
      }
    }

    const value = parseFloat(cleaned);
    return isNaN(value) ? null : value;
  }

  /**
   * Format value as currency string
   *
   * @param {number} value - Numeric value
   * @param {string} [currency='USD'] - Currency code
   * @returns {string} Formatted value string
   */
  formatValue(value, currency = 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  }

  /**
   * Validate RWA parameters
   *
   * @param {CreateRWAParams} params - Parameters to validate
   * @throws {Error} If validation fails
   */
  validateRWAParams(params) {
    const errors = [];

    if (!params.rwaType || !params.rwaType.trim()) {
      errors.push('RWA type is required');
    }

    if (!params.name || !params.name.trim()) {
      errors.push('Name is required');
    } else if (params.name.length > 128) {
      errors.push('Name must be 128 characters or less');
    }

    if (!params.description || !params.description.trim()) {
      errors.push('Description is required');
    } else if (params.description.length > 256) {
      errors.push('Description must be 256 characters or less');
    }

    if (!params.value || !params.value.trim()) {
      errors.push('Value is required');
    } else if (params.value.length > 64) {
      errors.push('Value must be 64 characters or less');
    }

    if (params.metadataUri) {
      if (params.metadataUri.length > 256) {
        errors.push('Metadata URI must be 256 characters or less');
      }

      try {
        new URL(params.metadataUri);
      } catch {
        errors.push('Metadata URI must be a valid URL');
      }
    }

    if (errors.length > 0) {
      throw new Error(`RWA validation failed: ${errors.join(', ')}`);
    }
  }

  /**
   * Generate metadata JSON for an RWA
   *
   * @param {RWAData} rwaData - RWA data
   * @param {Object} [extendedProperties] - Additional properties
   * @returns {RWAMetadata} Metadata object
   */
  generateMetadata(rwaData, extendedProperties = {}) {
    const typeDefinition = RWA_TYPES[rwaData.rwaType] || RWA_TYPES.other;

    return {
      name: rwaData.name,
      description: rwaData.description,
      image: extendedProperties.image || '',
      external_url: extendedProperties.external_url || '',
      attributes: {
        rwa_type: rwaData.rwaType,
        type_label: typeDefinition.label,
        category: typeDefinition.category,
        value: rwaData.value,
        created_at: new Date(rwaData.createdAt * 1000).toISOString(),
        is_active: rwaData.isActive,
        ...(extendedProperties.attributes || {}),
      },
      properties: {
        estate: rwaData.estate,
        rwa_number: rwaData.rwaNumber,
        owner: rwaData.owner,
        ...typeDefinition,
        ...(extendedProperties.properties || {}),
      },
      valuation: extendedProperties.valuation || {
        currentValue: rwaData.value,
        currency: 'USD',
        valuationDate: new Date().toISOString(),
        valuationMethod: 'self-reported',
        appraiser: 'owner',
        history: [],
      },
      legal: extendedProperties.legal || {
        documents: [],
        insurance: [],
        liens: [],
      },
    };
  }

  /**
   * Get RWA type definition
   *
   * @param {string} rwaType - RWA type identifier
   * @returns {RWATypeDefinition|null} Type definition or null
   */
  getRWATypeDefinition(rwaType) {
    return RWA_TYPES[rwaType] || null;
  }

  /**
   * Get all RWA types
   *
   * @returns {RWATypeDefinition[]} Array of type definitions
   */
  getAllRWATypes() {
    return Object.values(RWA_TYPES);
  }

  /**
   * Get RWA types by category
   *
   * @param {string} category - Category identifier
   * @returns {RWATypeDefinition[]} Array of type definitions in category
   */
  getRWATypesByCategory(category) {
    const categoryDef = RWA_CATEGORIES[category];
    if (!categoryDef) return [];

    return categoryDef.types.map((type) => RWA_TYPES[type]).filter(Boolean);
  }

  /**
   * Search RWAs by name or description
   *
   * @param {number} estateNumber - Estate number
   * @param {string} query - Search query
   * @returns {Promise<RWAData[]>} Matching RWAs
   */
  async searchRWAs(estateNumber, query) {
    const rwas = await this.getEstateRWAs(estateNumber);
    const lowerQuery = query.toLowerCase();

    return rwas.filter(
      (rwa) =>
        rwa.name.toLowerCase().includes(lowerQuery) ||
        rwa.description.toLowerCase().includes(lowerQuery) ||
        rwa.rwaType.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Get RWAs grouped by category
   *
   * @param {number} estateNumber - Estate number
   * @returns {Promise<Object.<string, RWAData[]>>} RWAs grouped by category
   */
  async getRWAsByCategory(estateNumber) {
    const rwas = await this.getEstateRWAs(estateNumber);
    const grouped = {};

    for (const [categoryKey, categoryDef] of Object.entries(RWA_CATEGORIES)) {
      const categoryRWAs = rwas.filter((rwa) => categoryDef.types.includes(rwa.rwaType));
      if (categoryRWAs.length > 0) {
        grouped[categoryKey] = {
          label: categoryDef.label,
          description: categoryDef.description,
          rwas: categoryRWAs,
        };
      }
    }

    return grouped;
  }

  /**
   * Estimate gas cost for RWA creation
   *
   * @returns {Promise<{lamports: number, sol: number}>} Estimated cost
   */
  async estimateCreateRWACost() {
    const rentExemption = await this.connection.getMinimumBalanceForRentExemption(
      500 // Approximate RWA account size
    );

    return {
      lamports: rentExemption + 5000, // Add transaction fee
      sol: (rentExemption + 5000) / 1e9,
    };
  }

  /**
   * Batch create multiple RWAs
   *
   * @param {number} estateNumber - Estate number
   * @param {CreateRWAParams[]} rwaList - Array of RWA parameters
   * @returns {Promise<string[]>} Array of transaction signatures
   */
  async batchCreateRWAs(estateNumber, rwaList) {
    const signatures = [];

    for (const params of rwaList) {
      const sig = await this.createRWA(estateNumber, params);
      signatures.push(sig);
    }

    return signatures;
  }

  /**
   * Export RWAs as JSON for backup
   *
   * @param {number} estateNumber - Estate number
   * @returns {Promise<string>} JSON string of all RWAs
   */
  async exportRWAsAsJSON(estateNumber) {
    const rwas = await this.getEstateRWAs(estateNumber, { activeOnly: false });
    const value = await this.getEstateRWAValue(estateNumber);

    return JSON.stringify(
      {
        estateNumber,
        exportDate: new Date().toISOString(),
        totalValue: value,
        rwas,
      },
      null,
      2
    );
  }
}

// Export default class
export default RWASDK;
