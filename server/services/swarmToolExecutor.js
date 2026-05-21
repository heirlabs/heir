import { createLogger } from '../utils/logger.js';
import Stripe from 'stripe';

const logger = createLogger('SwarmToolExecutor');

// Initialize Stripe
const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

/**
 * Parse tool parameters from string format
 * e.g., "madhab:hanafi|sons:2|daughters:1" -> { madhab: "hanafi", sons: 2, daughters: 1 }
 */
function parseParams(paramsStr) {
  const params = {};
  if (!paramsStr) return params;
  
  const pairs = paramsStr.split('|');
  for (const pair of pairs) {
    const [key, value] = pair.split(':').map(s => s.trim());
    if (!key) continue;
    
    // Try to parse as number or boolean
    if (value === 'true') {
      params[key] = true;
    } else if (value === 'false') {
      params[key] = false;
    } else if (!isNaN(value) && value !== '') {
      params[key] = parseFloat(value);
    } else if (value?.startsWith('{') || value?.startsWith('[')) {
      try {
        params[key] = JSON.parse(value);
      } catch {
        params[key] = value;
      }
    } else {
      params[key] = value;
    }
  }
  
  return params;
}

/**
 * Tool handlers for various platform actions
 */
const TOOL_HANDLERS = {
  /**
   * Calculate Islamic (Faraid) inheritance shares
   * Based on Quranic prescriptions (Surah An-Nisa 4:11-12, 176)
   *
   * Primary Heirs (Dhawil-Furud) - Those with fixed Quranic shares:
   * - Husband: 1/4 (with children) or 1/2 (without)
   * - Wife/Wives: 1/8 (with children) or 1/4 (without) - shared equally
   * - Father: 1/6 (with male descendants) or residuary
   * - Mother: 1/6 (with children or 2+ siblings) or 1/3 (without)
   * - Daughter(s): 1/2 (one) or 2/3 (multiple, shared) when no sons
   * - Son's daughter(s): Complex rules based on other heirs
   * - Full sisters: 1/2 (one) or 2/3 (multiple) when no siblings/parents
   * - Paternal grandmother: 1/6 when no mother
   * - Maternal grandmother: 1/6 when no mother
   *
   * Residuary Heirs (Asabat):
   * - Sons (and daughters with them): Take residue, males get 2x females
   * - Father (when no sons)
   * - Full brothers (with/without full sisters)
   * - Paternal brothers/sisters
   */
  'heir_calculate_islamic': async (params) => {
    const {
      madhab = 'hanafi',
      // Spouse
      husband = 0,
      wives = 0,
      // Direct descendants
      sons = 0,
      daughters = 0,
      sonsSons = 0,        // Grandson through son
      sonsDaughters = 0,   // Granddaughter through son
      // Parents
      father = 0,
      mother = 0,
      // Grandparents
      paternalGrandfather = 0,
      paternalGrandmother = 0,
      maternalGrandmother = 0,
      // Siblings
      fullBrothers = 0,
      fullSisters = 0,
      paternalBrothers = 0,
      paternalSisters = 0,
      maternalBrothers = 0,
      maternalSisters = 0,
      // Bequest (max 1/3)
      wasiyyah = 0,
      // Estate value for calculations
      estateValue = 0
    } = params;

    // Validate wasiyyah doesn't exceed 1/3
    const maxWasiyyah = 33.33;
    const validWasiyyah = Math.min(wasiyyah, maxWasiyyah);
    const wasiyyahWarning = wasiyyah > maxWasiyyah
      ? `Wasiyyah reduced from ${wasiyyah}% to ${maxWasiyyah}% (maximum 1/3 allowed under Islamic law)`
      : null;

    // Calculate distributable estate after wasiyyah
    const distributableEstate = 100 - validWasiyyah;

    // Helper to detect presence of descendants
    const hasChildren = sons > 0 || daughters > 0;
    const hasSonsDescendants = sonsSons > 0 || sonsDaughters > 0;
    const hasDescendants = hasChildren || hasSonsDescendants;
    const hasMaleDescendants = sons > 0 || sonsSons > 0;

    // Helper to count all siblings
    const totalSiblings = fullBrothers + fullSisters + paternalBrothers + paternalSisters + maternalBrothers + maternalSisters;
    const hasMultipleSiblings = totalSiblings >= 2;

    // Start calculating shares
    const shares = {};
    const breakdown = [];
    let totalFixed = 0;

    // 1. SPOUSE SHARES (Dhawil-Furud - always take first)
    if (husband) {
      const husbandShare = hasDescendants ? 25 : 50; // 1/4 or 1/2
      shares.husband = husbandShare;
      totalFixed += husbandShare;
      breakdown.push({
        heir: 'Husband',
        quranicShare: hasDescendants ? '1/4' : '1/2',
        percentage: husbandShare,
        reason: hasDescendants ? 'With descendants (Quran 4:12)' : 'Without descendants (Quran 4:12)'
      });
    }

    if (wives > 0) {
      const totalWivesShare = hasDescendants ? 12.5 : 25; // 1/8 or 1/4 shared
      const perWifeShare = totalWivesShare / wives;
      shares.wives = { total: totalWivesShare, perWife: perWifeShare, count: wives };
      totalFixed += totalWivesShare;
      breakdown.push({
        heir: `Wife/Wives (${wives})`,
        quranicShare: hasDescendants ? '1/8' : '1/4',
        percentage: totalWivesShare,
        reason: hasDescendants ? 'With descendants (Quran 4:12)' : 'Without descendants (Quran 4:12)'
      });
    }

    // 2. PARENT SHARES
    if (father) {
      if (hasMaleDescendants) {
        // Father gets fixed 1/6 when there are male descendants
        shares.father = 16.67;
        totalFixed += 16.67;
        breakdown.push({
          heir: 'Father',
          quranicShare: '1/6',
          percentage: 16.67,
          reason: 'With male descendants (Quran 4:11)'
        });
      } else if (hasDescendants) {
        // Father gets 1/6 + residue when only female descendants
        shares.father = 16.67; // Fixed portion, residue calculated later
        totalFixed += 16.67;
        breakdown.push({
          heir: 'Father',
          quranicShare: '1/6 + residue',
          percentage: 16.67,
          reason: 'With female descendants only - 1/6 fixed + residue as asaba (Quran 4:11)'
        });
      }
      // Note: Father as pure residuary (when no descendants) handled in asaba section
    }

    if (mother) {
      let motherShare;
      if (hasDescendants || hasMultipleSiblings) {
        motherShare = 16.67; // 1/6
        breakdown.push({
          heir: 'Mother',
          quranicShare: '1/6',
          percentage: motherShare,
          reason: hasDescendants ? 'With descendants (Quran 4:11)' : 'With 2+ siblings (Quran 4:11)'
        });
      } else {
        motherShare = 33.33; // 1/3
        breakdown.push({
          heir: 'Mother',
          quranicShare: '1/3',
          percentage: motherShare,
          reason: 'Without descendants or multiple siblings (Quran 4:11)'
        });
      }
      shares.mother = motherShare;
      totalFixed += motherShare;
    }

    // 3. GRANDPARENTS (if parents not present)
    if (!father && paternalGrandfather) {
      // Grandfather takes father's position (varies by madhab)
      shares.paternalGrandfather = 16.67;
      totalFixed += 16.67;
      breakdown.push({
        heir: 'Paternal Grandfather',
        quranicShare: '1/6',
        percentage: 16.67,
        reason: 'Standing in place of father'
      });
    }

    if (!mother && (paternalGrandmother || maternalGrandmother)) {
      const grandmotherShare = 16.67 / ((paternalGrandmother ? 1 : 0) + (maternalGrandmother ? 1 : 0));
      if (paternalGrandmother) {
        shares.paternalGrandmother = grandmotherShare;
        totalFixed += grandmotherShare;
        breakdown.push({
          heir: 'Paternal Grandmother',
          quranicShare: '1/6 (shared)',
          percentage: grandmotherShare,
          reason: 'When mother is absent'
        });
      }
      if (maternalGrandmother) {
        shares.maternalGrandmother = grandmotherShare;
        totalFixed += grandmotherShare;
        breakdown.push({
          heir: 'Maternal Grandmother',
          quranicShare: '1/6 (shared)',
          percentage: grandmotherShare,
          reason: 'When mother is absent'
        });
      }
    }

    // 4. DAUGHTERS/GRANDDAUGHTERS (when no sons)
    if (daughters > 0 && sons === 0) {
      let daughterShare;
      if (daughters === 1) {
        daughterShare = 50; // One daughter gets 1/2
        shares.daughters = { total: 50, perDaughter: 50, count: 1 };
        breakdown.push({
          heir: 'Daughter',
          quranicShare: '1/2',
          percentage: 50,
          reason: 'Single daughter with no sons (Quran 4:11)'
        });
      } else {
        daughterShare = 66.67; // Multiple daughters share 2/3
        shares.daughters = { total: 66.67, perDaughter: 66.67 / daughters, count: daughters };
        breakdown.push({
          heir: `Daughters (${daughters})`,
          quranicShare: '2/3',
          percentage: 66.67,
          reason: `${daughters} daughters share 2/3 (Quran 4:11)`
        });
      }
      totalFixed += shares.daughters.total;
    }

    // 5. SON'S DAUGHTERS (when no daughters take full share)
    if (sonsDaughters > 0 && daughters < 2 && sons === 0 && sonsSons === 0) {
      if (daughters === 1) {
        // Son's daughter(s) get 1/6 to complete 2/3
        const sdShare = 16.67;
        shares.sonsDaughters = { total: sdShare, perSD: sdShare / sonsDaughters, count: sonsDaughters };
        totalFixed += sdShare;
        breakdown.push({
          heir: `Son's Daughter(s) (${sonsDaughters})`,
          quranicShare: '1/6',
          percentage: sdShare,
          reason: 'Completing 2/3 with daughter'
        });
      } else if (daughters === 0) {
        // Same rules as daughters
        const sdShare = sonsDaughters === 1 ? 50 : 66.67;
        shares.sonsDaughters = { total: sdShare, perSD: sdShare / sonsDaughters, count: sonsDaughters };
        totalFixed += sdShare;
        breakdown.push({
          heir: `Son's Daughter(s) (${sonsDaughters})`,
          quranicShare: sonsDaughters === 1 ? '1/2' : '2/3',
          percentage: sdShare,
          reason: `Standing in place of daughter(s)`
        });
      }
    }

    // 6. CALCULATE RESIDUE (ASABA)
    const residue = distributableEstate - totalFixed;

    // 7. DISTRIBUTE RESIDUE TO ASABA
    if (residue > 0) {
      if (sons > 0 || (sons > 0 && daughters > 0)) {
        // Sons (and daughters with them) take residue, males 2:1 ratio
        const totalUnits = (sons * 2) + daughters;
        const perUnit = residue / totalUnits;

        if (sons > 0) {
          shares.sons = { total: perUnit * 2 * sons, perSon: perUnit * 2, count: sons };
          breakdown.push({
            heir: `Sons (${sons})`,
            quranicShare: 'Residue',
            percentage: shares.sons.total,
            reason: 'Residuary heirs - male share is double female (Quran 4:11)'
          });
        }
        if (daughters > 0 && sons > 0) {
          // Daughters only included in asaba when there are sons
          shares.daughters = { total: perUnit * daughters, perDaughter: perUnit, count: daughters };
          breakdown.push({
            heir: `Daughters with Sons (${daughters})`,
            quranicShare: 'Residue (with brothers)',
            percentage: shares.daughters.total,
            reason: 'Residuary with sons - 1:2 ratio (Quran 4:11)'
          });
        }
      } else if (father && !hasMaleDescendants) {
        // Father takes residue when no male descendants
        shares.father = (shares.father || 0) + residue;
        breakdown.push({
          heir: 'Father (Residue)',
          quranicShare: 'Residue',
          percentage: residue,
          reason: 'Father as asaba when no male descendants'
        });
      } else if (paternalGrandfather && !father && !hasMaleDescendants) {
        shares.paternalGrandfather = (shares.paternalGrandfather || 0) + residue;
        breakdown.push({
          heir: 'Paternal Grandfather (Residue)',
          quranicShare: 'Residue',
          percentage: residue,
          reason: 'Grandfather as asaba when no father or male descendants'
        });
      } else if (fullBrothers > 0 || fullSisters > 0) {
        // Full siblings as asaba
        const totalUnits = (fullBrothers * 2) + fullSisters;
        const perUnit = residue / totalUnits;

        if (fullBrothers > 0) {
          shares.fullBrothers = { total: perUnit * 2 * fullBrothers, perBrother: perUnit * 2, count: fullBrothers };
          breakdown.push({
            heir: `Full Brothers (${fullBrothers})`,
            quranicShare: 'Residue',
            percentage: shares.fullBrothers.total,
            reason: 'Residuary heirs (Quran 4:176)'
          });
        }
        if (fullSisters > 0) {
          shares.fullSisters = { total: perUnit * fullSisters, perSister: perUnit, count: fullSisters };
          breakdown.push({
            heir: `Full Sisters (${fullSisters})`,
            quranicShare: 'Residue (with brothers)',
            percentage: shares.fullSisters.total,
            reason: 'Residuary with brothers - 1:2 ratio (Quran 4:176)'
          });
        }
      }
    }

    // 8. ADD WASIYYAH TO OUTPUT
    if (validWasiyyah > 0) {
      shares.wasiyyah = validWasiyyah;
      breakdown.unshift({
        heir: 'Wasiyyah (Bequest)',
        quranicShare: `Up to 1/3`,
        percentage: validWasiyyah,
        reason: 'Bequest deducted first (max 1/3 of estate)'
      });
    }

    // 9. CHECK FOR AWL (proportional reduction when shares exceed 100%)
    const calculatedTotal = totalFixed + (residue > 0 ? Math.max(0, residue) : 0) + validWasiyyah;
    let awlApplied = false;
    let awlRatio = 1;

    if (calculatedTotal > 100) {
      awlApplied = true;
      awlRatio = 100 / calculatedTotal;
      // Proportionally reduce all shares
      for (const [key, value] of Object.entries(shares)) {
        if (typeof value === 'number') {
          shares[key] = value * awlRatio;
        } else if (value && typeof value === 'object' && value.total) {
          shares[key] = {
            ...value,
            total: value.total * awlRatio,
            perSon: value.perSon ? value.perSon * awlRatio : undefined,
            perDaughter: value.perDaughter ? value.perDaughter * awlRatio : undefined,
            perWife: value.perWife ? value.perWife * awlRatio : undefined,
            perBrother: value.perBrother ? value.perBrother * awlRatio : undefined,
            perSister: value.perSister ? value.perSister * awlRatio : undefined
          };
        }
      }
    }

    // Calculate monetary amounts if estate value provided
    const monetaryShares = {};
    if (estateValue > 0) {
      for (const [key, value] of Object.entries(shares)) {
        if (typeof value === 'number') {
          monetaryShares[key] = (value / 100) * estateValue;
        } else if (value && typeof value === 'object' && value.total) {
          monetaryShares[key] = {
            total: (value.total / 100) * estateValue,
            count: value.count
          };
        }
      }
    }

    return {
      madhab,
      shares,
      breakdown,
      totalDistributed: 100,
      method: 'faraid_comprehensive',
      awl: awlApplied ? {
        applied: true,
        originalTotal: calculatedTotal,
        reductionRatio: awlRatio,
        explanation: 'Shares exceeded 100%, proportional reduction (Awl) applied to all fixed-share heirs'
      } : { applied: false },
      wasiyyahWarning,
      monetaryShares: estateValue > 0 ? monetaryShares : null,
      quranicReferences: [
        'Quran 4:11 - Shares of children and parents',
        'Quran 4:12 - Shares of spouses',
        'Quran 4:176 - Shares of siblings (Kalalah)'
      ],
      note: `Calculated according to ${madhab.charAt(0).toUpperCase() + madhab.slice(1)} school principles. For complex cases with blocked heirs or special circumstances, please consult a qualified Islamic scholar.`
    };
  },

  /**
   * Calculate common law distribution
   */
  'heir_calculate_common_law': async (params) => {
    const { method = 'per_stirpes', spouseAlive, children = 0, parents = 0, siblings = 0 } = params;
    
    const shares = {};
    
    if (spouseAlive) {
      // Spouse typically gets 1/3 to 1/2
      shares.spouse = children > 0 ? 33.33 : 50;
      const remainder = 100 - shares.spouse;
      
      if (children > 0) {
        shares.children = remainder / children;
      } else if (parents > 0) {
        shares.parents = remainder / parents;
      } else if (siblings > 0) {
        shares.siblings = remainder / siblings;
      } else {
        shares.spouse = 100; // Spouse takes all
      }
    } else {
      if (children > 0) {
        shares.children = 100 / children;
      } else if (parents > 0) {
        shares.parents = 100 / parents;
      } else if (siblings > 0) {
        shares.siblings = 100 / siblings;
      }
    }
    
    return {
      method,
      shares,
      totalDistributed: 100,
      note: 'Distribution varies by jurisdiction. Consult local laws for accurate shares.'
    };
  },

  /**
   * Calculate forced heirship (civil law)
   */
  'heir_calculate_forced_heirship': async (params) => {
    const { system = 'french', children = 0, spouseAlive = false } = params;
    
    let reservedPortion = 0;
    const shares = {};
    
    // French system example
    if (system === 'french') {
      if (children === 1) reservedPortion = 50;
      else if (children === 2) reservedPortion = 66.67;
      else if (children >= 3) reservedPortion = 75;
      
      if (children > 0) {
        shares.children = reservedPortion / children;
      }
      shares.freePortion = 100 - reservedPortion;
    }
    
    return {
      system,
      reservedPortion,
      freePortion: 100 - reservedPortion,
      shares,
      note: 'Forced heirship rules vary significantly between civil law jurisdictions.'
    };
  },

  /**
   * Get jurisdiction details
   */
  'heir_get_jurisdiction': async (params) => {
    const { code } = params;
    
    // Call jurisdiction API
    const apiUrl = process.env.HEIR_API_BASE_URL || 'http://localhost:3001';
    try {
      const response = await fetch(`${apiUrl}/api/jurisdictions/${code}`);
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      logger.warn('Failed to fetch jurisdiction', { code, error: error.message });
    }
    
    // Fallback basic info
    return {
      code,
      name: code.toUpperCase(),
      note: 'Detailed jurisdiction data not available. Please specify your location for accurate guidance.'
    };
  },

  /**
   * Generate will parameters and draft content
   */
  'legal_create_will': async (params, lead) => {
    const {
      jurisdiction,
      testator = {},
      executor = {},
      alternateExecutor = {},
      beneficiaries = [],
      specificBequests = [],
      residuaryClause,
      guardianship = {},
      digitalAssets = {},
      funeralWishes = {}
    } = params;

    const documentId = `will_draft_${Date.now()}`;
    const jx = jurisdiction || lead?.jurisdiction || 'us-generic';

    // Generate jurisdiction-specific clauses
    const getWitnessRequirements = (jx) => {
      const requirements = {
        'us-ca': { witnesses: 2, notary: 'optional', holographic: true },
        'us-ny': { witnesses: 2, notary: 'recommended', holographic: false },
        'us-tx': { witnesses: 2, notary: 'optional', holographic: true },
        'us-fl': { witnesses: 2, notary: 'required', holographic: false },
        'uk': { witnesses: 2, notary: 'not required', holographic: false },
        'france': { witnesses: 0, notary: 'required (notarial will)', holographic: true },
        'germany': { witnesses: 0, notary: 'required (public will)', holographic: true },
        default: { witnesses: 2, notary: 'recommended', holographic: false }
      };
      return requirements[jx] || requirements.default;
    };

    const witnessReqs = getWitnessRequirements(jx);

    // Build draft content sections
    const draftSections = {
      declaration: `LAST WILL AND TESTAMENT

I, ${testator.name || '[TESTATOR FULL LEGAL NAME]'}, of ${testator.address || '[ADDRESS]'}, ${testator.city || '[CITY]'}, ${testator.state || '[STATE/PROVINCE]'}, being of sound mind and disposing memory, do hereby declare this to be my Last Will and Testament, hereby revoking all previous wills and codicils made by me.`,

      familyDeclaration: testator.maritalStatus ? `
ARTICLE I - FAMILY DECLARATION
I am currently ${testator.maritalStatus}. ${testator.spouseName ? `My spouse's name is ${testator.spouseName}.` : ''} ${testator.children?.length ? `I have ${testator.children.length} child(ren): ${testator.children.join(', ')}.` : 'I have no children.'}` : '',

      executorAppointment: `
ARTICLE II - EXECUTOR APPOINTMENT
I appoint ${executor.name || '[EXECUTOR NAME]'}${executor.relationship ? `, my ${executor.relationship},` : ''} as the Executor of this Will.${alternateExecutor.name ? ` If ${executor.name || 'the primary Executor'} is unable or unwilling to serve, I appoint ${alternateExecutor.name} as alternate Executor.` : ''}

I direct that no bond or other security shall be required of any Executor.`,

      debtsAndExpenses: `
ARTICLE III - DEBTS AND EXPENSES
I direct my Executor to pay from my estate:
(a) All legally enforceable debts I owe at the time of my death;
(b) All expenses of my last illness and funeral;
(c) All estate administration expenses;
(d) All applicable estate, inheritance, and succession taxes.`,

      specificBequests: specificBequests.length > 0 ? `
ARTICLE IV - SPECIFIC BEQUESTS
${specificBequests.map((b, i) => `${i + 1}. I give ${b.description || '[ITEM/AMOUNT]'} to ${b.beneficiary || '[BENEFICIARY]'}${b.condition ? `, ${b.condition}` : ''}.`).join('\n')}` : '',

      residuaryEstate: `
ARTICLE ${specificBequests.length > 0 ? 'V' : 'IV'} - RESIDUARY ESTATE
I give the rest, residue, and remainder of my estate (the "Residuary Estate") as follows:
${beneficiaries.length > 0
  ? beneficiaries.map(b => `- To ${b.name || '[NAME]'}: ${b.share || 0}%${b.condition ? ` (${b.condition})` : ''}`).join('\n')
  : residuaryClause || '[SPECIFY DISTRIBUTION OF REMAINING ESTATE]'}`,

      guardianship: guardianship.minorChildren ? `
ARTICLE ${specificBequests.length > 0 ? 'VI' : 'V'} - GUARDIANSHIP
If any of my children are minors at the time of my death, I appoint ${guardianship.guardian || '[GUARDIAN NAME]'} as guardian of their persons and property.${guardianship.alternateGuardian ? ` If this person is unable or unwilling to serve, I appoint ${guardianship.alternateGuardian} as alternate guardian.` : ''}` : '',

      digitalAssets: digitalAssets.includeClause ? `
ARTICLE - DIGITAL ASSETS
I authorize my Executor to access, manage, and distribute my digital assets, including but not limited to:
- Online accounts and email
- Social media accounts
- Cryptocurrency and digital wallets
- Digital files and cloud storage
- Domain names and websites

${digitalAssets.instructions || 'My digital asset inventory and access credentials are stored [SPECIFY LOCATION].'}` : '',

      miscellaneous: `
ARTICLE - GENERAL PROVISIONS
(a) If any beneficiary and I should die simultaneously or under circumstances that make it difficult to determine who died first, I shall be deemed to have survived that beneficiary.
(b) If any provision of this Will is held invalid, the remaining provisions shall remain in effect.
(c) This Will shall be governed by the laws of ${jx.includes('us-') ? jx.replace('us-', '').toUpperCase() : jx.toUpperCase()}.`,

      execution: `
IN WITNESS WHEREOF, I have signed this Will on this _____ day of _____________, 20___.


____________________________________
${testator.name || '[TESTATOR NAME]'}, Testator


ATTESTATION CLAUSE (${witnessReqs.witnesses} Witnesses Required)

We, the undersigned witnesses, each declare that the person who signed this Will, or asked another to sign for them, did so in our presence, and that we believe the Testator to be of sound mind.

Witness 1:
Signature: ______________________ Date: __________
Printed Name: ______________________
Address: ______________________

${witnessReqs.witnesses >= 2 ? `Witness 2:
Signature: ______________________ Date: __________
Printed Name: ______________________
Address: ______________________` : ''}

${witnessReqs.notary === 'required' || witnessReqs.notary === 'recommended' ? `
NOTARIZATION (${witnessReqs.notary === 'required' ? 'Required' : 'Recommended'} in ${jx})
State/Province of ______________
County/District of ______________

Subscribed and sworn before me this _____ day of _____________, 20___.

____________________________________
Notary Public
My commission expires: ______________` : ''}`
    };

    // Combine sections into full document
    const fullDraft = Object.values(draftSections)
      .filter(section => section)
      .join('\n');

    return {
      documentId,
      documentType: 'will',
      jurisdiction: jx,
      status: 'draft',
      witnessRequirements: witnessReqs,
      draftContent: fullDraft,
      sections: Object.keys(draftSections).filter(k => draftSections[k]),
      requiredInfo: [
        !testator.name && 'Full legal name',
        !testator.address && 'Current address',
        !executor.name && 'Executor name and contact',
        beneficiaries.length === 0 && 'Beneficiary details'
      ].filter(Boolean),
      completeness: {
        testatorInfo: testator.name ? 'complete' : 'missing',
        executorInfo: executor.name ? 'complete' : 'missing',
        beneficiaries: beneficiaries.length > 0 ? 'complete' : 'missing',
        percentComplete: Math.round(
          ((testator.name ? 1 : 0) + (executor.name ? 1 : 0) + (beneficiaries.length > 0 ? 1 : 0)) / 3 * 100
        )
      },
      nextSteps: [
        'Review and complete all [BRACKETED] sections',
        'Review draft with estate attorney',
        `Sign in presence of ${witnessReqs.witnesses} witness(es)`,
        witnessReqs.notary !== 'not required' && `${witnessReqs.notary === 'required' ? 'Must' : 'Consider'} notarize`,
        'Store securely and inform executor of location'
      ].filter(Boolean),
      warnings: [
        beneficiaries.reduce((sum, b) => sum + (b.share || 0), 0) !== 100 && beneficiaries.length > 0
          ? 'Beneficiary shares do not total 100%'
          : null,
        jx.includes('france') || jx.includes('germany')
          ? 'Civil law jurisdiction: Forced heirship rules may limit testamentary freedom'
          : null
      ].filter(Boolean),
      previewUrl: `https://heir.es/documents/${documentId}/preview`
    };
  },

  /**
   * Generate living trust with draft content
   */
  'legal_create_living_trust': async (params, lead) => {
    const {
      jurisdiction,
      trustType = 'revocable',
      trustName,
      grantor = {},
      trustee = {},
      successorTrustee = {},
      beneficiaries = [],
      assets = [],
      distributionTerms = {},
      spendthriftClause = true,
      incapacityProvisions = true
    } = params;

    const documentId = `trust_draft_${Date.now()}`;
    const jx = jurisdiction || lead?.jurisdiction || 'us-generic';

    // Build trust agreement content
    const draftSections = {
      heading: `${trustType.toUpperCase()} LIVING TRUST AGREEMENT

THE ${(trustName || `${grantor.name || '[GRANTOR]'} FAMILY TRUST`).toUpperCase()}

Effective Date: _______________`,

      article1: `
ARTICLE I - CREATION OF TRUST

I, ${grantor.name || '[GRANTOR FULL LEGAL NAME]'}, of ${grantor.address || '[ADDRESS]'}, as Grantor, hereby create this ${trustType} living trust and transfer to the Trustee the property described in Schedule A, to be held, administered, and distributed according to the terms of this Agreement.

This Trust shall be known as the "${trustName || `${grantor.name || '[GRANTOR]'} Living Trust`}".`,

      article2: `
ARTICLE II - TRUST PROPERTY

The Trustee shall hold, manage, and distribute the following categories of property:

SCHEDULE A - INITIAL TRUST PROPERTY
${assets.length > 0
  ? assets.map((a, i) => `${i + 1}. ${a.description || a.type || '[ASSET DESCRIPTION]'}${a.value ? ` (Est. value: $${a.value.toLocaleString()})` : ''}`).join('\n')
  : '[LIST ASSETS TO BE TRANSFERRED TO TRUST]\n- Real property\n- Bank accounts\n- Investment accounts\n- Personal property'}

Additional property may be added to this Trust at any time by the Grantor or any other person.`,

      article3: `
ARTICLE III - TRUSTEE APPOINTMENT

A. Initial Trustee: ${trustee.name || '[TRUSTEE NAME]'}
   ${trustee.name === grantor.name ? '(Grantor serving as own Trustee)' : ''}

B. Successor Trustee: ${successorTrustee.name || '[SUCCESSOR TRUSTEE NAME]'}
   The Successor Trustee shall serve if the initial Trustee is unable or unwilling to serve${trustType === 'revocable' && trustee.name === grantor.name ? ', including upon the Grantor\'s incapacity or death' : ''}.

C. Trustee Powers: The Trustee shall have all powers granted by law, including but not limited to:
   - Invest and reinvest trust assets
   - Buy, sell, and manage real property
   - Distribute income and principal
   - Employ advisors and agents
   - Make tax elections`,

      article4: trustType === 'revocable' ? `
ARTICLE IV - REVOCABILITY AND AMENDMENT

During the Grantor's lifetime and while competent:
A. The Grantor reserves the right to revoke this Trust in whole or in part.
B. The Grantor may amend any provision of this Trust.
C. The Grantor may add or remove assets from the Trust.
D. The Grantor may change beneficiaries and distribution terms.

Any revocation or amendment must be in writing and signed by the Grantor.` : `
ARTICLE IV - IRREVOCABILITY

This Trust is IRREVOCABLE. The Grantor has permanently relinquished all rights to:
- Revoke or terminate this Trust
- Amend the terms of this Trust
- Reclaim assets transferred to this Trust

This irrevocability is intentional and the Grantor understands its consequences.`,

      article5: incapacityProvisions ? `
ARTICLE V - INCAPACITY PROVISIONS

If the Grantor becomes incapacitated (as determined by ${grantor.incapacityMethod || 'two licensed physicians'}):

A. The Successor Trustee shall assume management of all Trust assets.
B. The Trustee shall use Trust assets to provide for the Grantor's care, comfort, and welfare.
C. The Trustee may pay the Grantor's bills, taxes, and other obligations.
D. The Trustee shall maintain the Grantor's standard of living to the extent possible.
E. Upon the Grantor's recovery, the Grantor shall resume control as Trustee.` : '',

      article6: `
ARTICLE VI - DISTRIBUTION PROVISIONS

A. During Grantor's Lifetime:
   ${distributionTerms.duringLife || 'The Grantor shall receive all income and may receive principal as needed.'}

B. Upon Grantor's Death, distribute as follows:
${beneficiaries.length > 0
  ? beneficiaries.map((b, i) => `   ${i + 1}. To ${b.name || '[BENEFICIARY]'}: ${b.share || 0}%${b.conditions ? `\n      Conditions: ${b.conditions}` : ''}`).join('\n')
  : '   [SPECIFY BENEFICIARIES AND SHARES]'}

C. Contingent Beneficiaries:
   ${distributionTerms.contingent || 'If any primary beneficiary predeceases the Grantor, their share shall pass to their living descendants, per stirpes.'}`,

      article7: spendthriftClause ? `
ARTICLE VII - SPENDTHRIFT PROVISIONS

No beneficiary may assign, transfer, or encumber their interest in the Trust.
No creditor of any beneficiary may reach the Trust assets or income before actual distribution to the beneficiary.
This spendthrift protection applies to the fullest extent permitted by law.` : '',

      article8: `
ARTICLE VIII - TRUST ADMINISTRATION

A. The Trustee shall keep accurate records and provide annual accountings to beneficiaries.
B. The Trustee may be compensated as follows: ${trustee.compensation || 'Reasonable compensation as permitted by law'}.
C. The Trustee shall not be personally liable for good-faith actions.
D. This Trust shall be governed by the laws of ${jx.includes('us-') ? jx.replace('us-', '').toUpperCase() : jx.toUpperCase()}.`,

      execution: `
IN WITNESS WHEREOF, the Grantor and Trustee have executed this Trust Agreement.

GRANTOR:
____________________________________  Date: ______________
${grantor.name || '[GRANTOR NAME]'}

TRUSTEE (if different from Grantor):
____________________________________  Date: ______________
${trustee.name || '[TRUSTEE NAME]'}

NOTARIZATION
State/Province of ______________
County/District of ______________

Acknowledged before me this _____ day of _____________, 20___.

____________________________________
Notary Public`
    };

    const fullDraft = Object.values(draftSections)
      .filter(section => section)
      .join('\n');

    return {
      documentId,
      documentType: 'living_trust',
      trustType,
      jurisdiction: jx,
      status: 'draft',
      draftContent: fullDraft,
      benefits: [
        'Avoid probate - assets transfer immediately',
        'Privacy - not public record unlike wills',
        trustType === 'revocable' && 'Flexibility to modify during lifetime',
        'Smooth asset transfer to beneficiaries',
        incapacityProvisions && 'Built-in incapacity management',
        spendthriftClause && 'Creditor protection for beneficiaries'
      ].filter(Boolean),
      requiredActions: [
        'Fund the trust (retitle assets)',
        'Update beneficiary designations on retirement accounts',
        'Execute pour-over will for assets outside trust',
        'Review and update annually'
      ],
      completeness: {
        grantorInfo: grantor.name ? 'complete' : 'missing',
        trusteeInfo: trustee.name ? 'complete' : 'missing',
        beneficiaries: beneficiaries.length > 0 ? 'complete' : 'missing',
        assets: assets.length > 0 ? 'listed' : 'not yet listed',
        percentComplete: Math.round(
          ((grantor.name ? 1 : 0) + (trustee.name ? 1 : 0) + (beneficiaries.length > 0 ? 1 : 0) + (assets.length > 0 ? 1 : 0)) / 4 * 100
        )
      },
      warnings: [
        beneficiaries.reduce((sum, b) => sum + (b.share || 0), 0) !== 100 && beneficiaries.length > 0
          ? 'Beneficiary shares do not total 100%'
          : null,
        assets.length === 0 ? 'Trust must be funded to be effective' : null
      ].filter(Boolean),
      previewUrl: `https://heir.es/documents/${documentId}/preview`
    };
  },

  /**
   * Generate power of attorney with draft content
   */
  'legal_create_power_of_attorney': async (params, lead) => {
    const {
      jurisdiction,
      poaType = 'durable',
      principal = {},
      agent = {},
      alternateAgent = {},
      powers = [],
      limitations = [],
      effectiveDate = 'immediately',
      medicalPoa = false
    } = params;

    const documentId = `poa_draft_${Date.now()}`;
    const jx = jurisdiction || lead?.jurisdiction || 'us-generic';

    // Default powers if none specified
    const defaultPowers = [
      'Real estate transactions',
      'Banking and financial matters',
      'Business operations',
      'Insurance and annuities',
      'Estate and trust matters',
      'Claims and litigation',
      'Tax matters',
      'Government benefits'
    ];

    const grantedPowers = powers.length > 0 ? powers : defaultPowers;

    const draftSections = {
      heading: `${poaType.toUpperCase()} POWER OF ATTORNEY${medicalPoa ? ' FOR HEALTH CARE' : ''}

${poaType === 'durable' ? 'This Power of Attorney shall not be affected by the subsequent disability or incapacity of the Principal.' : ''}
${poaType === 'springing' ? 'This Power of Attorney becomes effective only upon the incapacity of the Principal.' : ''}
${poaType === 'limited' ? 'This Power of Attorney is limited in scope and/or duration as specified herein.' : ''}`,

      article1: `
ARTICLE I - DESIGNATION OF AGENT

I, ${principal.name || '[PRINCIPAL FULL LEGAL NAME]'}, of ${principal.address || '[ADDRESS]'}, as Principal, hereby appoint:

PRIMARY AGENT:
Name: ${agent.name || '[AGENT NAME]'}
Address: ${agent.address || '[AGENT ADDRESS]'}
Phone: ${agent.phone || '[AGENT PHONE]'}
Relationship: ${agent.relationship || '[RELATIONSHIP]'}

${alternateAgent.name ? `ALTERNATE AGENT (if Primary Agent unable or unwilling to serve):
Name: ${alternateAgent.name}
Address: ${alternateAgent.address || '[ADDRESS]'}
Phone: ${alternateAgent.phone || '[PHONE]'}` : ''}`,

      article2: `
ARTICLE II - GRANT OF AUTHORITY

I grant my Agent full power and authority to act on my behalf in all matters, including but not limited to:

${grantedPowers.map((p, i) => `${i + 1}. ${p}`).join('\n')}

${medicalPoa ? `
HEALTH CARE POWERS (if applicable):
- Consent to or refuse medical treatment
- Access medical records
- Choose healthcare providers
- Make end-of-life decisions
- Authorize organ donation` : ''}`,

      article3: limitations.length > 0 ? `
ARTICLE III - LIMITATIONS

My Agent shall NOT have authority to:
${limitations.map((l, i) => `${i + 1}. ${l}`).join('\n')}` : '',

      article4: `
ARTICLE IV - EFFECTIVE DATE AND DURATION

${effectiveDate === 'immediately'
  ? 'This Power of Attorney is effective immediately upon execution.'
  : effectiveDate === 'incapacity'
    ? `This Power of Attorney becomes effective only upon my incapacity, as certified by ${principal.incapacityMethod || 'my attending physician'}.`
    : `This Power of Attorney becomes effective on ${effectiveDate}.`}

${poaType === 'durable'
  ? 'This Power of Attorney shall remain in effect until I revoke it or until my death.'
  : poaType === 'limited'
    ? 'This Power of Attorney expires on [EXPIRATION DATE] or upon completion of the specified purpose.'
    : 'This Power of Attorney shall continue until revoked or until my death.'}`,

      article5: `
ARTICLE V - THIRD PARTY RELIANCE

Third parties may rely on this Power of Attorney. Any third party who acts in good faith reliance on this document shall be held harmless.

I agree to indemnify any third party for claims arising from their reliance on this Power of Attorney.`,

      article6: `
ARTICLE VI - AGENT'S DUTIES

My Agent shall:
- Act in my best interests
- Keep my assets separate from their own
- Keep records of all transactions
- Act within the scope of authority granted
- Avoid conflicts of interest`,

      article7: `
ARTICLE VII - COMPENSATION AND REIMBURSEMENT

${agent.compensation
  ? `My Agent shall be compensated as follows: ${agent.compensation}`
  : 'My Agent shall serve without compensation but shall be reimbursed for reasonable expenses incurred.'}`,

      article8: `
ARTICLE VIII - REVOCATION

I reserve the right to revoke this Power of Attorney at any time by:
- Providing written notice to my Agent
- Executing a new Power of Attorney
- Physically destroying this document

This Power of Attorney shall be governed by the laws of ${jx.includes('us-') ? jx.replace('us-', '').toUpperCase() : jx.toUpperCase()}.`,

      execution: `
EXECUTION

I have read this document and understand its contents. I am signing this Power of Attorney voluntarily.

PRINCIPAL:
____________________________________  Date: ______________
${principal.name || '[PRINCIPAL NAME]'}

ACCEPTANCE BY AGENT:
I accept this appointment and agree to act in the Principal's best interests.

____________________________________  Date: ______________
${agent.name || '[AGENT NAME]'}

WITNESSES:

Witness 1:
____________________________________  Date: ______________
Printed Name: ______________________
Address: ______________________

Witness 2:
____________________________________  Date: ______________
Printed Name: ______________________
Address: ______________________

NOTARIZATION
State/Province of ______________
County/District of ______________

Subscribed and sworn before me this _____ day of _____________, 20___.

____________________________________
Notary Public
My commission expires: ______________`
    };

    const fullDraft = Object.values(draftSections)
      .filter(section => section)
      .join('\n');

    return {
      documentId,
      documentType: 'power_of_attorney',
      poaType,
      medicalPoa,
      jurisdiction: jx,
      status: 'draft',
      draftContent: fullDraft,
      typeExplanation: {
        durable: 'Remains effective even if you become incapacitated. Most common type.',
        springing: 'Only takes effect upon your incapacity. Requires incapacity certification.',
        limited: 'Specific purpose and/or time-limited. Use for single transactions.',
        general: 'Broad powers but typically ends upon incapacity unless made durable.'
      }[poaType],
      powersGranted: grantedPowers,
      completeness: {
        principalInfo: principal.name ? 'complete' : 'missing',
        agentInfo: agent.name ? 'complete' : 'missing',
        percentComplete: Math.round(
          ((principal.name ? 1 : 0) + (agent.name ? 1 : 0)) / 2 * 100
        )
      },
      nextSteps: [
        'Review and complete all [BRACKETED] sections',
        'Have principal sign in presence of witnesses',
        'Notarize (recommended for all, required for real estate)',
        'Provide copies to agent and relevant institutions',
        'Store original in safe place'
      ],
      warnings: [
        poaType === 'durable' && !alternateAgent.name
          ? 'Consider naming an alternate agent'
          : null,
        medicalPoa
          ? 'Healthcare POA should be accompanied by living will/advance directive'
          : null
      ].filter(Boolean),
      previewUrl: `https://heir.es/documents/${documentId}/preview`
    };
  },

  /**
   * Generate smart contract
   */
  'heir_generate_contract': async (params, lead) => {
    const { framework, chain = 'polygon', owner, beneficiaries, deadManSwitch } = params;
    
    // In production, call contract generation API
    const contractId = `contract_draft_${Date.now()}`;
    
    return {
      contractId,
      chain,
      framework: framework || lead?.framework || 'common-law',
      status: 'draft',
      estimatedGas: chain === 'polygon' ? '~$5-10' : '~$50-100',
      features: [
        'Dead man\'s switch activation',
        'Multi-beneficiary distribution',
        'On-chain inheritance execution',
        'No intermediaries needed'
      ],
      nextSteps: [
        'Review contract parameters',
        'Connect wallet',
        'Fund deployment gas',
        'Deploy to blockchain'
      ],
      deployUrl: `https://heir.es/contracts/${contractId}/deploy`
    };
  },

  /**
   * Estimate gas for contract deployment
   */
  'heir_estimate_gas': async (params) => {
    const { chain = 'polygon', contractType = 'inheritance_vault', beneficiaryCount = 5 } = params;
    
    // Rough gas estimates
    const gasEstimates = {
      ethereum: { low: 80, average: 120, high: 200 },
      polygon: { low: 3, average: 8, high: 15 },
      base: { low: 5, average: 12, high: 25 },
      arbitrum: { low: 8, average: 15, high: 30 },
    };
    
    const estimate = gasEstimates[chain] || gasEstimates.polygon;
    const multiplier = 1 + (beneficiaryCount - 1) * 0.1; // More beneficiaries = more gas
    
    return {
      chain,
      contractType,
      beneficiaryCount,
      estimates: {
        low: `$${(estimate.low * multiplier).toFixed(2)}`,
        average: `$${(estimate.average * multiplier).toFixed(2)}`,
        high: `$${(estimate.high * multiplier).toFixed(2)}`
      },
      note: 'Gas prices fluctuate. Actual cost may vary.'
    };
  },

  /**
   * Create Stripe checkout session
   */
  'stripe_create_checkout': async (params, lead) => {
    if (!stripe) {
      return { error: 'Stripe not configured', checkoutUrl: null };
    }
    
    const { planId } = params;
    const APP_URL = process.env.APP_URL || 'https://heir.es';
    
    try {
      const session = await stripe.checkout.sessions.create({
        customer_email: lead?.email,
        line_items: [{ price: planId, quantity: 1 }],
        mode: 'subscription',
        success_url: `${APP_URL}/welcome?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${APP_URL}/pricing`,
        metadata: lead ? { leadId: lead._id.toString() } : {}
      });
      
      return {
        checkoutUrl: session.url,
        sessionId: session.id,
        expiresAt: new Date(session.expires_at * 1000).toISOString()
      };
    } catch (error) {
      logger.error('Stripe checkout creation failed', { error: error.message });
      return { error: error.message, checkoutUrl: null };
    }
  },

  /**
   * Analyze 83(b) election eligibility
   */
  'tax_prepare_83b_election': async (params) => {
    const { stockDetails } = params;
    
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + 30);
    
    return {
      eligible: true,
      deadline: deadline.toISOString().split('T')[0],
      taxableAmount: stockDetails ? 
        (stockDetails.numberOfShares * (stockDetails.fairMarketValue - stockDetails.purchasePrice)) : 
        'Requires stock details',
      benefits: [
        'Lock in lower tax basis now',
        'Future appreciation taxed as capital gains',
        'Avoid ordinary income on vesting'
      ],
      risks: [
        'No refund if you leave before vesting',
        'Must file within 30 days of grant',
        'Requires payment of tax now'
      ],
      note: 'This is for informational purposes. Consult a tax professional.'
    };
  },

  /**
   * Analyze QSBS eligibility
   */
  'tax_analyze_qsbs': async (params) => {
    const { company, shareholder, saleDetails } = params;

    // Check basic eligibility
    const holdingPeriod = shareholder?.acquisitionDate
      ? (new Date() - new Date(shareholder.acquisitionDate)) / (1000 * 60 * 60 * 24 * 365)
      : 0;

    const meetsHoldingPeriod = holdingPeriod >= 5;
    const underAssetLimit = !company?.grossAssets || company.grossAssets <= 50000000;

    return {
      eligible: meetsHoldingPeriod && underAssetLimit,
      holdingPeriodYears: holdingPeriod.toFixed(1),
      meetsHoldingPeriod,
      underAssetLimit,
      potentialExclusion: meetsHoldingPeriod && underAssetLimit ?
        Math.min(10000000, (saleDetails?.estimatedSalePrice || 0) - (shareholder?.investment || 0)) : 0,
      requirements: [
        'C corporation stock',
        'Original issue acquisition',
        'Gross assets under $50M at issuance',
        '5+ year holding period',
        'Active business requirement'
      ],
      note: 'QSBS rules are complex. Consult a tax attorney for verification.'
    };
  },

  /**
   * Search jurisdictions by criteria
   */
  'heir_search_jurisdictions': async (params) => {
    const { legalSystem, hasForcedHeirship, region, taxTreaty } = params;

    // Jurisdiction database (simplified - in production, query database)
    const jurisdictions = [
      { code: 'us-ca', name: 'California, USA', legalSystem: 'common', hasForcedHeirship: false, region: 'north-america' },
      { code: 'us-ny', name: 'New York, USA', legalSystem: 'common', hasForcedHeirship: false, region: 'north-america' },
      { code: 'us-tx', name: 'Texas, USA', legalSystem: 'common', hasForcedHeirship: false, region: 'north-america' },
      { code: 'uk', name: 'United Kingdom', legalSystem: 'common', hasForcedHeirship: false, region: 'europe' },
      { code: 'france', name: 'France', legalSystem: 'civil', hasForcedHeirship: true, region: 'europe' },
      { code: 'germany', name: 'Germany', legalSystem: 'civil', hasForcedHeirship: true, region: 'europe' },
      { code: 'spain', name: 'Spain', legalSystem: 'civil', hasForcedHeirship: true, region: 'europe' },
      { code: 'italy', name: 'Italy', legalSystem: 'civil', hasForcedHeirship: true, region: 'europe' },
      { code: 'switzerland', name: 'Switzerland', legalSystem: 'civil', hasForcedHeirship: true, region: 'europe' },
      { code: 'uae', name: 'United Arab Emirates', legalSystem: 'islamic', hasForcedHeirship: true, region: 'middle-east' },
      { code: 'saudi', name: 'Saudi Arabia', legalSystem: 'islamic', hasForcedHeirship: true, region: 'middle-east' },
      { code: 'india', name: 'India', legalSystem: 'mixed', hasForcedHeirship: false, region: 'asia' },
      { code: 'japan', name: 'Japan', legalSystem: 'civil', hasForcedHeirship: true, region: 'asia' },
      { code: 'singapore', name: 'Singapore', legalSystem: 'common', hasForcedHeirship: false, region: 'asia' },
      { code: 'australia', name: 'Australia', legalSystem: 'common', hasForcedHeirship: false, region: 'oceania' },
    ];

    let results = jurisdictions;

    if (legalSystem) {
      results = results.filter(j => j.legalSystem === legalSystem);
    }
    if (hasForcedHeirship !== undefined) {
      results = results.filter(j => j.hasForcedHeirship === hasForcedHeirship);
    }
    if (region) {
      results = results.filter(j => j.region === region);
    }

    return {
      query: { legalSystem, hasForcedHeirship, region, taxTreaty },
      results,
      count: results.length,
      note: 'Search results are illustrative. Verify with local legal counsel.'
    };
  },

  /**
   * Compare legal frameworks
   */
  'heir_compare_frameworks': async (params) => {
    const { frameworks = [] } = params;

    const frameworkData = {
      'common-law': {
        name: 'Common Law',
        testamentaryFreedom: 'High - testator has broad discretion',
        forcedHeirship: 'No - except spousal elective share in some US states',
        probateRequired: 'Yes - unless assets in trust',
        examples: ['USA', 'UK', 'Australia', 'Canada', 'Singapore'],
        pros: ['Maximum flexibility', 'Trust-friendly', 'Can disinherit children'],
        cons: ['Probate can be costly', 'More litigation potential', 'Complex trust planning needed']
      },
      'civil-law': {
        name: 'Civil Law (Napoleonic)',
        testamentaryFreedom: 'Limited - reserved portions for heirs',
        forcedHeirship: 'Yes - typically 50-75% reserved for children',
        probateRequired: 'Varies - often notarial process',
        examples: ['France', 'Germany', 'Spain', 'Italy', 'Japan'],
        pros: ['Family protection', 'Predictable distribution', 'Less litigation'],
        cons: ['Cannot disinherit children', 'Limited planning flexibility', 'Complex international estates']
      },
      'islamic': {
        name: 'Islamic Law (Sharia/Faraid)',
        testamentaryFreedom: 'Very limited - only 1/3 by will (wasiyyah)',
        forcedHeirship: 'Yes - Quranic fixed shares for all heirs',
        probateRequired: 'Sharia court certification often required',
        examples: ['Saudi Arabia', 'UAE', 'Malaysia', 'Pakistan'],
        pros: ['Clear divine rules', 'Extended family included', 'Fair to all heirs'],
        cons: ['Gender-based differences', 'Limited charitable giving', 'Complex multi-jurisdiction issues']
      },
      'jewish': {
        name: 'Jewish Law (Halacha)',
        testamentaryFreedom: 'Moderate - can use gifts and trusts',
        forcedHeirship: 'Yes - firstborn double portion, daughters limited',
        probateRequired: 'Beit Din certification may be sought',
        examples: ['Israel (personal status)', 'Diaspora communities'],
        pros: ['Family continuity', 'Charitable tradition', 'Dual compliance possible'],
        cons: ['Gender considerations', 'Requires planning for daughters', 'Civil law overlay needed']
      },
      'hindu': {
        name: 'Hindu Law',
        testamentaryFreedom: 'Varies by property type',
        forcedHeirship: 'Yes - for ancestral/HUF property',
        probateRequired: 'Court order for certain properties',
        examples: ['India (for Hindus)', 'Nepal', 'Diaspora'],
        pros: ['Joint family protection', 'Clear succession rules', 'Modern reforms'],
        cons: ['Complex HUF rules', 'Mitakshara vs Dayabhaga schools', 'Partition complications']
      }
    };

    const comparison = {};
    for (const framework of frameworks) {
      if (frameworkData[framework]) {
        comparison[framework] = frameworkData[framework];
      }
    }

    return {
      frameworks: frameworks,
      comparison,
      crossBorderConsiderations: [
        'Domicile at death determines applicable law for movables',
        'Location determines law for immovables (real estate)',
        'EU succession regulation allows choice of law for EU citizens',
        'Tax treaties may affect double taxation',
        'Forced heirship claims may be enforced across borders'
      ],
      note: 'This comparison is for educational purposes. Consult local attorneys for specific advice.'
    };
  },

  /**
   * Calculate estate tax
   */
  'heir_calculate_estate_tax': async (params) => {
    const { grossEstate, maritalDeduction = 0, charitableDeduction = 0, year = 2024 } = params;

    // US Federal estate tax exemption and rates (2024)
    const exemption = year >= 2024 ? 13610000 : 12920000; // 2024: $13.61M, 2023: $12.92M
    const topRate = 0.40;

    const adjustedEstate = grossEstate - maritalDeduction - charitableDeduction;
    const taxableEstate = Math.max(0, adjustedEstate - exemption);

    // Simplified tax calculation (actual brackets are more complex)
    let estateTax = 0;
    if (taxableEstate > 0) {
      estateTax = taxableEstate * topRate;
    }

    return {
      grossEstate,
      deductions: {
        marital: maritalDeduction,
        charitable: charitableDeduction,
        total: maritalDeduction + charitableDeduction
      },
      adjustedGrossEstate: adjustedEstate,
      exemption,
      taxableEstate,
      estimatedTax: estateTax,
      effectiveRate: grossEstate > 0 ? ((estateTax / grossEstate) * 100).toFixed(2) + '%' : '0%',
      strategies: taxableEstate > 0 ? [
        'Consider spousal lifetime access trust (SLAT)',
        'Maximize annual gift exclusions ($18,000/person/year)',
        'Charitable remainder trusts for appreciated assets',
        'Life insurance in ILIT for liquidity',
        'Grantor retained annuity trusts (GRATs)'
      ] : ['Estate is under exemption - focus on income tax planning'],
      note: 'State estate/inheritance taxes may also apply. Consult a tax professional.'
    };
  },

  /**
   * Create healthcare directive
   */
  'legal_create_healthcare_directive': async (params, lead) => {
    const { jurisdiction, principal, healthcareProxy, livingWillPreferences } = params;

    const documentId = `hcd_draft_${Date.now()}`;

    return {
      documentId,
      documentType: 'healthcare_directive',
      jurisdiction: jurisdiction || lead?.jurisdiction,
      status: 'draft',
      components: [
        'Healthcare Power of Attorney - designates decision maker',
        'Living Will - specifies end-of-life wishes',
        'HIPAA Authorization - allows access to medical records',
        'Organ Donation preferences'
      ],
      keyDecisions: [
        'Life-sustaining treatment preferences',
        'Artificial nutrition and hydration',
        'Pain management priorities',
        'Organ/tissue donation',
        'Religious/spiritual considerations'
      ],
      nextSteps: [
        'Discuss wishes with healthcare proxy',
        'Review with physician if desired',
        'Sign with witnesses (notarization in some states)',
        'Provide copies to doctors and proxy',
        'Register with state if available'
      ],
      previewUrl: `https://heir.es/documents/${documentId}/preview`
    };
  },

  /**
   * Validate estate plan
   */
  'heir_validate_plan': async (params) => {
    const { jurisdiction, framework, beneficiaries = [], assets = [], documents = [] } = params;

    const issues = [];
    const warnings = [];
    const suggestions = [];

    // Check for basic documents
    if (!documents.includes('will') && !documents.includes('trust')) {
      issues.push('No will or trust in place - assets may go through intestate succession');
    }
    if (!documents.includes('healthcare_directive')) {
      warnings.push('No healthcare directive - medical decisions may be delayed in emergency');
    }
    if (!documents.includes('power_of_attorney')) {
      warnings.push('No power of attorney - financial management may require court intervention');
    }

    // Check beneficiary designations
    const totalShares = beneficiaries.reduce((sum, b) => sum + (b.share || 0), 0);
    if (beneficiaries.length > 0 && Math.abs(totalShares - 100) > 0.01) {
      issues.push(`Beneficiary shares total ${totalShares}%, not 100%`);
    }

    // Framework-specific validation
    if (framework === 'islamic') {
      const hasWasiyyah = beneficiaries.some(b => b.type === 'wasiyyah');
      const wasiyyahTotal = beneficiaries.filter(b => b.type === 'wasiyyah').reduce((sum, b) => sum + b.share, 0);
      if (wasiyyahTotal > 33.33) {
        issues.push('Wasiyyah (bequest) exceeds 1/3 limit under Islamic law');
      }
      suggestions.push('Consider Faraid calculator for precise share distribution');
    }

    if (framework === 'civil-law') {
      const childBeneficiaries = beneficiaries.filter(b => b.relationship === 'child');
      if (childBeneficiaries.length > 0) {
        suggestions.push('Verify reserved portion (réserve héréditaire) is satisfied');
      }
    }

    // Asset-specific suggestions
    const digitalAssets = assets.filter(a => a.type === 'crypto' || a.type === 'nft');
    if (digitalAssets.length > 0) {
      suggestions.push('Consider secure key custody and recovery instructions for digital assets');
      suggestions.push('Smart contract inheritance vault recommended for crypto assets');
    }

    const realEstate = assets.filter(a => a.type === 'real_estate');
    if (realEstate.some(r => r.jurisdiction !== jurisdiction)) {
      warnings.push('Cross-border real estate may require separate local planning');
    }

    return {
      valid: issues.length === 0,
      issues,
      warnings,
      suggestions,
      completeness: {
        documents: documents.length,
        beneficiaries: beneficiaries.length,
        assets: assets.length,
        score: Math.min(100, (documents.length * 20) + (beneficiaries.length > 0 ? 20 : 0) + (assets.length > 0 ? 20 : 0))
      },
      note: 'This is an automated validation. Review with qualified estate planning attorney.'
    };
  },

  /**
   * Suggest estate plan optimizations
   */
  'heir_suggest_optimizations': async (params) => {
    const { jurisdiction, estateValue, currentStructure, goals = [] } = params;

    const suggestions = [];

    // Value-based suggestions
    if (estateValue > 13000000) {
      suggestions.push({
        priority: 'high',
        category: 'tax',
        title: 'Estate Tax Planning Required',
        description: 'Estate exceeds federal exemption. Consider gifting strategies, trusts, and life insurance.',
        tools: ['SLAT', 'GRAT', 'ILIT', 'Charitable trusts']
      });
    }

    if (estateValue > 5000000) {
      suggestions.push({
        priority: 'medium',
        category: 'asset_protection',
        title: 'Asset Protection Trusts',
        description: 'Consider domestic asset protection trust (DAPT) or offshore trust for creditor protection.',
        tools: ['Nevada DAPT', 'Delaware DAPT', 'Cook Islands Trust']
      });
    }

    // Structure-based suggestions
    if (currentStructure === 'simple_will') {
      suggestions.push({
        priority: 'medium',
        category: 'probate',
        title: 'Revocable Living Trust',
        description: 'Avoid probate, maintain privacy, and ensure smooth asset transfer.',
        benefits: ['No probate', 'Privacy', 'Incapacity planning', 'Quick distribution']
      });
    }

    // Goal-based suggestions
    if (goals.includes('charity')) {
      suggestions.push({
        priority: 'medium',
        category: 'charitable',
        title: 'Charitable Planning',
        description: 'Maximize charitable impact while reducing estate and income taxes.',
        tools: ['Donor-advised fund', 'Charitable remainder trust', 'Private foundation']
      });
    }

    if (goals.includes('business_succession')) {
      suggestions.push({
        priority: 'high',
        category: 'business',
        title: 'Business Succession Planning',
        description: 'Ensure smooth business transition while minimizing taxes.',
        tools: ['Buy-sell agreement', 'Family LLC', 'Installment sale to IDIT']
      });
    }

    if (goals.includes('special_needs')) {
      suggestions.push({
        priority: 'high',
        category: 'special_needs',
        title: 'Special Needs Trust',
        description: 'Provide for disabled beneficiary without affecting government benefits.',
        tools: ['Third-party SNT', 'ABLE account', 'Pooled trust']
      });
    }

    // Always suggest
    suggestions.push({
      priority: 'low',
      category: 'digital',
      title: 'Digital Asset Planning',
      description: 'Document digital accounts, passwords, and cryptocurrency holdings.',
      tools: ['Digital asset inventory', 'Smart contract vault', 'Secure password manager']
    });

    return {
      estateValue,
      currentStructure,
      goals,
      suggestions: suggestions.sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }),
      note: 'Suggestions are general guidance. Implement with qualified professionals.'
    };
  },

  /**
   * Analyze conflicts in multi-jurisdiction estates
   */
  'heir_analyze_conflicts': async (params) => {
    const { jurisdictions = [], assetLocations = [] } = params;

    const conflicts = [];
    const considerations = [];

    // Check for forced heirship conflicts
    const civilLawJurisdictions = ['france', 'germany', 'spain', 'italy', 'switzerland', 'japan'];
    const hasCivilLaw = jurisdictions.some(j => civilLawJurisdictions.includes(j.toLowerCase()));
    const hasCommonLaw = jurisdictions.some(j => ['us', 'uk', 'australia', 'canada'].some(c => j.toLowerCase().includes(c)));

    if (hasCivilLaw && hasCommonLaw) {
      conflicts.push({
        type: 'forced_heirship',
        severity: 'high',
        description: 'Civil law forced heirship may conflict with common law testamentary freedom',
        resolution: 'Consider EU Succession Regulation choice of law, or separate plans per jurisdiction'
      });
    }

    // Check for Islamic law involvement
    const hasIslamicLaw = jurisdictions.some(j => ['uae', 'saudi', 'qatar', 'kuwait', 'pakistan'].some(c => j.toLowerCase().includes(c)));
    if (hasIslamicLaw && (hasCivilLaw || hasCommonLaw)) {
      conflicts.push({
        type: 'religious_law',
        severity: 'high',
        description: 'Islamic inheritance rules may apply to Muslim decedents regardless of will',
        resolution: 'Non-Muslim expats in UAE can opt for home country law; verify local requirements'
      });
    }

    // Real estate in multiple jurisdictions
    const uniqueRealEstateJurisdictions = [...new Set(assetLocations.filter(a => a.type === 'real_estate').map(a => a.jurisdiction))];
    if (uniqueRealEstateJurisdictions.length > 1) {
      considerations.push({
        type: 'ancillary_probate',
        description: 'Real estate in multiple jurisdictions may require ancillary probate proceedings',
        recommendation: 'Consider holding real estate in entity (LLC/trust) to avoid local probate'
      });
    }

    // Tax treaty considerations
    const taxTreatyPairs = [
      ['us', 'uk'], ['us', 'germany'], ['us', 'france'], ['us', 'japan'], ['us', 'canada']
    ];
    for (const [country1, country2] of taxTreatyPairs) {
      if (jurisdictions.some(j => j.toLowerCase().includes(country1)) &&
          jurisdictions.some(j => j.toLowerCase().includes(country2))) {
        considerations.push({
          type: 'tax_treaty',
          description: `Tax treaty exists between ${country1.toUpperCase()} and ${country2.toUpperCase()}`,
          recommendation: 'Review treaty for estate tax credits and relief provisions'
        });
      }
    }

    return {
      jurisdictions,
      assetLocations,
      conflicts,
      considerations,
      generalRecommendations: [
        'Engage local counsel in each jurisdiction with significant assets',
        'Consider domicile planning to establish clear primary jurisdiction',
        'Document situs of movable assets clearly',
        'Review every 3-5 years as laws change',
        'Consider unified succession instrument where possible (EU)'
      ],
      note: 'Cross-border estate planning is complex. Engage international estate counsel.'
    };
  },

  /**
   * Risk assessment for estate plan
   */
  'heir_risk_assessment': async (params) => {
    const { planDetails = {}, jurisdiction, estateValue } = params;

    const risks = [];

    // Liquidity risk
    const liquidAssets = planDetails.assets?.filter(a => ['cash', 'stocks', 'bonds'].includes(a.type)) || [];
    const illiquidAssets = planDetails.assets?.filter(a => ['real_estate', 'business', 'art'].includes(a.type)) || [];
    const liquidityRatio = liquidAssets.length / (liquidAssets.length + illiquidAssets.length) || 0;

    if (liquidityRatio < 0.3) {
      risks.push({
        category: 'liquidity',
        severity: 'high',
        description: 'Estate may lack liquidity to pay taxes and expenses',
        mitigation: 'Consider life insurance, line of credit, or pre-arranged asset sales'
      });
    }

    // Concentration risk
    const largestAsset = planDetails.assets?.reduce((max, a) => (a.value || 0) > (max?.value || 0) ? a : max, null);
    if (largestAsset && estateValue && (largestAsset.value / estateValue) > 0.5) {
      risks.push({
        category: 'concentration',
        severity: 'medium',
        description: `Estate heavily concentrated in single asset (${largestAsset.type})`,
        mitigation: 'Diversification, installment sales, or insurance hedging'
      });
    }

    // Family conflict risk
    const beneficiaries = planDetails.beneficiaries || [];
    const hasUnequalDistribution = beneficiaries.length > 1 &&
      new Set(beneficiaries.map(b => b.share)).size > 1;

    if (hasUnequalDistribution) {
      risks.push({
        category: 'family_conflict',
        severity: 'medium',
        description: 'Unequal distribution may cause family disputes',
        mitigation: 'Document reasoning, consider family meeting, use no-contest clause'
      });
    }

    // Executor/trustee risk
    if (!planDetails.executor || !planDetails.successor_executor) {
      risks.push({
        category: 'fiduciary',
        severity: 'low',
        description: 'No successor fiduciary named',
        mitigation: 'Name backup executor/trustee or use corporate trustee'
      });
    }

    // Digital asset risk
    const hasDigitalAssets = planDetails.assets?.some(a => ['crypto', 'nft', 'digital'].includes(a.type));
    if (hasDigitalAssets) {
      risks.push({
        category: 'digital',
        severity: 'medium',
        description: 'Digital assets require special handling and key custody',
        mitigation: 'Use smart contract inheritance, secure seed phrase storage, detailed instructions'
      });
    }

    // Calculate overall risk score
    const severityScores = { high: 3, medium: 2, low: 1 };
    const totalRiskScore = risks.reduce((sum, r) => sum + severityScores[r.severity], 0);
    const maxPossibleScore = 15; // 5 categories * 3 (high)
    const riskLevel = totalRiskScore > 8 ? 'high' : totalRiskScore > 4 ? 'medium' : 'low';

    return {
      riskScore: totalRiskScore,
      maxScore: maxPossibleScore,
      riskLevel,
      risks,
      overallAssessment: riskLevel === 'high'
        ? 'Estate plan has significant risks requiring immediate attention'
        : riskLevel === 'medium'
        ? 'Estate plan has moderate risks that should be addressed'
        : 'Estate plan has low overall risk but regular review recommended',
      note: 'Risk assessment is illustrative. Consult estate planning professionals.'
    };
  },

  /**
   * Analyze entity structure for tax purposes
   */
  'tax_analyze_entity_structure': async (params) => {
    const { businessType, jurisdiction, founders = [], revenue, fundingStage } = params;

    const analysis = {
      currentStructure: businessType,
      jurisdiction,
      founders: founders.length,
      recommendations: []
    };

    // C-Corp for VC-backed startups
    if (fundingStage && ['seed', 'series_a', 'series_b'].includes(fundingStage)) {
      analysis.recommendations.push({
        entity: 'Delaware C-Corporation',
        reason: 'Standard for VC investment, enables QSBS, preferred stock',
        taxImplications: ['Double taxation', 'QSBS exclusion potential', '21% corporate rate'],
        suitable: true
      });
    }

    // LLC for small businesses
    if (!fundingStage || fundingStage === 'bootstrapped') {
      analysis.recommendations.push({
        entity: 'LLC (partnership taxation)',
        reason: 'Pass-through taxation, flexibility, liability protection',
        taxImplications: ['No entity-level tax', 'Self-employment tax', 'QBI deduction potential'],
        suitable: revenue < 500000
      });
    }

    // S-Corp consideration
    if (revenue > 100000 && founders.length <= 100) {
      analysis.recommendations.push({
        entity: 'S-Corporation',
        reason: 'Pass-through with employment tax savings',
        taxImplications: ['Reasonable salary required', 'FICA savings on distributions', 'One class of stock limit'],
        suitable: true
      });
    }

    // State-specific considerations
    if (jurisdiction === 'delaware') {
      analysis.jurisdictionBenefits = [
        'Business-friendly Court of Chancery',
        'Well-developed corporate law',
        'Privacy protections',
        'No state income tax on out-of-state revenue'
      ];
    } else if (jurisdiction === 'wyoming') {
      analysis.jurisdictionBenefits = [
        'No state income tax',
        'Asset protection LLCs',
        'Charging order protection',
        'Low filing fees'
      ];
    }

    return {
      ...analysis,
      nextSteps: [
        'Consult with business attorney on formation',
        'Review with CPA for tax optimization',
        'Consider future funding and exit strategy',
        'Evaluate state nexus implications'
      ],
      note: 'Entity selection depends on many factors. Consult tax and legal advisors.'
    };
  },

  /**
   * Calculate R&D tax credit
   */
  'tax_calculate_rd_credit': async (params) => {
    const { company = {}, qualifiedExpenses = {}, projects = [] } = params;

    const wages = qualifiedExpenses.wages || 0;
    const supplies = qualifiedExpenses.supplies || 0;
    const contractResearch = (qualifiedExpenses.contractResearch || 0) * 0.65; // 65% of contract research

    const totalQREs = wages + supplies + contractResearch;

    // Simplified regular credit calculation (20% of QREs above base amount)
    // For simplicity, using alternative simplified credit method (14% of QREs above 50% of average)
    const credit = totalQREs * 0.065; // Simplified ASC method

    // Payroll tax offset for qualified small business
    const isQSB = (company.grossReceipts || 0) < 5000000 && company.yearsInBusiness <= 5;
    const payrollOffset = isQSB ? Math.min(credit, 500000) : 0;

    return {
      qualifiedResearchExpenses: {
        wages,
        supplies,
        contractResearch: qualifiedExpenses.contractResearch,
        adjustedContractResearch: contractResearch,
        total: totalQREs
      },
      estimatedCredit: credit,
      isQualifiedSmallBusiness: isQSB,
      payrollTaxOffset: payrollOffset,
      eligibleActivities: [
        'Developing new products or processes',
        'Improving existing products',
        'Software development',
        'Experimentation to eliminate uncertainty',
        'Process of experimentation'
      ],
      fourPartTest: [
        'Permitted purpose - new/improved product',
        'Technological uncertainty',
        'Process of experimentation',
        'Substantially all activities are qualified'
      ],
      documentation: [
        'Employee time tracking by project',
        'Project descriptions and technical uncertainty',
        'Experimentation activities and results',
        'Financial records of expenses'
      ],
      note: 'R&D credit calculation is complex. Work with qualified tax professional.'
    };
  },

  /**
   * Exit strategy tax analysis
   */
  'tax_exit_strategy': async (params) => {
    const { exitType, company = {}, stakeholders = [], dealStructure = {} } = params;

    const analysis = {
      exitType,
      scenarios: []
    };

    // Stock sale
    analysis.scenarios.push({
      type: 'stock_sale',
      description: 'Buyer purchases company stock directly',
      sellerConsiderations: [
        'Capital gains treatment (20% + 3.8% NIIT)',
        'QSBS exclusion may apply (up to $10M or 10x basis)',
        'Installment sale for deferred recognition',
        'State taxes vary significantly'
      ],
      buyerConsiderations: [
        'Inherits all liabilities',
        'No step-up in asset basis',
        'Due diligence critical',
        'May require representations and warranties'
      ],
      suitability: exitType === 'acquisition' ? 'high' : 'medium'
    });

    // Asset sale
    analysis.scenarios.push({
      type: 'asset_sale',
      description: 'Buyer purchases company assets',
      sellerConsiderations: [
        'Double taxation for C-corps (corporate + shareholder level)',
        'Asset allocation affects character of gain',
        'Depreciation recapture as ordinary income',
        'State transfer taxes may apply'
      ],
      buyerConsiderations: [
        'Step-up in basis for assets',
        'No assumption of unknown liabilities',
        'Amortization of goodwill (15 years)',
        'Clean break from historical issues'
      ],
      suitability: company.entityType === 'c_corp' ? 'low' : 'high'
    });

    // 338(h)(10) election
    if (company.entityType === 's_corp') {
      analysis.scenarios.push({
        type: '338h10_election',
        description: 'Treat stock sale as asset sale for tax purposes',
        sellerConsiderations: [
          'Single level of tax (pass-through)',
          'Asset allocation negotiation',
          'Can still be stock sale legally'
        ],
        buyerConsiderations: [
          'Gets step-up in basis like asset sale',
          'Avoids state transfer taxes',
          'Both parties must elect'
        ],
        suitability: 'high'
      });
    }

    // QSBS analysis
    const qsbsEligible = company.entityType === 'c_corp' &&
                         (company.grossAssets || 0) < 50000000;
    if (qsbsEligible) {
      analysis.qsbsAnalysis = {
        eligible: true,
        maxExclusion: 10000000,
        holdingRequirement: '5 years',
        note: 'Each shareholder can exclude up to $10M or 10x their basis'
      };
    }

    // Stakeholder-specific analysis
    for (const stakeholder of stakeholders) {
      const proceeds = dealStructure.totalValue * (stakeholder.ownership / 100);
      const basis = stakeholder.basis || 0;
      const gain = proceeds - basis;

      analysis.stakeholderSummary = analysis.stakeholderSummary || [];
      analysis.stakeholderSummary.push({
        name: stakeholder.name,
        ownership: stakeholder.ownership + '%',
        estimatedProceeds: proceeds,
        estimatedGain: gain,
        qsbsExclusion: qsbsEligible && stakeholder.holdingPeriod >= 5
          ? Math.min(gain, Math.max(10000000, basis * 10))
          : 0
      });
    }

    return {
      ...analysis,
      keyDecisions: [
        'Stock vs asset sale structure',
        'Earnout vs upfront payment',
        'Non-compete allocations',
        'Consulting/employment agreements',
        'Escrow/holdback terms'
      ],
      note: 'Exit tax planning is highly fact-specific. Engage M&A tax counsel early.'
    };
  },

  /**
   * Start a new session
   */
  'heir_start_session': async (params, lead) => {
    const { jurisdiction, mode, ownerAddress } = params;

    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    return {
      sessionId,
      jurisdiction: jurisdiction || lead?.jurisdiction,
      mode: mode || 'secular',
      ownerAddress,
      status: 'active',
      createdAt: new Date().toISOString(),
      nextSteps: [
        'Add beneficiaries using heir_add_beneficiaries',
        'Add assets using heir_add_assets',
        'Configure dead man\'s switch using heir_configure_dead_mans_switch',
        'Generate contract using heir_generate_contract'
      ],
      note: 'Session created. Add your beneficiaries and assets to proceed.'
    };
  },

  /**
   * Add beneficiaries to session
   */
  'heir_add_beneficiaries': async (params) => {
    const { sessionId, beneficiaries = [] } = params;

    const validBeneficiaries = beneficiaries.map((b, index) => ({
      id: `ben_${index + 1}`,
      name: b.name,
      address: b.address,
      share: b.share,
      relationship: b.relationship || 'unspecified',
      valid: b.address?.startsWith('0x') && b.address?.length === 42
    }));

    const totalShares = validBeneficiaries.reduce((sum, b) => sum + (b.share || 0), 0);

    return {
      sessionId,
      beneficiaries: validBeneficiaries,
      count: validBeneficiaries.length,
      totalShares,
      valid: Math.abs(totalShares - 100) < 0.01,
      issues: totalShares !== 100
        ? [`Shares total ${totalShares}%, should equal 100%`]
        : [],
      note: totalShares === 100
        ? 'Beneficiaries added successfully'
        : 'Adjust shares to total 100%'
    };
  },

  /**
   * Add assets to session
   */
  'heir_add_assets': async (params) => {
    const { sessionId, assets = [] } = params;

    const processedAssets = assets.map((a, index) => ({
      id: `asset_${index + 1}`,
      type: a.type || 'token',
      address: a.address,
      symbol: a.symbol,
      amount: a.amount,
      chain: a.chain || 'polygon',
      valid: a.type === 'native' || (a.address?.startsWith('0x') && a.address?.length === 42)
    }));

    return {
      sessionId,
      assets: processedAssets,
      count: processedAssets.length,
      supportedChains: ['ethereum', 'polygon', 'base', 'arbitrum', 'avalanche'],
      supportedAssetTypes: ['native', 'token', 'nft'],
      note: 'Assets added to session. Configure dead man\'s switch next.'
    };
  },

  /**
   * Configure dead man's switch
   */
  'heir_configure_dead_mans_switch': async (params) => {
    const { sessionId, checkInInterval = 180, gracePeriod = 30, verificationMethod = 'transaction' } = params;

    const config = {
      sessionId,
      checkInInterval,
      gracePeriod,
      verificationMethod,
      totalDaysUntilRelease: checkInInterval + gracePeriod,
      verificationMethods: {
        transaction: 'Any wallet transaction resets timer',
        signature: 'Sign a message to prove activity',
        oracle: 'External oracle confirms inactivity'
      },
      configured: true,
      note: `Dead man's switch configured: ${checkInInterval} day check-in, ${gracePeriod} day grace period`
    };

    return config;
  },

  /**
   * Complete estate planning workflow
   */
  'swarm_estate_planning_workflow': async (params, lead) => {
    const { jurisdiction, includeWill = true, includeTrust = true, includeSmartContract = true } = params;

    const workflow = {
      workflowId: `workflow_${Date.now()}`,
      jurisdiction: jurisdiction || lead?.jurisdiction,
      steps: [],
      status: 'initiated'
    };

    // Step 1: Information gathering
    workflow.steps.push({
      step: 1,
      name: 'Information Gathering',
      status: 'pending',
      requiredInfo: [
        'Personal details (name, address, DOB)',
        'Family members and relationships',
        'Asset inventory with values',
        'Existing documents and beneficiary designations',
        'Special wishes or concerns'
      ]
    });

    // Step 2: Will creation
    if (includeWill) {
      workflow.steps.push({
        step: 2,
        name: 'Will Creation',
        status: 'pending',
        tool: 'legal_create_will',
        deliverable: 'Last Will and Testament'
      });
    }

    // Step 3: Trust creation
    if (includeTrust) {
      workflow.steps.push({
        step: workflow.steps.length + 1,
        name: 'Trust Creation',
        status: 'pending',
        tool: 'legal_create_living_trust',
        deliverable: 'Revocable Living Trust'
      });
    }

    // Step 4: Smart contract
    if (includeSmartContract) {
      workflow.steps.push({
        step: workflow.steps.length + 1,
        name: 'Smart Contract Deployment',
        status: 'pending',
        tool: 'heir_generate_contract',
        deliverable: 'On-chain Inheritance Vault'
      });
    }

    // Final step: Review
    workflow.steps.push({
      step: workflow.steps.length + 1,
      name: 'Review & Finalization',
      status: 'pending',
      actions: [
        'Review all documents with attorney',
        'Execute documents with proper witnesses',
        'Fund trust and update beneficiaries',
        'Store documents securely',
        'Communicate plan to fiduciaries'
      ]
    });

    return {
      ...workflow,
      totalSteps: workflow.steps.length,
      estimatedCompletion: '2-4 weeks for full implementation',
      note: 'Workflow initiated. Start by providing your personal and family information.'
    };
  },

  /**
   * Create estate draft from consultation data
   * This creates a draft that can be used to populate the Contract Builder
   */
  'swarm_create_estate_draft': async (params) => {
    const {
      jurisdiction = 'global',
      framework = 'secular',
      assets = [],
      beneficiaries = [],
      inheritanceTemplate = { type: 'perCapita' },
      deadMansSwitch = { checkInInterval: 180, gracePeriod: 30 }
    } = params;

    const draftId = `draft_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

    const draft = {
      draftId,
      createdAt: new Date().toISOString(),
      status: 'draft',
      formData: {
        blockchain: 'evm',
        evmChain: 'ethereum',
        jurisdiction,
        mode: framework,
        assets,
        beneficiaries,
        inheritanceTemplate,
        deadMansSwitch: {
          type: 'timeout',
          lockupPeriod: deadMansSwitch.checkInInterval,
          gracePeriod: deadMansSwitch.gracePeriod
        }
      },
      summary: {
        totalBeneficiaries: beneficiaries.length,
        totalAssets: assets.length,
        jurisdiction,
        framework
      }
    };

    return {
      ...draft,
      builderUrl: `/builder?draftId=${draftId}`,
      note: `Estate draft created. You can open the Contract Builder to customize and deploy your smart contract inheritance vault.`,
      action: 'OPEN_BUILDER'
    };
  },

  /**
   * Update beneficiaries in the current draft
   */
  'swarm_update_beneficiaries': async (params) => {
    const { action = 'add', beneficiary, draftId } = params;

    if (action === 'add') {
      return {
        action: 'BENEFICIARY_ADDED',
        beneficiary: {
          name: beneficiary?.name || 'Unnamed',
          relationship: beneficiary?.relationship || 'other',
          percentage: beneficiary?.percentage || null,
          address: beneficiary?.address || null
        },
        note: `Beneficiary "${beneficiary?.name}" added to the estate plan.`,
        requiresWalletAddress: !beneficiary?.address
      };
    }

    if (action === 'remove') {
      return {
        action: 'BENEFICIARY_REMOVED',
        beneficiaryName: beneficiary?.name,
        note: `Beneficiary "${beneficiary?.name}" removed from the estate plan.`
      };
    }

    if (action === 'update') {
      return {
        action: 'BENEFICIARY_UPDATED',
        beneficiary,
        note: `Beneficiary "${beneficiary?.name}" details updated.`
      };
    }

    return { action: 'UNKNOWN', note: 'Unknown action type' };
  },

  /**
   * Set inheritance rules/template
   */
  'swarm_set_inheritance_rules': async (params) => {
    const { templateType = 'perCapita', customRules = {} } = params;

    const templates = {
      perCapita: {
        name: 'Per Capita (Equal Shares)',
        description: 'Assets divided equally among all beneficiaries',
        autoCalculate: true
      },
      perStirpes: {
        name: 'Per Stirpes (By Branch)',
        description: 'Assets pass to descendants if beneficiary predeceases',
        autoCalculate: true
      },
      forcedHeirship: {
        name: 'Forced Heirship',
        description: 'Mandatory shares for certain heirs (civil law)',
        autoCalculate: true
      },
      islamic: {
        name: 'Islamic (Faraid)',
        description: 'Quranic inheritance shares with wasiyyah option',
        autoCalculate: true,
        requiresMadhab: true
      },
      custom: {
        name: 'Custom Distribution',
        description: 'Specify exact percentages for each beneficiary',
        autoCalculate: false
      }
    };

    const template = templates[templateType] || templates.perCapita;

    return {
      action: 'INHERITANCE_RULES_SET',
      template: {
        type: templateType,
        ...template,
        ...customRules
      },
      note: `Inheritance template set to "${template.name}". ${template.description}.`
    };
  },

  /**
   * Configure dead man's switch for the draft
   */
  'swarm_configure_switch': async (params) => {
    const {
      checkInInterval = 180,
      gracePeriod = 30,
      verificationMethod = 'transaction'
    } = params;

    return {
      action: 'SWITCH_CONFIGURED',
      config: {
        type: 'timeout',
        checkInInterval,
        gracePeriod,
        verificationMethod,
        totalDays: checkInInterval + gracePeriod
      },
      explanation: {
        checkIn: `You must interact with the contract at least once every ${checkInInterval} days`,
        grace: `After missing check-in, beneficiaries have ${gracePeriod} days to claim`,
        verification: verificationMethod === 'transaction'
          ? 'Any transaction from your wallet resets the timer'
          : verificationMethod === 'signature'
            ? 'Sign a message to prove you are still active'
            : 'External oracle confirms your status'
      },
      note: `Dead man's switch configured: ${checkInInterval}-day check-in period with ${gracePeriod}-day grace period.`
    };
  },

  /**
   * Launch the Contract Builder with draft data
   */
  'swarm_launch_builder': async (params) => {
    const { draftId, step = 1 } = params;

    return {
      action: 'LAUNCH_BUILDER',
      draftId,
      step,
      url: `/builder?draftId=${draftId}&step=${step}`,
      note: 'Opening the Contract Builder with your estate plan data. You can review and customize before deployment.'
    };
  },

  /**
   * Add asset to estate draft
   */
  'swarm_add_asset': async (params) => {
    const { assetType, tokenAddress, amount, symbol, tokenId, network = 'ethereum' } = params;

    const asset = {
      type: assetType || 'token',
      address: tokenAddress,
      amount: amount?.toString() || '0',
      symbol: symbol || 'TOKEN',
      network,
      addedAt: new Date().toISOString()
    };

    if (assetType === 'nft' && tokenId) {
      asset.tokenId = tokenId;
    }

    return {
      action: 'ASSET_ADDED',
      asset,
      note: assetType === 'nft'
        ? `NFT "${symbol}" (Token ID: ${tokenId}) added to the estate.`
        : `${amount} ${symbol} added to the estate on ${network}.`
    };
  },

  /**
   * Get estate summary for the current consultation
   */
  'swarm_get_summary': async (params) => {
    const { draftId } = params;

    // In production, this would fetch from database
    // For now, return a template summary
    return {
      action: 'SUMMARY_RETRIEVED',
      summary: {
        draftId: draftId || 'current_session',
        status: 'in_progress',
        completionPercentage: 60,
        sections: {
          jurisdiction: { complete: true, value: 'USA - California' },
          beneficiaries: { complete: true, count: 2 },
          assets: { complete: false, count: 0 },
          inheritanceRules: { complete: true, template: 'perCapita' },
          deadMansSwitch: { complete: false }
        },
        nextSteps: [
          'Add your digital assets (crypto, NFTs)',
          'Configure the dead man\'s switch timing',
          'Review and deploy your smart contract'
        ]
      },
      note: 'Your estate plan is 60% complete. Add your assets to continue.'
    };
  }
};

/**
 * Execute all tools found in a response string
 * Pattern: ||TOOL:tool_name|param1:value1|param2:value2||
 */
export async function executeToolsInResponse(response, lead = null) {
  const toolPattern = /\|\|TOOL:(\w+)\|([^|]*(?:\|[^|]+)*)\|\|/g;
  const results = [];
  let match;
  
  while ((match = toolPattern.exec(response)) !== null) {
    const [fullMatch, toolName, paramsStr] = match;
    
    logger.info('Executing tool from response', { toolName, paramsStr });
    
    const handler = TOOL_HANDLERS[toolName];
    if (!handler) {
      logger.warn('Unknown tool', { toolName });
      results.push({
        tool: toolName,
        params: parseParams(paramsStr),
        result: { error: `Unknown tool: ${toolName}` },
        success: false
      });
      continue;
    }
    
    try {
      const params = parseParams(paramsStr);
      const result = await handler(params, lead);
      
      results.push({
        tool: toolName,
        params,
        result,
        success: true,
        executedAt: new Date()
      });
      
      logger.info('Tool executed successfully', { toolName });
    } catch (error) {
      logger.error('Tool execution failed', { toolName, error: error.message });
      results.push({
        tool: toolName,
        params: parseParams(paramsStr),
        result: { error: error.message },
        success: false
      });
    }
  }
  
  return results;
}

/**
 * Format tool results for email display
 */
export function formatToolResultsForEmail(results) {
  if (!results?.length) return '';
  
  let html = '<div style="margin-top: 20px; padding: 15px; background: #f3f4f6; border-radius: 8px;">';
  html += '<h4 style="margin: 0 0 10px 0; color: #374151;">Analysis Results</h4>';
  
  for (const { tool, result, success } of results) {
    if (!success) continue;
    
    html += `<div style="margin-bottom: 15px; padding: 10px; background: white; border-radius: 4px;">`;
    html += `<strong style="color: #4F46E5;">${tool.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong>`;
    
    if (result.shares) {
      html += '<ul style="margin: 10px 0; padding-left: 20px;">';
      for (const [heir, share] of Object.entries(result.shares)) {
        html += `<li>${heir}: ${typeof share === 'number' ? share.toFixed(2) : share}%</li>`;
      }
      html += '</ul>';
    }
    
    if (result.checkoutUrl) {
      html += `<p><a href="${result.checkoutUrl}" style="color: #4F46E5; font-weight: bold;">Click here to proceed with payment</a></p>`;
    }
    
    if (result.previewUrl || result.deployUrl) {
      const url = result.previewUrl || result.deployUrl;
      html += `<p><a href="${url}" style="color: #4F46E5;">View Details</a></p>`;
    }
    
    if (result.note) {
      html += `<p style="font-size: 12px; color: #6B7280; margin-top: 10px;"><em>${result.note}</em></p>`;
    }
    
    html += '</div>';
  }
  
  html += '</div>';
  return html;
}

export { parseParams, TOOL_HANDLERS };

export default {
  executeToolsInResponse,
  formatToolResultsForEmail,
  parseParams,
  TOOL_HANDLERS
};
