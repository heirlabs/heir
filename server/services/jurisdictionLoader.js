import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HEIRTYPES_ROOT = join(__dirname, '../../heirtypes/jurisdictions');

/**
 * Load jurisdiction rules from the knowledge graph (JSON files)
 * @param {string} jurisdictionId - The jurisdiction identifier (e.g., 'portugal', 'brazil', 'usa-california')
 * @returns {Object|null} - The jurisdiction rules object or null if not found
 */
export function loadJurisdictionRules(jurisdictionId) {
  if (!jurisdictionId) return null;

  let jsonPath;
  
  // Handle USA States (e.g., "usa-texas" -> "usa/states/texas/texas.json")
  if (jurisdictionId.startsWith('usa-') && jurisdictionId !== 'usa') {
    const state = jurisdictionId.replace('usa-', '');
    jsonPath = join(HEIRTYPES_ROOT, 'usa', 'states', state, `${state}.json`);
  } 
  // Handle standard countries
  else {
    jsonPath = join(HEIRTYPES_ROOT, jurisdictionId, `${jurisdictionId}.json`);
  }

  try {
    if (existsSync(jsonPath)) {
      const data = readFileSync(jsonPath, 'utf8');
      return JSON.parse(data);
    }
    console.warn(`Jurisdiction JSON not found: ${jsonPath}`);
    return null;
  } catch (error) {
    console.error(`Error loading jurisdiction rules for ${jurisdictionId}:`, error.message);
    return null;
  }
}

/**
 * Extract forced heirship (legitime) rules from jurisdiction
 * Returns minimum shares that MUST be respected regardless of template
 * @param {Object} jurisdictionRules - The jurisdiction rules object
 * @returns {Object} - { hasForcedHeirship, reservedPortion, protectedHeirs }
 */
export function extractForcedHeirship(jurisdictionRules) {
  if (!jurisdictionRules) {
    return { hasForcedHeirship: false, reservedPortion: 0, protectedHeirs: [] };
  }

  const legitime = jurisdictionRules.legitime;
  if (!legitime) {
    return { hasForcedHeirship: false, reservedPortion: 0, protectedHeirs: [] };
  }

  // Parse reserved portion from different format patterns
  let reservedPortion = 0;
  let protectedHeirs = [];

  // Extract percentage from description like "2/3 of estate reserved" or "50% reserved"
  if (legitime.rates) {
    // Find the highest reserved portion from rates
    Object.values(legitime.rates).forEach(rate => {
      const match = rate.match(/(\d+)\/(\d+)/);
      if (match) {
        const fraction = parseInt(match[1]) / parseInt(match[2]);
        reservedPortion = Math.max(reservedPortion, fraction * 100);
      }
      const percentMatch = rate.match(/(\d+)%/);
      if (percentMatch) {
        reservedPortion = Math.max(reservedPortion, parseInt(percentMatch[1]));
      }
    });
  }

  // Extract protected heirs
  if (legitime.beneficiaries) {
    protectedHeirs = legitime.beneficiaries;
  }

  return {
    hasForcedHeirship: reservedPortion > 0,
    reservedPortion,
    protectedHeirs,
    description: legitime.description || null
  };
}

/**
 * Get the legal system type from jurisdiction rules
 * @param {Object} jurisdictionRules - The jurisdiction rules object
 * @returns {string} - 'civil', 'common', or 'islamic'
 */
export function getLegalSystemFromRules(jurisdictionRules) {
  if (!jurisdictionRules || !jurisdictionRules.legalSystem) {
    return 'civil'; // Default
  }
  
  const system = jurisdictionRules.legalSystem.toLowerCase();
  if (system.includes('common')) return 'common';
  if (system.includes('islamic') || system.includes('sharia')) return 'islamic';
  return 'civil';
}

/**
 * Determine the applicable laws based on user choices
 * Implements Brussels IV Regulation logic for EU/international inheritance
 * @param {Object} options - { residenceJurisdiction, nationalityJurisdiction, assetLocations, chosenLaw }
 * @returns {Object} - { primaryLaw, mandatoryLocalRules }
 */
export function determineApplicableLaws(options) {
  const { 
    residenceJurisdiction, 
    nationalityJurisdiction, 
    assetLocations = [], 
    chosenLaw 
  } = options;

  // If user has explicitly chosen their national law (Brussels IV style choice)
  if (chosenLaw === 'nationality' && nationalityJurisdiction) {
    const nationalRules = loadJurisdictionRules(nationalityJurisdiction);
    const mandatoryLocalRules = [];

    // Check each asset location for mandatory local rules (lex situs)
    assetLocations.forEach(location => {
      const localRules = loadJurisdictionRules(location.jurisdiction);
      if (localRules) {
        const localForcedHeirship = extractForcedHeirship(localRules);
        if (localForcedHeirship.hasForcedHeirship && location.hasRealEstate) {
          mandatoryLocalRules.push({
            jurisdiction: location.jurisdiction,
            rules: localRules,
            forcedHeirship: localForcedHeirship,
            appliesToAssets: location.assetTypes || ['real_estate']
          });
        }
      }
    });

    return {
      primaryLaw: nationalityJurisdiction,
      primaryRules: nationalRules,
      mandatoryLocalRules,
      lawChoice: 'nationality'
    };
  }

  // Default: Residence-based law (Brussels IV default)
  const residenceRules = loadJurisdictionRules(residenceJurisdiction);
  
  return {
    primaryLaw: residenceJurisdiction,
    primaryRules: residenceRules,
    mandatoryLocalRules: [],
    lawChoice: 'residence'
  };
}

