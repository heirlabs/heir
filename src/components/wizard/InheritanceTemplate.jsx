import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp, Code, Globe, FileJson, AlertTriangle, Zap } from 'lucide-react';
import { HeirTypesService } from '../../services/heirTypes';

// Map jurisdictions to recommended templates
const JURISDICTION_TEMPLATES = {
  usa: ['common-law'],
  uk: ['common-law'],
  canada: ['common-law'],
  australia: ['common-law'],
  france: ['civil-law'],
  germany: ['civil-law'],
  italy: ['civil-law'],
  spain: ['civil-law'],
  brazil: ['civil-law'],
  mexico: ['civil-law'],
  india: ['hindu', 'islamic-mirth'],
  japan: ['japanese'],
  china: ['chinese'],
};

// Map modes to recommended templates
const MODE_TEMPLATES = {
  islamic: ['islamic-mirth', 'islamic-wasiyyah', 'islamic-waqf'],
  jewish: ['jewish'],
  christian: ['christian'],
  hindu: ['hindu'],
  chinese: ['chinese'],
  japanese: ['japanese'],
  african: ['african'],
  indigenous: ['indigenous'],
  civil: ['civil-law'],
  common: ['common-law'],
  secular: ['common-law', 'civil-law', 'custom'],
};

const TEMPLATE_DETAILS = {
  'common-law': {
    title: "Common Law Distribution",
    explanation: "In Common Law jurisdictions, you generally have full 'testamentary freedom', meaning you can leave your assets to anyone you choose. If you die without a will (intestate), the state decides how to distribute your assets, usually to your spouse and children first.",
    implication: "By selecting this, you are choosing to manually specify who gets what (or use a standard formula like Per Stirpes). You are NOT bound by forced heirship rules unless specific local laws override this."
  },
  'civil-law': {
    title: "Civil Law (Forced Heirship)",
    explanation: "Civil Law systems (common in Europe and Latin America) often have 'Forced Heirship' rules. This means a portion of your estate (the 'Reserved Portion') MUST go to specific heirs like your children or spouse, regardless of your wishes.",
    implication: "By selecting this, the smart contract will enforce a reserved portion for your legal heirs. You can only freely distribute the remaining 'Disposable Portion'."
  },
  'islamic-mirth': {
    title: "Islamic Law (Fara'id)",
    explanation: "Islamic inheritance (Mirth/Fara'id) follows strict, divinely fixed shares specified in the Quran. Shares are determined by relationship (e.g., daughters, sons, spouses, parents) and can vary based on who else survives you.",
    implication: "By selecting this, your assets will be distributed strictly according to Sharia calculations. You cannot alter these shares for heirs. 'Awl (reduction) and Radd (return) logic will be applied automatically."
  },
  'islamic-wasiyyah': {
    title: "Islamic Law (Wasiyyah)",
    explanation: "In Islamic law, you can bequeath up to one-third (1/3) of your estate to non-heirs (e.g., charity, adopted children, friends) via a Wasiyyah (Will). The remaining 2/3 must follow Fara'id rules.",
    implication: "By selecting this, you are creating a bequest for a specific purpose or person who is NOT a legal heir. The Fara'id distribution will apply to the remainder."
  },
  'islamic-waqf': {
    title: "Islamic Law (Waqf)",
    explanation: "A Waqf is an endowment made by a Muslim to a religious, educational, or charitable cause. The corpus (asset) is locked, and only the usufruct (profit/benefit) is distributed.",
    implication: "By selecting this, you are locking these assets in perpetuity for a charitable cause. They cannot be sold or inherited by individuals."
  },
  'jewish': {
    title: "Jewish Law (Halacha)",
    explanation: "Halachic inheritance follows specific biblical rules, such as the double portion for the firstborn son. Traditional Halacha prioritizes male heirs, but modern 'Shtar Chatzi Zachar' mechanisms can be used to include daughters.",
    implication: "By selecting this, distribution will follow Halachic principles. If you wish to include daughters equally, a specific Halachic mechanism (Shtar) will be simulated."
  },
  'christian': {
    title: "Christian Stewardship",
    explanation: "Biblical principles of inheritance emphasize stewardship, providing for one's family ('If anyone does not provide for his relatives... he has denied the faith'), and charitable tithing.",
    implication: "By selecting this, you can enforce tithing (e.g., 10% to church) and ensure family provision before other distributions."
  },
  'hindu': {
    title: "Hindu Succession Act",
    explanation: "The Hindu Succession Act governs inheritance for Hindus, Buddhists, Jains, and Sikhs in India. It categorizes heirs into Class I (immediate family) and Class II, with specific rules for simultaneous death and gender equality (since 2005 amendment).",
    implication: "By selecting this, assets will be distributed to Class I heirs first (simultaneously). If none exist, then to Class II heirs."
  },
  'chinese': {
    title: "Chinese Customary Succession",
    explanation: "Traditional Chinese succession emphasizes male lineage and the duty to care for elderly parents. Modern laws promote gender equality but cultural preference for keeping assets in the family line remains.",
    implication: "By selecting this, you can configure preferences for lineage and mandatory provisions for elderly parents."
  },
  'japanese': {
    title: "Japanese Succession (Ie System)",
    explanation: "Japanese law provides for 'Legitime' (reserved portions) for heirs. Historically, the 'Ie' system emphasized the succession of the family head, often the eldest son.",
    implication: "By selecting this, you will ensure reserved portions for heirs are respected, with options to favor the successor of the family head."
  },
  'african': {
    title: "African Customary Law",
    explanation: "Customary law varies by tribe but often emphasizes Ubuntu (community), collective family ownership, and patrilineal or matrilineal succession.",
    implication: "By selecting this, you can apply principles of collective family support and designate a customary heir."
  },
  'indigenous': {
    title: "Indigenous Stewardship",
    explanation: "Indigenous principles often view land and assets as collective custodianship rather than individual ownership. The 'Seventh Generation' principle considers the impact on future generations.",
    implication: "By selecting this, distribution focuses on collective benefit and custodianship rights rather than simple asset transfer."
  },
  'custom': {
    title: "Expert Mode",
    explanation: "Full control over your distribution rules. Write custom conditional logic, set age requirements, time-based releases, milestone triggers, and multi-sig approval conditions.",
    implication: "By selecting this, YOU are fully responsible for the logic. No religious or legal standard is automatically enforced. Your rules may be superseded by local laws."
  }
};

// Distribution rules JSON for each template (shown in accordion)
const TEMPLATE_RULES = {
  'common-law': {
    ruleType: "common-law",
    displayName: "Common Law Inheritance",
    distributionMethod: {
      perCapita: "Equal shares to all living beneficiaries",
      perStirpes: "By representation - deceased beneficiary's share passes to their children"
    },
    intestacyOrder: [
      { priority: 1, heirs: "Spouse", share: "Substantial portion (varies by jurisdiction)" },
      { priority: 2, heirs: "Children", share: "Remainder split equally" },
      { priority: 3, heirs: "Parents", share: "If no spouse/children" },
      { priority: 4, heirs: "Siblings", share: "If no spouse/children/parents" }
    ],
    testamentaryFreedom: true,
    forcedHeirship: false,
    notes: "Full freedom to distribute as you wish. Family provision claims possible in some jurisdictions."
  },
  'civil-law': {
    ruleType: "civil-law",
    displayName: "Civil Law (Forced Heirship)",
    reservedPortion: {
      oneChild: "50% reserved",
      multipleChildren: "66.67% reserved",
      noChildren: "Ascendants may have reserved portion"
    },
    disponiblePortion: "Remaining portion freely distributable",
    protectedHeirs: ["Descendants (children)", "Spouse", "Ascendants (parents)"],
    intestacyClasses: [
      { class: 1, heirs: "Children + Spouse", distribution: "Equal among children, spouse gets portion" },
      { class: 2, heirs: "Parents + Spouse", distribution: "Parents and spouse share" },
      { class: 3, heirs: "Siblings + Spouse", distribution: "Siblings and spouse share" }
    ],
    testamentaryFreedom: false,
    forcedHeirship: true,
    notes: "Protected heirs cannot be fully disinherited. Reserved portion is mandatory."
  },
  'islamic-mirth': {
    ruleType: "islamic-faraid",
    displayName: "Islamic Law (Fara'id)",
    fixedShares: {
      spouse: {
        widow: { withChildren: "1/8", withoutChildren: "1/4" },
        widower: { withChildren: "1/4", withoutChildren: "1/2" }
      },
      parents: {
        mother: { withChildren: "1/6", withoutChildren: "1/3" },
        father: { withChildren: "1/6 + residue", withoutChildren: "Residue" }
      },
      daughters: {
        oneDaughter: "1/2",
        multipleDaughters: "2/3 shared",
        withSons: "Sons get 2x daughter share"
      }
    },
    asabah: "Residuary heirs (agnatic males) receive remainder",
    preDistribution: ["Funeral expenses", "Outstanding debts", "Wasiyyah (max 1/3)"],
    mathematicalPrecision: true,
    notes: "Shares are divinely ordained and mathematically precise. Awl/Radd rules apply for adjustments."
  },
  'islamic-wasiyyah': {
    ruleType: "islamic-wasiyyah",
    displayName: "Islamic Bequest (Wasiyyah)",
    maxBequest: "33.33% (1/3 of estate)",
    eligibleRecipients: ["Non-heirs only", "Charitable causes", "Adopted children", "Friends"],
    restriction: "Cannot bequest to legal heirs (they receive Fara'id shares)",
    remainder: "Remaining 2/3 distributed according to Fara'id rules",
    notes: "Wasiyyah allows discretionary giving up to 1/3, must not harm legal heirs."
  },
  'islamic-waqf': {
    ruleType: "islamic-waqf",
    displayName: "Islamic Endowment (Waqf)",
    nature: "Perpetual charitable endowment",
    assetLock: "Principal assets locked forever",
    distribution: "Only income/usufruct distributed",
    purposes: ["Religious institutions", "Educational causes", "Charitable works", "Family support"],
    irrevocable: true,
    notes: "Assets become Allah's property. Cannot be sold, inherited, or transferred."
  },
  'jewish': {
    ruleType: "jewish-halacha",
    displayName: "Jewish Law (Halacha)",
    firstbornRight: "Bechor receives double portion (2x other sons)",
    inheritanceOrder: [
      { priority: 1, heirs: "Sons", share: "Firstborn 2x, others equal" },
      { priority: 2, heirs: "Daughters", share: "Via Shtar Chatzi Zachar mechanism" },
      { priority: 3, heirs: "Father", share: "If no children" },
      { priority: 4, heirs: "Brothers", share: "If no children or father" }
    ],
    ketubah: "Wife's marriage contract must be honored first",
    shtarChatziZachar: "Legal mechanism to include daughters equally",
    notes: "Traditional law prioritizes male heirs. Modern mechanisms allow equitable distribution."
  },
  'christian': {
    ruleType: "christian-stewardship",
    displayName: "Christian Stewardship",
    principles: {
      familyProvision: "Provide for household first (1 Timothy 5:8)",
      tithing: "10% to church/ministry",
      charity: "Additional charitable giving encouraged"
    },
    distributionOrder: [
      { priority: 1, heirs: "Spouse", principle: "Leave and cleave (Genesis 2:24)" },
      { priority: 2, heirs: "Children", principle: "Inheritance for children's children (Proverbs 13:22)" },
      { priority: 3, heirs: "Church/Charity", principle: "Tithe and offerings" }
    ],
    notes: "Biblical stewardship views wealth as held in trust from God for family and community."
  },
  'hindu': {
    ruleType: "hindu-succession",
    displayName: "Hindu Succession Act",
    classIHeirs: ["Sons", "Daughters", "Widow", "Mother"],
    classIIHeirs: ["Father", "Siblings", "Grandchildren"],
    simultaneousDistribution: "Class I heirs share equally and simultaneously",
    genderEquality: "2005 Amendment: Daughters have equal rights as sons",
    jointFamily: "Coparcenary property rules for undivided family",
    notes: "Modern Hindu law ensures gender equality. Class I heirs take priority over Class II."
  },
  'chinese': {
    ruleType: "chinese-succession",
    displayName: "Chinese Succession",
    principles: {
      lineageContinuity: "Emphasis on family line preservation",
      filialPiety: "Care for elderly parents is paramount",
      ancestorVeneration: "Responsibilities to ancestors considered"
    },
    inheritanceOrder: [
      { priority: 1, heirs: "Spouse + Children + Parents", share: "Equal shares" },
      { priority: 2, heirs: "Siblings + Grandparents", share: "If no first-order heirs" }
    ],
    elderCareProvision: "Mandatory provision for elderly parents",
    notes: "Modern Chinese law promotes equality but cultural emphasis on lineage remains."
  },
  'japanese': {
    ruleType: "japanese-succession",
    displayName: "Japanese Succession (Ie System)",
    legitime: {
      spouse: "1/2 of intestate share as reserved portion",
      children: "1/2 of intestate share as reserved portion",
      parents: "1/3 of intestate share (if no children)"
    },
    intestateShares: {
      spouseWithChildren: "Spouse 1/2, Children 1/2 shared",
      spouseWithParents: "Spouse 2/3, Parents 1/3",
      spouseWithSiblings: "Spouse 3/4, Siblings 1/4"
    },
    ieSystem: "Traditional family head (katoku) succession",
    notes: "Modern law has legitime (reserved portions). Traditional Ie system less common today."
  },
  'african': {
    ruleType: "african-customary",
    displayName: "African Customary Law",
    principles: {
      ubuntu: "I am because we are - community emphasis",
      collectiveOwnership: "Family/clan property concepts",
      extendedFamily: "Broader definition of family obligations"
    },
    lineageTypes: {
      patrilineal: "Inheritance through male line",
      matrilineal: "Inheritance through female line (some regions)"
    },
    customaryHeir: "Designated heir often inherits responsibilities, not just assets",
    notes: "Varies significantly by ethnic group and region. Often integrates with modern law."
  },
  'indigenous': {
    ruleType: "indigenous-stewardship",
    displayName: "Indigenous Stewardship",
    principles: {
      collectiveCustodianship: "Land/resources held collectively, not individually owned",
      seventhGeneration: "Consider impact on 7 generations forward",
      reciprocity: "Obligations to community and land"
    },
    custodianship: {
      landRights: "Custodianship rather than ownership",
      communityBenefit: "Resources for collective welfare",
      intergenerational: "Stewardship passes to next generation"
    },
    notes: "Focus on collective benefit and long-term stewardship rather than individual inheritance."
  },
  'custom': {
    ruleType: "expert-mode",
    displayName: "Expert Mode - Custom Distribution",
    description: "Define your own distribution rules with full control",
    conditions: [
      {
        type: "age_condition",
        beneficiary: "all",
        minAge: 25,
        action: "distribute",
        fallback: "hold_until_age"
      }
    ],
    timeBasedRules: {
      vestingEnabled: false,
      vestingPeriodMonths: 12,
      releaseSchedule: "immediate"
    },
    approvalRequirements: {
      multiSigRequired: false,
      requiredSignatures: 1,
      approvers: []
    },
    customLogic: "",
    notes: "Full flexibility but full responsibility. No automatic religious/legal compliance. These rules may be superseded by local laws in your jurisdiction."
  }
};

// Compatible secondary templates for multi-religion estates
const COMPATIBLE_SECONDARY_TEMPLATES = {
  'islamic-mirth': ['islamic-wasiyyah', 'islamic-waqf'], // Faraid + Wasiyyah/Waqf is common
  'islamic-wasiyyah': ['islamic-mirth'], // Wasiyyah typically complements Faraid
  'islamic-waqf': ['islamic-mirth'], // Waqf can be paired with Faraid
  'jewish': ['christian', 'common-law', 'civil-law'], // Interfaith families
  'christian': ['jewish', 'common-law', 'civil-law'], // Interfaith families
  'hindu': ['common-law', 'civil-law'], // Mixed framework
  'common-law': ['civil-law', 'christian', 'jewish', 'hindu', 'islamic-wasiyyah', 'islamic-waqf'], // Flexible
  'civil-law': ['common-law', 'christian', 'jewish', 'hindu', 'islamic-wasiyyah', 'islamic-waqf'], // Flexible
  'chinese': ['common-law', 'civil-law'],
  'japanese': ['common-law', 'civil-law'],
  'african': ['common-law', 'civil-law', 'christian'],
  'indigenous': ['common-law'],
  'custom': [] // Expert mode doesn't have secondary
};

// Pre-configured multi-religion presets for common scenarios
const MULTI_RELIGION_PRESETS = [
  // Islamic combinations
  {
    id: 'islamic-hybrid',
    name: 'Islamic Hybrid (Faraid + Wasiyyah)',
    description: '2/3 to legal heirs via Faraid, 1/3 via Wasiyyah for non-heirs or charity',
    primary: { type: 'islamic-mirth', allocation: 67 },
    secondary: { type: 'islamic-wasiyyah', allocation: 33 },
    icon: '☪️'
  },
  {
    id: 'islamic-waqf-combo',
    name: 'Islamic Estate + Waqf Endowment',
    description: 'Primary estate via Faraid with perpetual charitable endowment',
    primary: { type: 'islamic-mirth', allocation: 80 },
    secondary: { type: 'islamic-waqf', allocation: 20 },
    icon: '🕌'
  },
  // Jewish combinations
  {
    id: 'jewish-charity',
    name: 'Jewish + Charitable Giving',
    description: 'Halachic inheritance with tzedakah (charity) allocation',
    primary: { type: 'jewish', allocation: 80 },
    secondary: { type: 'common-law', allocation: 20 },
    icon: '✡️'
  },
  {
    id: 'jewish-civil',
    name: 'Jewish + Civil Law Protection',
    description: 'Halachic principles with civil law forced heirship backup',
    primary: { type: 'jewish', allocation: 70 },
    secondary: { type: 'civil-law', allocation: 30 },
    icon: '✡️'
  },
  // Christian combinations
  {
    id: 'christian-common',
    name: 'Christian Stewardship + Common Law',
    description: 'Biblical principles with testamentary freedom for remainder',
    primary: { type: 'christian', allocation: 75 },
    secondary: { type: 'common-law', allocation: 25 },
    icon: '✝️'
  },
  // Hindu combinations
  {
    id: 'hindu-common',
    name: 'Hindu Succession + Common Law',
    description: 'Class I heirs priority with testamentary flexibility',
    primary: { type: 'hindu', allocation: 70 },
    secondary: { type: 'common-law', allocation: 30 },
    icon: '🕉️'
  },
  // Civil law combinations
  {
    id: 'civil-religious',
    name: 'Civil Law + Religious Charity',
    description: 'Forced heirship for family + religious tithing/charity allocation',
    primary: { type: 'civil-law', allocation: 90 },
    secondary: { type: 'christian', allocation: 10 },
    icon: '📜'
  },
  {
    id: 'civil-islamic-charity',
    name: 'Civil Law + Islamic Wasiyyah',
    description: 'European forced heirship with Islamic bequest for charity',
    primary: { type: 'civil-law', allocation: 67 },
    secondary: { type: 'islamic-wasiyyah', allocation: 33 },
    icon: '📜'
  },
  // Common law combinations
  {
    id: 'common-civil-blend',
    name: 'Common + Civil Law Blend',
    description: 'Testamentary freedom for most assets with forced heirship protection',
    primary: { type: 'common-law', allocation: 60 },
    secondary: { type: 'civil-law', allocation: 40 },
    icon: '⚖️'
  },
  {
    id: 'common-hindu',
    name: 'Common Law + Hindu Succession',
    description: 'Flexible distribution with Hindu class-based heir priority',
    primary: { type: 'common-law', allocation: 50 },
    secondary: { type: 'hindu', allocation: 50 },
    icon: '⚖️'
  },
  {
    id: 'common-jewish',
    name: 'Common Law + Jewish Tradition',
    description: 'Testamentary freedom with Halachic heir considerations',
    primary: { type: 'common-law', allocation: 60 },
    secondary: { type: 'jewish', allocation: 40 },
    icon: '⚖️'
  }
];

const TEMPLATES = [
  {
    id: 'common-law',
    name: 'Common Law',
    description: 'Full testamentary freedom. Distribute assets as you wish (per capita or per stirpes).',
    icon: '⚖️',
    params: ['method']
  },
  {
    id: 'civil-law',
    name: 'Civil Law',
    description: 'Forced heirship rules. Reserve a portion for reserved heirs (children/spouse).',
    icon: '📜',
    params: ['reservedPortion']
  },
  {
    id: 'islamic-mirth',
    name: 'Islamic Law (Fara\'id)',
    description: 'Fixed shares according to Sharia law. Automatic calculation based on relationships.',
    icon: '☪️',
    params: ['relationships']
  },
  {
    id: 'islamic-wasiyyah',
    name: 'Islamic Law (Wasiyyah)',
    description: 'Bequest up to 1/3 of estate to non-heirs or charitable causes.',
    icon: '🤲',
    params: ['wasiyyahAmount']
  },
  {
    id: 'islamic-waqf',
    name: 'Islamic Law (Waqf)',
    description: 'Endowment for charitable or religious purposes in perpetuity.',
    icon: '🕌',
    params: ['purpose']
  },
  {
    id: 'jewish',
    name: 'Jewish Law (Halacha)',
    description: 'Distribution according to Halachic principles with firstborn double portion.',
    icon: '✡️',
    params: ['firstborn', 'ketubah']
  },
  {
    id: 'christian',
    name: 'Christian Stewardship',
    description: 'Biblical principles with tithing and charitable giving.',
    icon: '✝️',
    params: ['tithe', 'charity']
  },
  {
    id: 'hindu',
    name: 'Hindu Succession',
    description: 'Based on Hindu Succession Act with Class I/II heirs.',
    icon: '🕉️',
    params: ['classHeirs']
  },
  {
    id: 'chinese',
    name: 'Chinese Succession',
    description: 'Emphasis on lineage and care for elderly parents.',
    icon: '☯️',
    params: ['lineage', 'elderCare']
  },
  {
    id: 'japanese',
    name: 'Japanese Succession',
    description: 'Ie system with reserved portions (Legitime).',
    icon: '⛩️',
    params: ['legitime']
  },
  {
    id: 'african',
    name: 'African Customary',
    description: 'Ubuntu principles with extended family consideration.',
    icon: '🌍',
    params: ['lineageType', 'extendedFamily']
  },
  {
    id: 'indigenous',
    name: 'Indigenous Stewardship',
    description: 'Collective custodianship and 7th Generation Principle.',
    icon: '🪶',
    params: ['collective', 'landRights']
  },
  {
    id: 'custom',
    name: 'Expert Mode',
    description: 'Full control. Write your own distribution rules with conditional logic.',
    icon: '⚡',
    params: ['conditions', 'customRules']
  },
];

// Default expert mode template for users to start with
const EXPERT_MODE_TEMPLATE = {
  ruleType: "expert-mode",
  displayName: "My Custom Distribution Rules",
  description: "Edit this template to define your own rules",
  conditions: [
    {
      type: "age_condition",
      beneficiary: "all",
      minAge: 25,
      action: "distribute",
      fallback: "hold_until_age"
    }
  ],
  timeBasedRules: {
    vestingEnabled: false,
    vestingPeriodMonths: 12,
    releaseSchedule: "immediate"
  },
  approvalRequirements: {
    multiSigRequired: false,
    requiredSignatures: 1,
    approvers: []
  },
  customLogic: "// Add your custom logic here\n// Example: if (beneficiary.graduated) distribute(100%);",
  notes: "Edit these rules to match your requirements."
};

const InheritanceTemplate = React.memo(function InheritanceTemplate({ formData, updateFormData, nextStep, prevStep }) {
  const [selectedTemplate, setSelectedTemplate] = useState(formData.inheritanceTemplate?.type || null);
  const [templateParams, setTemplateParams] = useState(formData.inheritanceTemplate?.params || {});
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [showRulesJson, setShowRulesJson] = useState(false);
  const [showJurisdictionJson, setShowJurisdictionJson] = useState(false);
  const [jurisdictionRules, setJurisdictionRules] = useState(null);
  const [jurisdictionRulesMarkdown, setJurisdictionRulesMarkdown] = useState(null);
  const [jurisdictionRulesMarkdownFor, setJurisdictionRulesMarkdownFor] = useState(null);
  const [loadingJurisdiction, setLoadingJurisdiction] = useState(false);
  
  // Expert Mode specific state
  const [expertModeEnabled, setExpertModeEnabled] = useState(false);
  const [customRulesJson, setCustomRulesJson] = useState(
    formData.inheritanceTemplate?.params?.customRules || JSON.stringify(EXPERT_MODE_TEMPLATE, null, 2)
  );
  const [jsonError, setJsonError] = useState(null);
  const [showLegalModal, setShowLegalModal] = useState(false);

  // Multi-Religion / Secondary Template state
  const [enableSecondaryTemplate, setEnableSecondaryTemplate] = useState(
    formData.inheritanceTemplate?.combinedMode || false
  );
  const [secondaryTemplate, setSecondaryTemplate] = useState(
    formData.inheritanceTemplate?.secondary?.type || null
  );
  const [secondaryParams, setSecondaryParams] = useState(
    formData.inheritanceTemplate?.secondary?.params || {}
  );
  const [primaryAllocation, setPrimaryAllocation] = useState(
    formData.inheritanceTemplate?.primary?.allocation || 100
  );
  const [secondaryConfirmed, setSecondaryConfirmed] = useState(false);

  // Fetch jurisdiction rules when component mounts or jurisdiction changes
  useEffect(() => {
    const fetchJurisdictionRules = async () => {
      if (!formData.jurisdiction) {
        setJurisdictionRules(null);
        setJurisdictionRulesMarkdown(null);
        setJurisdictionRulesMarkdownFor(null);
        return;
      }
      
      setLoadingJurisdiction(true);
      try {
        setJurisdictionRules(null);
        setJurisdictionRulesMarkdown(null);
        setJurisdictionRulesMarkdownFor(null);

        const rulesJson = await HeirTypesService.fetchJurisdictionJSON(formData.jurisdiction);
        if (rulesJson) {
          setJurisdictionRules(rulesJson);
          return;
        }

        // Fallback: many sub-jurisdictions (US states, Swiss cantons) are currently Markdown-only
        const rulesMd = await HeirTypesService.fetchJurisdictionRules(formData.jurisdiction);
        if (rulesMd) {
          setJurisdictionRulesMarkdown(rulesMd);
          setJurisdictionRulesMarkdownFor(formData.jurisdiction);
          return;
        }

        // Final fallback: if sub-jurisdiction rules are missing, show parent (country-level) rules
        const parentJurisdictionId = getJurisdictionTemplateKey(formData.jurisdiction);
        if (parentJurisdictionId && parentJurisdictionId !== formData.jurisdiction) {
          const parentMd = await HeirTypesService.fetchJurisdictionRules(parentJurisdictionId);
          if (parentMd) {
            setJurisdictionRulesMarkdown(parentMd);
            setJurisdictionRulesMarkdownFor(parentJurisdictionId);
          }
        }
      } catch (error) {
        console.error('Failed to fetch jurisdiction rules:', error);
        setJurisdictionRules(null);
        setJurisdictionRulesMarkdown(null);
        setJurisdictionRulesMarkdownFor(null);
      } finally {
        setLoadingJurisdiction(false);
      }
    };

    fetchJurisdictionRules();
  }, [formData.jurisdiction]);
  
  const jurisdictionDisplayName = formData.jurisdiction
    ? formData.jurisdiction.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
    : '';

  const jurisdictionMarkdownDisplayName = jurisdictionRulesMarkdownFor
    ? jurisdictionRulesMarkdownFor.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
    : '';

  const jurisdictionLevelLabel =
    formData.jurisdiction?.startsWith('usa-') && formData.jurisdiction !== 'usa'
      ? 'State'
      : formData.jurisdiction?.startsWith('switzerland-') && formData.jurisdiction !== 'switzerland'
      ? 'Canton'
      : 'Country';

  const getJurisdictionTemplateKey = (jurisdictionId) => {
    if (!jurisdictionId) return null;
    if (jurisdictionId.startsWith('usa-') && jurisdictionId !== 'usa') return 'usa';
    if (jurisdictionId.startsWith('switzerland-') && jurisdictionId !== 'switzerland') return 'switzerland';
    return jurisdictionId;
  };

  // Get recommended templates based on jurisdiction and mode
  const getRecommendedTemplates = () => {
    const recommended = new Set();
    
    // Add jurisdiction-based recommendations
    const jurisdictionKey = getJurisdictionTemplateKey(formData.jurisdiction);
    if (jurisdictionKey && JURISDICTION_TEMPLATES[jurisdictionKey]) {
      JURISDICTION_TEMPLATES[jurisdictionKey].forEach(t => recommended.add(t));
    }
    
    // Add mode-based recommendations
    if (formData.mode && MODE_TEMPLATES[formData.mode]) {
      MODE_TEMPLATES[formData.mode].forEach(t => recommended.add(t));
    }
    
    return Array.from(recommended);
  };
  
  const recommendedTemplates = getRecommendedTemplates();

  const handleTemplateSelect = (templateId) => {
    setSelectedTemplate(templateId);
    setTemplateParams({});
    setIsConfirmed(false); // Reset confirmation on new selection
  };

  const handleParamChange = (key, value) => {
    setTemplateParams(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const saveTemplate = () => {
    updateFormData('inheritanceTemplate', {
      type: selectedTemplate,
      params: templateParams
    });
  };

  return (
    <div className="wizard-step">
      <div className="step-header">
        <h2>Inheritance Rules</h2>
        <p>Select the inheritance law template that matches your requirements.</p>
      </div>

      {/* Show recommendations if any */}
      {recommendedTemplates.length > 0 && (
        <div style={{ marginBottom: '1rem', padding: '1rem', background: 'rgba(207, 181, 59, 0.1)', borderRadius: '8px', border: '1px solid rgba(207, 181, 59, 0.3)' }}>
          <h3 style={{ color: 'var(--color-accent)', fontSize: '1rem', marginBottom: '0.5rem' }}>
            ⭐ Recommended for {formData.jurisdiction?.toUpperCase() || 'your region'} - {formData.mode?.charAt(0).toUpperCase() + formData.mode?.slice(1) || 'Secular'}
          </h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
            Based on your jurisdiction and selected mode, these templates are recommended
          </p>
        </div>
      )}

      {/* Jurisdiction Rules Display */}
      {formData.jurisdiction && (
        <div style={{ marginBottom: '1.5rem' }}>
          <button
            onClick={() => setShowJurisdictionJson(!showJurisdictionJson)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1rem',
              background: 'var(--color-trust-blue-bg)',
              border: '1px solid var(--color-trust-blue-border)',
              borderRadius: '8px',
              color: 'var(--color-trust-blue)',
              cursor: 'pointer',
              fontSize: '0.95rem',
              fontWeight: '500'
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Globe size={18} />
              {jurisdictionDisplayName} {jurisdictionLevelLabel} Laws
              {jurisdictionRules?.legalSystem && (
                <span style={{ 
                  fontSize: '0.75rem',
                  background: 'var(--color-surface-strong)',
                  padding: '0.2rem 0.5rem',
                  borderRadius: '4px',
                  marginLeft: '0.5rem'
                }}>
                  {jurisdictionRules.legalSystem}
                </span>
              )}
            </span>
            {showJurisdictionJson ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
          
          <AnimatePresence>
            {showJurisdictionJson && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                style={{
                  marginTop: '0.5rem',
                  padding: '1rem',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-trust-blue-border)',
                  borderRadius: '8px',
                  overflow: 'hidden'
                }}
              >
                {loadingJurisdiction ? (
                  <p style={{ color: 'var(--color-text-muted)', textAlign: 'center' }}>Loading jurisdiction rules...</p>
                ) : jurisdictionRules ? (
                  <>
                    {/* Summary Section */}
                    <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--color-trust-blue-bg)', borderRadius: '8px' }}>
                      <h4 style={{ color: 'var(--color-trust-blue)', marginBottom: '0.75rem', fontSize: '0.95rem' }}>
                        📋 {jurisdictionRules.displayName || formData.jurisdiction} - Key Rules
                      </h4>
                      
                      {jurisdictionRules.legitime && (
                        <div style={{ marginBottom: '0.5rem' }}>
                          <strong style={{ color: 'var(--color-text)', fontSize: '0.85rem' }}>Forced Heirship (Legitime):</strong>
                          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                            {jurisdictionRules.legitime.description || 'Protected heirs have mandatory shares'}
                            {jurisdictionRules.legitime.rates && (
                              <span style={{ display: 'block', marginTop: '0.25rem' }}>
                                {Object.entries(jurisdictionRules.legitime.rates).map(([key, value]) => (
                                  <span key={key} style={{ display: 'block', paddingLeft: '1rem' }}>
                                    • {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}: {value}
                                  </span>
                                ))}
                              </span>
                            )}
                          </p>
                        </div>
                      )}

                      {jurisdictionRules.taxation && (
                        <div style={{ marginBottom: '0.5rem' }}>
                          <strong style={{ color: 'var(--color-text)', fontSize: '0.85rem' }}>Taxation:</strong>
                          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                            {jurisdictionRules.taxation.inheritanceTax || jurisdictionRules.taxation.estateTax || 'Check local tax laws'}
                          </p>
                        </div>
                      )}

                      {jurisdictionRules.intestacyRules && (
                        <div style={{ marginBottom: '0.5rem' }}>
                          <strong style={{ color: 'var(--color-text)', fontSize: '0.85rem' }}>Intestacy (No Will):</strong>
                          <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginTop: '0.25rem', paddingLeft: '1rem' }}>
                            {Object.entries(jurisdictionRules.intestacyRules).map(([key, value]) => (
                              <p key={key} style={{ marginBottom: '0.25rem' }}>
                                • {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}: {typeof value === 'object' ? JSON.stringify(value) : value}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Full JSON Toggle */}
                    <details style={{ cursor: 'pointer' }}>
                      <summary style={{ 
                        color: 'var(--color-text-subtle)', 
                        fontSize: '0.8rem', 
                        marginBottom: '0.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}>
                        <FileJson size={14} />
                        View Full JSON Rules
                      </summary>
                      <pre style={{
                        margin: 0,
                        marginTop: '0.5rem',
                        padding: '1rem',
                        background: 'var(--color-bg)',
                        borderRadius: '6px',
                        color: 'var(--color-trust-blue)',
                        fontSize: '0.75rem',
                        lineHeight: '1.5',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        fontFamily: 'Monaco, Consolas, "Courier New", monospace',
                        maxHeight: '300px',
                        overflowY: 'auto'
                      }}>
                        {JSON.stringify(jurisdictionRules, null, 2)}
                      </pre>
                    </details>

                    <p style={{ 
                      marginTop: '1rem', 
                      marginBottom: 0, 
                      fontSize: '0.8rem', 
                      color: 'var(--color-text-subtle)',
                      fontStyle: 'italic',
                      borderTop: '1px solid var(--color-border)',
                      paddingTop: '0.75rem'
                    }}>
                      💡 These jurisdiction laws will be <strong>combined</strong> with your chosen inheritance template. 
                      Forced heirship rules (if any) act as a minimum floor that cannot be overridden.
                    </p>
                  </>
                ) : jurisdictionRulesMarkdown ? (
                  <>
                    <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--color-trust-blue-bg)', borderRadius: '8px' }}>
                      <h4 style={{ color: 'var(--color-trust-blue)', marginBottom: '0.75rem', fontSize: '0.95rem' }}>
                        📄 {(jurisdictionMarkdownDisplayName || jurisdictionRulesMarkdownFor || jurisdictionDisplayName || formData.jurisdiction)} - Text Rules
                      </h4>
                      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', margin: 0 }}>
                        {jurisdictionRulesMarkdownFor && jurisdictionRulesMarkdownFor !== formData.jurisdiction ? (
                          <>
                            No specific {jurisdictionLevelLabel.toLowerCase()} rules found for <strong>{jurisdictionDisplayName || formData.jurisdiction}</strong>. Showing <strong>{jurisdictionMarkdownDisplayName || jurisdictionRulesMarkdownFor}</strong> defaults.
                          </>
                        ) : (
                          <>Structured JSON rules aren’t available for this jurisdiction yet. Showing the markdown rules instead.</>
                        )}
                      </p>
                    </div>

                    <pre style={{
                      margin: 0,
                      padding: '1rem',
                      background: 'var(--color-bg)',
                      borderRadius: '6px',
                      color: 'var(--color-trust-blue)',
                      fontSize: '0.8rem',
                      lineHeight: '1.6',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      fontFamily: 'Monaco, Consolas, "Courier New", monospace',
                      maxHeight: '400px',
                      overflowY: 'auto'
                    }}>
                      {jurisdictionRulesMarkdown}
                    </pre>

                    <p style={{ 
                      marginTop: '1rem', 
                      marginBottom: 0, 
                      fontSize: '0.8rem', 
                      color: 'var(--color-text-subtle)',
                      fontStyle: 'italic',
                      borderTop: '1px solid var(--color-border)',
                      paddingTop: '0.75rem'
                    }}>
                      💡 These jurisdiction rules will be <strong>combined</strong> with your chosen inheritance template.
                    </p>
                  </>
                ) : (
                  <p style={{ color: 'var(--color-text-subtle)', textAlign: 'center', fontSize: '0.9rem' }}>
                    No specific rules found for {formData.jurisdiction}. Default inheritance laws will apply.
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      
      <div className="templates-grid">
        {TEMPLATES.map((template) => {
          const isRecommended = recommendedTemplates.includes(template.id);
          return (
          <motion.button
            key={template.id}
            className={`template-card ${selectedTemplate === template.id ? 'selected' : ''} ${isRecommended ? 'recommended' : ''}`}
            onClick={() => handleTemplateSelect(template.id)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            style={isRecommended ? { border: '2px solid var(--color-accent)' } : {}}
          >
            {isRecommended && (
              <div style={{ position: 'absolute', top: '-10px', right: '-10px', background: 'var(--color-accent)', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>⭐</div>
            )}
            <div className="template-icon">{template.icon}</div>
            <div className="template-name">{template.name}</div>
            <div className="template-desc">{template.description}</div>
          </motion.button>
        )})}
      </div>

      <AnimatePresence mode="wait">
        {selectedTemplate && !isConfirmed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="confirmation-panel"
            style={{
              marginTop: '2rem',
              padding: '2rem',
              background: 'var(--color-surface-strong)',
              border: '1px solid var(--color-border-strong)',
              borderRadius: '12px'
            }}
          >
            <h3 style={{ color: 'var(--color-accent)', marginBottom: '1rem' }}>
              ℹ️ Understanding {TEMPLATE_DETAILS[selectedTemplate]?.title}
            </h3>
            <div style={{ marginBottom: '1.5rem', lineHeight: '1.6' }}>
              <p style={{ marginBottom: '1rem' }}>
                <strong>What happens:</strong> {TEMPLATE_DETAILS[selectedTemplate]?.explanation}
              </p>
              <p>
                <strong>Implication:</strong> {TEMPLATE_DETAILS[selectedTemplate]?.implication}
              </p>
            </div>

            {/* Rules JSON Accordion */}
            <div style={{ marginBottom: '1.5rem' }}>
              <button
                onClick={() => setShowRulesJson(!showRulesJson)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  color: 'var(--color-text)',
                  cursor: 'pointer',
                  fontSize: '0.95rem',
                  fontWeight: '500'
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Code size={18} />
                  View Distribution Rules (JSON)
                </span>
                {showRulesJson ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>
              
              <AnimatePresence>
                {showRulesJson && TEMPLATE_RULES[selectedTemplate] && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    style={{
                      marginTop: '0.5rem',
                      padding: '1rem',
                      background: 'var(--color-bg)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '8px',
                      overflow: 'hidden'
                    }}
                  >
                    <pre style={{
                      margin: 0,
                      padding: 0,
                      color: 'var(--color-status-green)',
                      fontSize: '0.8rem',
                      lineHeight: '1.5',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      fontFamily: 'Monaco, Consolas, "Courier New", monospace',
                      maxHeight: '400px',
                      overflowY: 'auto'
                    }}>
                      {JSON.stringify(TEMPLATE_RULES[selectedTemplate], null, 2)}
                    </pre>
                    <p style={{ 
                      marginTop: '1rem', 
                      marginBottom: 0, 
                      fontSize: '0.8rem', 
                      color: 'var(--color-text-subtle)',
                      fontStyle: 'italic'
                    }}>
                      This JSON defines how assets will be distributed according to {TEMPLATE_DETAILS[selectedTemplate]?.title}.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => {
                // Save template to formData immediately on confirmation
                updateFormData('inheritanceTemplate', {
                  type: selectedTemplate,
                  params: templateParams
                });
                setIsConfirmed(true);
              }}
            >
              I Understand & Confirm Selection
            </button>
          </motion.div>
        )}

        {selectedTemplate && isConfirmed && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="template-params"
            style={{ marginTop: '2rem' }}
          >
             <div style={{ 
               display: 'flex', 
               justifyContent: 'space-between', 
               alignItems: 'center', 
               marginBottom: '1.5rem',
               background: 'var(--color-status-green-bg)',
               padding: '1rem',
               borderRadius: '8px',
               border: '1px solid var(--color-status-green-border)'
             }}>
                <span style={{ color: 'var(--color-status-green)', fontWeight: 'bold' }}>✓ Selection Confirmed: {TEMPLATE_DETAILS[selectedTemplate]?.title}</span>
                <button 
                  onClick={() => {
                    // Clear the saved template when changing selection
                    updateFormData('inheritanceTemplate', null);
                    setIsConfirmed(false);
                  }}
                  style={{ 
                    background: 'none', 
                    border: 'none', 
                    color: 'var(--color-text-muted)', 
                    textDecoration: 'underline', 
                    cursor: 'pointer',
                    fontSize: '0.9rem'
                  }}
                >
                  Change Selection
                </button>
             </div>

            <h3 style={{ marginBottom: '1rem' }}>Template Parameters</h3>

            {selectedTemplate === 'common-law' && (
              <div className="form-group">
                <label>Distribution Method</label>
                <select
                  value={templateParams.method || 'per-capita'}
                  onChange={(e) => handleParamChange('method', e.target.value)}
                >
                  <option value="per-capita">Per Capita (Equal to all)</option>
                  <option value="per-stirpes">Per Stirpes (By family branch)</option>
                </select>
              </div>
            )}

            {selectedTemplate === 'civil-law' && (
              <div className="form-group">
                <label>Reserved Portion (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={templateParams.reservedPortion || 50}
                  onChange={(e) => handleParamChange('reservedPortion', parseFloat(e.target.value))}
                />
                <p className="help-text">
                  Percentage of estate reserved for reserved heirs (children, spouse). The rest is disposable.
                </p>
              </div>
            )}

            {selectedTemplate === 'islamic-mirth' && (
              <div className="form-group">
                <div className="form-group">
                  <label>Your Gender (Deceased)</label>
                  <select
                    value={templateParams.deceasedGender || 'male'}
                    onChange={(e) => handleParamChange('deceasedGender', e.target.value)}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                  <p className="help-text">
                    Required to determine shares (e.g., husband vs wife share).
                  </p>
                </div>
              
                <label>Beneficiary Relationships</label>
                <p className="help-text" style={{ marginBottom: '1rem' }}>
                  You will define your heirs and their relationships in the next step (Beneficiaries).
                  Shares will be calculated automatically based on Fara'id rules.
                </p>
                <div style={{ 
                  padding: '1rem', 
                  background: 'var(--color-surface)',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  color: 'var(--color-text-muted)'
                }}>
                  ℹ️ In the next step, simply add your family members (Spouse, Children, Parents, etc.). 
                  The system will assign their Quranic shares automatically.
                </div>
              </div>
            )}

            {selectedTemplate === 'islamic-wasiyyah' && (
              <div className="form-group">
                <label>Wasiyyah Amount (%)</label>
                <input
                  type="number"
                  min="0"
                  max="33.33"
                  step="0.01"
                  value={templateParams.wasiyyahAmount || 0}
                  onChange={(e) => handleParamChange('wasiyyahAmount', parseFloat(e.target.value))}
                />
                <p className="help-text">
                  Maximum 33.33% (1/3) can be bequeathed to non-heirs or charitable causes.
                </p>
              </div>
            )}

            {selectedTemplate === 'custom' && (
              <div className="form-group">
                {/* Expert Mode Toggle */}
                <div style={{
                  background: 'linear-gradient(135deg, var(--color-status-yellow-bg) 0%, var(--color-status-orange-bg) 100%)',
                  border: '2px solid var(--color-status-yellow-border)',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  marginBottom: '1.5rem'
                }}>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '1rem',
                    marginBottom: '1rem'
                  }}>
                    <label style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.75rem',
                      cursor: 'pointer',
                      fontSize: '1.1rem',
                      fontWeight: '600',
                      color: 'var(--color-status-yellow)'
                    }}>
                      <input
                        type="radio"
                        name="expertMode"
                        checked={expertModeEnabled}
                        onChange={() => setExpertModeEnabled(true)}
                        style={{
                          width: '20px',
                          height: '20px',
                          accentColor: 'var(--color-status-yellow)',
                          cursor: 'pointer'
                        }}
                      />
                      <Zap size={22} />
                      Enable Expert Mode
                    </label>
                  </div>
                  <p style={{ 
                    fontSize: '0.9rem', 
                    color: 'var(--color-text-muted)', 
                    margin: 0,
                    paddingLeft: '2.5rem'
                  }}>
                    I want to write my own custom distribution rules with full control over conditions, 
                    time-based releases, and approval requirements.
                  </p>
                </div>

                {/* Expert Mode Content - only shown when enabled */}
                {expertModeEnabled && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                    style={{ overflow: 'visible' }}
                  >
                    <div style={{
                      background: 'var(--color-bg)',
                      border: '1px solid var(--color-status-yellow-border)',
                      borderRadius: '10px',
                      padding: '1.5rem',
                      marginBottom: '1rem'
                    }}>
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between',
                        marginBottom: '1rem'
                      }}>
                        <label style={{ 
                          color: 'var(--color-status-yellow)', 
                          fontWeight: '600',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>
                          <Code size={18} />
                          Your Custom Rules (JSON)
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setCustomRulesJson(JSON.stringify(EXPERT_MODE_TEMPLATE, null, 2));
                            setJsonError(null);
                          }}
                          style={{
                            background: 'var(--color-surface-strong)',
                            border: '1px solid var(--color-border-strong)',
                            borderRadius: '6px',
                            padding: '0.4rem 0.8rem',
                            color: 'var(--color-text-muted)',
                            fontSize: '0.8rem',
                            cursor: 'pointer'
                          }}
                        >
                          Reset to Template
                        </button>
                      </div>
                      
                      <textarea
                        value={customRulesJson}
                        onChange={(e) => {
                          setCustomRulesJson(e.target.value);
                          // Validate JSON on change
                          try {
                            JSON.parse(e.target.value);
                            setJsonError(null);
                            handleParamChange('customRules', e.target.value);
                          } catch (err) {
                            setJsonError(err.message);
                          }
                        }}
                        placeholder="Enter your custom distribution rules in JSON format..."
                        spellCheck={false}
                        style={{
                          width: '100%',
                          minHeight: '350px',
                          background: 'var(--color-bg)',
                          border: jsonError ? '2px solid var(--color-status-red)' : '1px solid var(--color-status-yellow-border)',
                          borderRadius: '8px',
                          padding: '1rem',
                          color: 'var(--color-status-green)',
                          fontFamily: 'Monaco, Consolas, "Courier New", monospace',
                          fontSize: '0.85rem',
                          lineHeight: '1.5',
                          resize: 'vertical',
                          boxSizing: 'border-box'
                        }}
                      />
                      
                      {jsonError && (
                        <div style={{
                          marginTop: '0.75rem',
                          padding: '0.75rem',
                          background: 'var(--color-status-red-bg)',
                          border: '1px solid var(--color-status-red-border)',
                          borderRadius: '6px',
                          color: 'var(--color-status-red)',
                          fontSize: '0.85rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>
                          <AlertTriangle size={16} />
                          Invalid JSON: {jsonError}
                        </div>
                      )}

                      <div style={{
                        marginTop: '1rem',
                        padding: '1rem',
                        background: 'var(--color-status-yellow-bg)',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                        color: 'var(--color-text-muted)'
                      }}>
                        <strong style={{ color: 'var(--color-status-yellow)' }}>Supported Rule Types:</strong>
                        <ul style={{ margin: '0.5rem 0 0 1rem', paddingLeft: '0.5rem' }}>
                          <li><code>age_condition</code> - Distribute only when beneficiary reaches a certain age</li>
                          <li><code>timeBasedRules</code> - Vesting periods and release schedules</li>
                          <li><code>approvalRequirements</code> - Multi-signature approval requirements</li>
                          <li><code>customLogic</code> - Write your own conditional logic</li>
                        </ul>
                      </div>
                    </div>

                    {/* Warning Banner */}
                    <div style={{
                      background: 'var(--color-status-orange-bg)',
                      border: '1px solid var(--color-status-orange-border)',
                      borderRadius: '8px',
                      padding: '1rem',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.75rem'
                    }}>
                      <AlertTriangle size={20} style={{ color: 'var(--color-status-orange)', flexShrink: 0, marginTop: '2px' }} />
                      <div>
                        <strong style={{ color: 'var(--color-status-orange)' }}>Expert Mode Warning</strong>
                        <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                          You are fully responsible for the logic you define. These rules will not be validated 
                          against any legal or religious standards. Consult with a legal professional if needed.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {!expertModeEnabled && (
                  <p className="help-text" style={{ textAlign: 'center', padding: '1rem', color: 'var(--color-text-subtle)' }}>
                    Toggle Expert Mode above to write your own custom distribution rules.
                  </p>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* Secondary Template Section - Multi-Religion Support */}
        {selectedTemplate && isConfirmed && selectedTemplate !== 'custom' && COMPATIBLE_SECONDARY_TEMPLATES[selectedTemplate]?.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              marginTop: '2rem',
              padding: '1.5rem',
              background: 'linear-gradient(135deg, var(--color-islamic-purple-bg) 0%, var(--color-islamic-purple-bg) 100%)',
              border: '1px solid var(--color-islamic-purple-border)',
              borderRadius: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <span style={{ fontSize: '1.5rem' }}>🔀</span>
              <h3 style={{ margin: 0, color: 'var(--color-islamic-purple)' }}>Multi-Religion / Hybrid Estate</h3>
            </div>
            
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              For complex estates (interfaith families, blended assets), you can add a secondary 
              inheritance framework with a different allocation.
            </p>

            {/* Toggle to enable secondary template */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                cursor: 'pointer',
                padding: '1rem',
                background: enableSecondaryTemplate ? 'var(--color-islamic-purple-bg)' : 'var(--color-surface)',
                borderRadius: '8px',
                border: enableSecondaryTemplate ? '2px solid var(--color-islamic-purple-border)' : '1px solid var(--color-border)',
                transition: 'all 0.2s'
              }}>
                <input
                  type="checkbox"
                  checked={enableSecondaryTemplate}
                  onChange={(e) => {
                    setEnableSecondaryTemplate(e.target.checked);
                    if (!e.target.checked) {
                      setSecondaryTemplate(null);
                      setSecondaryParams({});
                      setPrimaryAllocation(100);
                      setSecondaryConfirmed(false);
                    }
                  }}
                  style={{ width: '20px', height: '20px', accentColor: 'var(--color-islamic-purple)' }}
                />
                <span style={{ fontWeight: '500', color: enableSecondaryTemplate ? 'var(--color-islamic-purple)' : 'var(--color-text-subtle)' }}>
                  Enable Secondary Framework
                </span>
              </label>
            </div>

            {enableSecondaryTemplate && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                {/* Presets Section */}
                {MULTI_RELIGION_PRESETS.filter(p => p.primary.type === selectedTemplate).length > 0 && (
                  <div style={{ marginBottom: '1.5rem' }}>
                    <h4 style={{ color: 'var(--color-islamic-purple)', marginBottom: '0.75rem', fontSize: '0.95rem' }}>
                      ⚡ Quick Presets
                    </h4>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                      {MULTI_RELIGION_PRESETS
                        .filter(p => p.primary.type === selectedTemplate)
                        .map(preset => (
                          <button
                            key={preset.id}
                            onClick={() => {
                              setSecondaryTemplate(preset.secondary.type);
                              setPrimaryAllocation(preset.primary.allocation);
                              setSecondaryConfirmed(false);
                            }}
                            style={{
                              padding: '0.75rem 1rem',
                              background: secondaryTemplate === preset.secondary.type && primaryAllocation === preset.primary.allocation
                                ? 'var(--color-islamic-purple-border)'
                                : 'var(--color-surface)',
                              border: '1px solid var(--color-islamic-purple-border)',
                              borderRadius: '8px',
                              color: 'var(--color-text)',
                              cursor: 'pointer',
                              fontSize: '0.85rem',
                              textAlign: 'left'
                            }}
                          >
                            <div style={{ fontWeight: '500' }}>{preset.icon} {preset.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', marginTop: '0.25rem' }}>
                              {preset.description}
                            </div>
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                {/* Secondary Template Selection */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4 style={{ color: 'var(--color-islamic-purple)', marginBottom: '0.75rem', fontSize: '0.95rem' }}>
                    Select Secondary Framework
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.75rem' }}>
                    {TEMPLATES
                      .filter(t => COMPATIBLE_SECONDARY_TEMPLATES[selectedTemplate]?.includes(t.id))
                      .map(template => (
                        <button
                          key={template.id}
                          onClick={() => {
                            setSecondaryTemplate(template.id);
                            setSecondaryParams({});
                            setSecondaryConfirmed(false);
                          }}
                          style={{
                            padding: '1rem',
                            background: secondaryTemplate === template.id
                              ? 'var(--color-islamic-purple-bg)'
                              : 'var(--color-surface)',
                            border: secondaryTemplate === template.id
                              ? '2px solid var(--color-islamic-purple-border)'
                              : '1px solid var(--color-border)',
                            borderRadius: '8px',
                            color: 'var(--color-text)',
                            cursor: 'pointer',
                            textAlign: 'center',
                            transition: 'all 0.2s'
                          }}
                        >
                          <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{template.icon}</div>
                          <div style={{ fontWeight: '500', fontSize: '0.9rem' }}>{template.name}</div>
                        </button>
                      ))}
                  </div>
                </div>

                {/* Allocation Slider */}
                {secondaryTemplate && (
                  <div style={{ marginBottom: '1.5rem' }}>
                    <h4 style={{ color: 'var(--color-islamic-purple)', marginBottom: '0.75rem', fontSize: '0.95rem' }}>
                      Allocation Split
                    </h4>
                    <div style={{
                      padding: '1rem',
                      background: 'var(--color-bg)',
                      borderRadius: '8px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <span style={{ color: 'var(--color-accent)', fontWeight: '500' }}>
                          {TEMPLATES.find(t => t.id === selectedTemplate)?.icon} Primary: {primaryAllocation}%
                        </span>
                        <span style={{ color: 'var(--color-islamic-purple)', fontWeight: '500' }}>
                          {TEMPLATES.find(t => t.id === secondaryTemplate)?.icon} Secondary: {100 - primaryAllocation}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="90"
                        step="1"
                        value={primaryAllocation}
                        onChange={(e) => setPrimaryAllocation(parseInt(e.target.value))}
                        style={{
                          width: '100%',
                          height: '8px',
                          borderRadius: '4px',
                          background: `linear-gradient(to right, var(--color-accent) ${primaryAllocation}%, var(--color-islamic-purple) ${primaryAllocation}%)`,
                          cursor: 'pointer',
                          accentColor: 'var(--color-islamic-purple)'
                        }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
                        <span>{TEMPLATE_DETAILS[selectedTemplate]?.title}</span>
                        <span>{TEMPLATE_DETAILS[secondaryTemplate]?.title}</span>
                      </div>
                    </div>

                    {/* Wasiyyah limit warning */}
                    {secondaryTemplate === 'islamic-wasiyyah' && (100 - primaryAllocation) > 33.33 && (
                      <div style={{
                        marginTop: '0.75rem',
                        padding: '0.75rem',
                        background: 'var(--color-status-orange-bg)',
                        border: '1px solid var(--color-status-orange-border)',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        color: 'var(--color-status-orange)',
                        fontSize: '0.85rem'
                      }}>
                        <AlertTriangle size={16} />
                        Wasiyyah is limited to 33.33% (1/3) in Islamic law. Current: {100 - primaryAllocation}%
                      </div>
                    )}
                  </div>
                )}

                {/* Secondary Template Parameters */}
                {secondaryTemplate && (
                  <div style={{ marginBottom: '1.5rem' }}>
                    <h4 style={{ color: 'var(--color-islamic-purple)', marginBottom: '0.75rem', fontSize: '0.95rem' }}>
                      Secondary Framework Parameters
                    </h4>
                    <div style={{
                      padding: '1rem',
                      background: 'var(--color-surface)',
                      borderRadius: '8px'
                    }}>
                      {secondaryTemplate === 'islamic-wasiyyah' && (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label style={{ color: 'var(--color-text-muted)' }}>Wasiyyah Recipients</label>
                          <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.85rem', margin: '0.25rem 0 0.75rem' }}>
                            Non-heirs (charity, friends, adopted children) will be specified in Beneficiaries step.
                          </p>
                        </div>
                      )}
                      {secondaryTemplate === 'islamic-waqf' && (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label style={{ color: 'var(--color-text-muted)' }}>Waqf Purpose</label>
                          <select
                            value={secondaryParams.purpose || 'religious'}
                            onChange={(e) => setSecondaryParams({ ...secondaryParams, purpose: e.target.value })}
                            style={{ width: '100%', marginTop: '0.5rem' }}
                          >
                            <option value="religious">Religious Institution</option>
                            <option value="educational">Educational Cause</option>
                            <option value="charitable">Charitable Works</option>
                            <option value="family">Family Support</option>
                          </select>
                        </div>
                      )}
                      {secondaryTemplate === 'christian' && (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label style={{ color: 'var(--color-text-muted)' }}>Tithe Percentage</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="1"
                            value={secondaryParams.tithe || 10}
                            onChange={(e) => setSecondaryParams({ ...secondaryParams, tithe: parseFloat(e.target.value) })}
                            style={{ width: '100%', marginTop: '0.5rem' }}
                          />
                          <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                            Traditional tithe is 10% of this allocation.
                          </p>
                        </div>
                      )}
                      {secondaryTemplate === 'civil-law' && (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label style={{ color: 'var(--color-text-muted)' }}>Reserved Portion (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="1"
                            value={secondaryParams.reservedPortion || 50}
                            onChange={(e) => setSecondaryParams({ ...secondaryParams, reservedPortion: parseFloat(e.target.value) })}
                            style={{ width: '100%', marginTop: '0.5rem' }}
                          />
                        </div>
                      )}
                      {secondaryTemplate === 'common-law' && (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label style={{ color: 'var(--color-text-muted)' }}>Distribution Method</label>
                          <select
                            value={secondaryParams.method || 'per-capita'}
                            onChange={(e) => setSecondaryParams({ ...secondaryParams, method: e.target.value })}
                            style={{ width: '100%', marginTop: '0.5rem' }}
                          >
                            <option value="per-capita">Per Capita (Equal to all)</option>
                            <option value="per-stirpes">Per Stirpes (By family branch)</option>
                          </select>
                        </div>
                      )}
                      {!['islamic-wasiyyah', 'islamic-waqf', 'christian', 'civil-law', 'common-law'].includes(secondaryTemplate) && (
                        <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.9rem', margin: 0 }}>
                          This framework will use default parameters. Beneficiary details will be configured in the next step.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Confirm Secondary Selection */}
                {secondaryTemplate && !secondaryConfirmed && (
                  <button
                    onClick={() => setSecondaryConfirmed(true)}
                    style={{
                      width: '100%',
                      padding: '1rem',
                      background: 'linear-gradient(135deg, var(--color-islamic-purple-border) 0%, var(--color-islamic-purple-border) 100%)',
                      border: '1px solid var(--color-islamic-purple-border)',
                      borderRadius: '8px',
                      color: 'var(--color-text)',
                      cursor: 'pointer',
                      fontWeight: '500',
                      fontSize: '1rem'
                    }}
                  >
                    ✓ Confirm Multi-Religion Configuration
                  </button>
                )}

                {secondaryConfirmed && (
                  <div style={{
                    padding: '1rem',
                    background: 'var(--color-status-green-bg)',
                    border: '1px solid var(--color-status-green-border)',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ color: 'var(--color-status-green)', fontWeight: '500' }}>
                      ✓ Multi-Religion Configuration Confirmed
                    </span>
                    <button
                      onClick={() => setSecondaryConfirmed(false)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-text-muted)',
                        textDecoration: 'underline',
                        cursor: 'pointer',
                        fontSize: '0.85rem'
                      }}
                    >
                      Modify
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expert Mode Legal Disclaimer Modal */}
      <AnimatePresence>
        {showLegalModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'var(--color-shadow-strong)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: '1rem'
            }}
            onClick={() => setShowLegalModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'var(--color-bg-secondary)',
                border: '2px solid var(--color-status-orange-border)',
                borderRadius: '16px',
                padding: '2rem',
                maxWidth: '500px',
                width: '100%',
                boxShadow: 'var(--color-shadow)'
              }}
            >
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.75rem',
                marginBottom: '1.5rem'
              }}>
                <div style={{
                  background: 'var(--color-status-orange-bg)',
                  borderRadius: '50%',
                  padding: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <AlertTriangle size={28} style={{ color: 'var(--color-status-orange)' }} />
                </div>
                <h3 style={{ 
                  color: 'var(--color-status-orange)', 
                  margin: 0,
                  fontSize: '1.3rem',
                  fontWeight: '600'
                }}>
                  Expert Mode Legal Notice
                </h3>
              </div>

              <div style={{
                background: 'var(--color-bg)',
                borderRadius: '10px',
                padding: '1.25rem',
                marginBottom: '1.5rem',
                border: '1px solid var(--color-border)'
              }}>
                <p style={{ 
                  color: 'var(--color-text)', 
                  fontSize: '0.95rem',
                  lineHeight: '1.7',
                  margin: 0
                }}>
                  <strong style={{ color: 'var(--color-text)' }}>Important:</strong> The custom rules you have defined 
                  may be <strong style={{ color: 'var(--color-status-yellow)' }}>superseded by local laws</strong> in your jurisdiction.
                </p>
                <ul style={{ 
                  color: 'var(--color-text-muted)', 
                  fontSize: '0.9rem',
                  lineHeight: '1.8',
                  margin: '1rem 0 0 0',
                  paddingLeft: '1.25rem'
                }}>
                  <li>Forced heirship laws may override your distribution rules</li>
                  <li>Tax implications may affect the execution of your rules</li>
                  <li>Smart contract logic cannot override court orders</li>
                  <li>Probate requirements still apply in most jurisdictions</li>
                </ul>
              </div>

              <p style={{ 
                color: 'var(--color-text-muted)', 
                fontSize: '0.85rem',
                marginBottom: '1.5rem',
                fontStyle: 'italic'
              }}>
                We strongly recommend consulting with a legal professional in your jurisdiction 
                before finalizing your inheritance plan.
              </p>

              <div style={{ 
                display: 'flex', 
                gap: '1rem',
                flexDirection: 'column'
              }}>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setShowLegalModal(false);
                    // Proceed with next step
                    const templateData = {
                      type: selectedTemplate,
                      params: {
                        ...templateParams,
                        customRules: customRulesJson,
                        expertModeEnabled: true,
                        legalDisclaimerAccepted: true,
                        legalDisclaimerAcceptedAt: new Date().toISOString()
                      }
                    };
                    updateFormData('inheritanceTemplate', templateData);
                    
                    // Update form data first
                    updateFormData('inheritanceTemplate', templateData);
                    
                    // Then navigate after state update
                    setTimeout(() => nextStep(), 0);
                  }}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    background: 'linear-gradient(135deg, var(--color-status-orange) 0%, var(--color-status-orange) 100%)',
                    border: 'none',
                    fontWeight: '600'
                  }}
                >
                  I Understand & Accept
                </button>
                <button
                  onClick={() => setShowLegalModal(false)}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: 'transparent',
                    border: '1px solid var(--color-border-strong)',
                    borderRadius: '8px',
                    color: 'var(--color-text-muted)',
                    cursor: 'pointer',
                    fontSize: '0.9rem'
                  }}
                >
                  Go Back & Review Rules
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="button-group">
        <button className="btn btn-secondary" onClick={prevStep}>
          ← Previous
        </button>
        <button 
          className="btn btn-primary" 
          onClick={() => {
            // For Expert Mode, show legal modal first
            if (selectedTemplate === 'custom' && expertModeEnabled) {
              // Validate JSON before showing modal
              try {
                JSON.parse(customRulesJson);
                setShowLegalModal(true);
                return;
              } catch (err) {
                setJsonError(err.message);
                return;
              }
            }
            
            // Build template data - support for multi-religion mode
            let templateData;
            
            if (enableSecondaryTemplate && secondaryTemplate && secondaryConfirmed) {
              // Multi-religion / combined mode
              templateData = {
                combinedMode: true,
                primary: {
                  type: selectedTemplate,
                  params: templateParams,
                  allocation: primaryAllocation
                },
                secondary: {
                  type: secondaryTemplate,
                  params: secondaryParams,
                  allocation: 100 - primaryAllocation
                },
                // Keep legacy fields for backward compatibility
                type: selectedTemplate,
                params: templateParams
              };
            } else {
              // Single template mode (legacy)
              templateData = {
                combinedMode: false,
                type: selectedTemplate,
                params: templateParams
              };
            }
            
            updateFormData('inheritanceTemplate', templateData);
            
            // Update form data first
            updateFormData('inheritanceTemplate', templateData);
            
            // Then navigate after state update
            setTimeout(() => nextStep(), 0);
          }}
          disabled={
            !selectedTemplate || 
            !isConfirmed || 
            (selectedTemplate === 'custom' && (!expertModeEnabled || jsonError)) ||
            (enableSecondaryTemplate && (!secondaryTemplate || !secondaryConfirmed))
          }
          style={{ 
            opacity: (
              !selectedTemplate || 
              !isConfirmed || 
              (selectedTemplate === 'custom' && (!expertModeEnabled || jsonError)) ||
              (enableSecondaryTemplate && (!secondaryTemplate || !secondaryConfirmed))
            ) ? 0.5 : 1 
          }}
        >
          Next Step →
        </button>
      </div>
    </div>
  );
});

export default InheritanceTemplate;
