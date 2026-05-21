import { API } from '../../config';

const DOCUMENT_TYPES = {
  will: { label: 'Last Will & Testament', sections: ['header', 'recitals', 'definitions', 'operative_provisions', 'signatures', 'witness_attestation'] },
  trust: { label: 'Trust Agreement', sections: ['header', 'recitals', 'definitions', 'operative_provisions', 'trustee_powers', 'signatures', 'notarization'] },
  power_of_attorney: { label: 'Power of Attorney', sections: ['header', 'recitals', 'definitions', 'powers_granted', 'limitations', 'signatures', 'notarization'] },
  healthcare_directive: { label: 'Healthcare Directive', sections: ['header', 'recitals', 'agent_designation', 'treatment_preferences', 'organ_donation', 'signatures', 'witness_attestation'] },
  tax_return: { label: 'Estate Tax Return Summary', sections: ['header', 'estate_summary', 'asset_schedule', 'deductions', 'tax_calculation', 'signatures'] },
  compliance_report: { label: 'Compliance Report', sections: ['header', 'executive_summary', 'compliance_analysis', 'findings', 'recommendations', 'appendix'] },
  beneficiary_designation: { label: 'Beneficiary Designation', sections: ['header', 'account_info', 'primary_beneficiaries', 'contingent_beneficiaries', 'signatures'] },
  digital_asset_list: { label: 'Digital Asset Inventory', sections: ['header', 'wallet_addresses', 'exchange_accounts', 'defi_positions', 'nft_holdings', 'access_instructions'] }
};

const SUPPORTED_LANGUAGES = {
  en: { name: 'English', nativeName: 'English' },
  es: { name: 'Spanish', nativeName: 'Español' },
  fr: { name: 'French', nativeName: 'Français' },
  de: { name: 'German', nativeName: 'Deutsch' },
  pt: { name: 'Portuguese', nativeName: 'Português' },
  zh: { name: 'Chinese', nativeName: '中文' },
  ja: { name: 'Japanese', nativeName: '日本語' },
  ar: { name: 'Arabic', nativeName: 'العربية' }
};

const JURISDICTION_CLAUSES = {
  us_general: {
    governing_law: 'This document shall be governed by and construed in accordance with the laws of the State of {state}, United States of America.',
    severability: 'If any provision of this document is held to be invalid or unenforceable, the remaining provisions shall continue in full force and effect.',
    entire_agreement: 'This document constitutes the entire agreement and supersedes all prior agreements, understandings, negotiations, and discussions.',
    mental_capacity: 'I, the undersigned, declare that I am of legal age, sound mind, and under no duress or undue influence in executing this document.',
    witness_requirement: 'This document has been signed in the presence of {witnessCount} witnesses who have attested to the voluntary nature of this execution.',
    revocation: 'I hereby revoke all prior documents of the same type executed by me.'
  },
  us_community_property: {
    community_property_notice: 'NOTICE: This document is executed in a community property state. The testamentary disposition of community property requires compliance with applicable community property laws of {state}.',
    spousal_consent: 'The spouse of the principal acknowledges and consents to the terms set forth herein, to the extent required by the community property laws of {state}.'
  },
  uk: {
    governing_law: 'This document shall be governed by and construed in accordance with the laws of England and Wales.',
    nil_rate_band: 'This document takes into account the current nil-rate band of £325,000 and the residence nil-rate band where applicable.',
    probate_registry: 'This document is intended to be submitted to the Probate Registry of England and Wales for grant of probate.'
  },
  france: {
    governing_law: 'Ce document est régi par le droit français, notamment le Code Civil.',
    forced_heirship: 'Conformément aux articles 912 et suivants du Code Civil, les héritiers réservataires ont droit à une part minimale de la succession (réserve héréditaire).',
    notaire_requirement: 'Ce document doit être authentifié par un notaire conformément au droit français.'
  },
  germany: {
    governing_law: 'Dieses Dokument unterliegt dem deutschen Erbrecht gemäß dem Bürgerlichen Gesetzbuch (BGB).',
    forced_heirship: 'Gemäß §§ 2303 ff. BGB haben Pflichtteilsberechtigte Anspruch auf den Pflichtteil.',
    notarization: 'Dieses Dokument bedarf der notariellen Beurkundung gemäß § 2232 BGB.'
  },
  uae: {
    governing_law: 'This document shall be governed by UAE Federal Law and the applicable provisions of Sharia Law, unless registered under DIFC Wills and Probate Registry.',
    difc_option: 'Non-Muslim expatriates may elect to have this document governed by DIFC Wills and Probate Registry rules.',
    sharia_compliance: 'For Muslim testators, distribution shall comply with Islamic inheritance principles as codified in UAE Personal Status Law.'
  },
  japan: {
    governing_law: '本書は日本国民法の相続編の規定に従い解釈されるものとする。',
    forced_heirship: '民法第1042条に基づき、遺留分権利者は法定相続分の一定割合について遺留分を有する。',
    notarization: '本遺言は公証人法に基づき公正証書遺言として作成する。'
  },
  brazil: {
    governing_law: 'Este documento é regido pelo Código Civil Brasileiro, Lei nº 10.406/2002.',
    forced_heirship: 'Nos termos do art. 1.846 do Código Civil, pertence aos herdeiros necessários, de pleno direito, a metade dos bens da herança (legítima).',
    registration: 'Este documento deve ser registrado em Cartório de Registro Civil competente.'
  },
  singapore: {
    governing_law: 'This document shall be governed by and construed in accordance with the Wills Act (Cap. 352) of Singapore.',
    cpf_notice: 'Central Provident Fund (CPF) monies are distributed separately under the CPF nomination scheme and are not covered by this document.',
    muslim_exception: 'For Muslim testators, succession is governed by the Administration of Muslim Law Act (AMLA).'
  }
};

const REQUIRED_CLAUSES_BY_TYPE = {
  will: ['governing_law', 'mental_capacity', 'revocation', 'witness_requirement', 'severability'],
  trust: ['governing_law', 'severability', 'entire_agreement'],
  power_of_attorney: ['governing_law', 'mental_capacity', 'severability'],
  healthcare_directive: ['governing_law', 'mental_capacity'],
  tax_return: ['governing_law'],
  compliance_report: [],
  beneficiary_designation: ['governing_law', 'severability'],
  digital_asset_list: ['governing_law']
};

export class DocumentGeneratorAI {
  constructor() {
    this.generatedDocuments = new Map();
  }

  generateDocument(type, params, jurisdiction) {
    const docConfig = DOCUMENT_TYPES[type];
    if (!docConfig) {
      throw new Error(`Unsupported document type: ${type}. Supported types: ${Object.keys(DOCUMENT_TYPES).join(', ')}`);
    }

    const jurisdictionKey = this._resolveJurisdictionKey(jurisdiction);
    const sections = this._assembleSections(type, params, jurisdiction, jurisdictionKey);
    const clauses = this._getRequiredClauses(type, jurisdictionKey, params);

    const document = {
      id: `DOC-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      typeLabel: docConfig.label,
      jurisdiction,
      language: params.language || 'en',
      version: 1,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      metadata: {
        generatedBy: 'HEIR.ES Document Generator',
        templateVersion: '2.0',
        jurisdictionKey,
        params: { ...params, sensitiveDataRedacted: true }
      },
      sections,
      requiredClauses: clauses,
      content: this._renderDocument(type, sections, clauses, params, jurisdiction)
    };

    this.generatedDocuments.set(document.id, document);
    return document;
  }

  _resolveJurisdictionKey(jurisdiction) {
    if (!jurisdiction) return 'us_general';
    const j = jurisdiction.toUpperCase();
    if (j === 'UK' || j === 'GBR') return 'uk';
    if (j === 'FR' || j === 'FRA') return 'france';
    if (j === 'DE' || j === 'DEU') return 'germany';
    if (j === 'AE' || j === 'ARE' || j === 'UAE') return 'uae';
    if (j === 'JP' || j === 'JPN') return 'japan';
    if (j === 'BR' || j === 'BRA') return 'brazil';
    if (j === 'SG' || j === 'SGP') return 'singapore';
    const communityPropertyStates = ['AZ', 'CA', 'ID', 'LA', 'NV', 'NM', 'TX', 'WA', 'WI'];
    if (communityPropertyStates.includes(j)) return 'us_community_property';
    return 'us_general';
  }

  _assembleSections(type, params, jurisdiction, jurisdictionKey) {
    const docConfig = DOCUMENT_TYPES[type];
    const sections = {};
    const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    for (const sectionName of docConfig.sections) {
      sections[sectionName] = this._buildSection(type, sectionName, params, jurisdiction, today);
    }

    return sections;
  }

  _buildSection(type, sectionName, params, jurisdiction, today) {
    const builders = {
      header: () => ({
        title: DOCUMENT_TYPES[type].label.toUpperCase(),
        subtitle: params.subtitle || '',
        date: today,
        jurisdiction: jurisdiction,
        documentNumber: `${type.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`
      }),
      recitals: () => ({
        whereas: this._buildRecitals(type, params)
      }),
      definitions: () => ({
        terms: this._buildDefinitions(type, params)
      }),
      operative_provisions: () => ({
        articles: this._buildArticles(type, params)
      }),
      signatures: () => ({
        signatories: this._buildSignatories(type, params),
        date: today,
        requiresNotarization: this._requiresNotarization(type, jurisdiction)
      }),
      witness_attestation: () => ({
        witnessCount: this._getWitnessCount(jurisdiction),
        attestationText: 'We, the undersigned, declare that the person who signed this document did so in our presence, and that we believe them to be of sound mind and acting voluntarily.',
        witnesses: Array.from({ length: this._getWitnessCount(jurisdiction) }, (_, i) => ({ index: i + 1, name: '', signature: '', address: '', date: '' }))
      }),
      notarization: () => ({
        required: this._requiresNotarization(type, jurisdiction),
        text: 'Before me, the undersigned notary public, personally appeared the above-named individual(s), proved to me on the basis of satisfactory evidence to be the person(s) whose name(s) is/are subscribed to the within instrument.',
        notaryFields: { name: '', commission: '', county: '', state: jurisdiction, expiration: '' }
      }),
      trustee_powers: () => ({
        powers: [
          'To invest and reinvest trust funds in any form of property or investment',
          'To sell, exchange, lease, or otherwise dispose of trust property',
          'To borrow money and mortgage or pledge trust property as security',
          'To employ attorneys, accountants, investment advisors, and other agents',
          'To make distributions in cash or in kind',
          'To hold property in the Trustee\'s name or in nominee form',
          'To continue or participate in any business interest',
          'To exercise any option, right, or privilege in connection with trust property',
          'To compromise, contest, or settle any claim by or against the trust'
        ]
      }),
      powers_granted: () => ({
        powers: this._buildPOAPowers(params)
      }),
      limitations: () => ({
        restrictions: [
          'This power of attorney does not authorize the agent to make healthcare decisions',
          'The agent may not change beneficiary designations without written consent',
          'The agent shall not self-deal or engage in transactions that create conflicts of interest'
        ]
      }),
      agent_designation: () => ({
        primaryAgent: params.agent || {},
        alternateAgent: params.alternateAgent || {},
        scope: params.scope || 'comprehensive'
      }),
      treatment_preferences: () => ({
        lifeSustaining: params.lifeSustaining || 'maintain',
        painManagement: params.painManagement || 'maximum_comfort',
        artificialNutrition: params.artificialNutrition || 'physician_discretion',
        resuscitation: params.resuscitation || 'full_code',
        additionalInstructions: params.additionalInstructions || ''
      }),
      organ_donation: () => ({
        isDonor: params.organDonation !== false,
        restrictions: params.organDonationRestrictions || 'none',
        designatedRecipients: params.organDonationRecipients || []
      }),
      executive_summary: () => ({
        overallScore: params.complianceScore || 0,
        status: params.complianceStatus || 'pending',
        keyFindings: params.keyFindings || [],
        reviewDate: today
      }),
      compliance_analysis: () => ({
        categories: params.categoryBreakdown || [],
        methodology: 'Automated compliance verification against applicable federal, state, and local regulations.'
      }),
      findings: () => ({
        issues: params.issues || [],
        warnings: params.warnings || []
      }),
      recommendations: () => ({
        actionItems: params.actionItems || []
      }),
      appendix: () => ({
        applicableRules: params.applicableRules || [],
        references: params.references || []
      }),
      estate_summary: () => ({
        decedent: params.decedent || {},
        totalValue: params.totalValue || 0,
        dateOfDeath: params.dateOfDeath || '',
        jurisdiction: jurisdiction
      }),
      asset_schedule: () => ({
        assets: params.assets || [],
        totalValue: (params.assets || []).reduce((sum, a) => sum + (a.value || 0), 0)
      }),
      deductions: () => ({
        deductions: params.deductions || [],
        totalDeductions: (params.deductions || []).reduce((sum, d) => sum + (d.amount || 0), 0)
      }),
      tax_calculation: () => ({
        grossEstate: params.totalValue || 0,
        deductions: (params.deductions || []).reduce((sum, d) => sum + (d.amount || 0), 0),
        taxableEstate: (params.totalValue || 0) - (params.deductions || []).reduce((sum, d) => sum + (d.amount || 0), 0),
        exemption: params.exemption || 12920000,
        taxDue: Math.max(0, ((params.totalValue || 0) - (params.deductions || []).reduce((sum, d) => sum + (d.amount || 0), 0) - (params.exemption || 12920000)) * 0.40)
      }),
      account_info: () => ({
        accountHolder: params.accountHolder || {},
        accounts: params.accounts || []
      }),
      primary_beneficiaries: () => ({
        beneficiaries: (params.beneficiaries || []).filter(b => b.type === 'primary' || !b.type)
      }),
      contingent_beneficiaries: () => ({
        beneficiaries: (params.beneficiaries || []).filter(b => b.type === 'contingent')
      }),
      wallet_addresses: () => ({
        wallets: params.wallets || []
      }),
      exchange_accounts: () => ({
        exchanges: params.exchanges || []
      }),
      defi_positions: () => ({
        positions: params.defiPositions || []
      }),
      nft_holdings: () => ({
        nfts: params.nfts || []
      }),
      access_instructions: () => ({
        instructions: params.accessInstructions || 'Refer to the encrypted vault for access credentials and recovery phrases.',
        vaultReference: params.vaultId || null
      })
    };

    const builder = builders[sectionName];
    return builder ? { name: sectionName, ...builder() } : { name: sectionName };
  }

  _buildRecitals(type, params) {
    const recitals = [];
    const principalName = params.testator?.name || params.trustor?.name || params.principal?.name || params.decedent?.name || '[PRINCIPAL NAME]';

    switch (type) {
      case 'will':
        recitals.push(`WHEREAS, ${principalName} (hereinafter "Testator"), being of legal age and sound mind, desires to make provisions for the disposition of their estate upon death;`);
        recitals.push('WHEREAS, the Testator hereby revokes all prior wills and codicils;');
        break;
      case 'trust':
        recitals.push(`WHEREAS, ${principalName} (hereinafter "Trustor") desires to create a trust for the benefit of the beneficiaries named herein;`);
        recitals.push(`WHEREAS, the Trustor desires to transfer certain assets to the Trustee to be held, managed, and distributed in accordance with the terms of this Agreement;`);
        break;
      case 'power_of_attorney':
        recitals.push(`WHEREAS, ${principalName} (hereinafter "Principal") desires to appoint an agent to act on their behalf;`);
        recitals.push('WHEREAS, the Principal is currently of sound mind and wishes to plan for potential future incapacity;');
        break;
      case 'healthcare_directive':
        recitals.push(`WHEREAS, ${principalName} (hereinafter "Principal") desires to express their wishes regarding healthcare treatment;`);
        recitals.push('WHEREAS, the Principal desires to designate a healthcare agent to make medical decisions on their behalf if they become unable to do so;');
        break;
      default:
        recitals.push(`WHEREAS, this document is prepared for ${principalName} in accordance with applicable law;`);
    }

    return recitals;
  }

  _buildDefinitions(type, params) {
    const definitions = {
      Estate: 'All property, assets, and interests owned by the decedent at the time of death, including digital assets and cryptocurrency holdings.',
      Beneficiary: 'Any person or entity designated to receive a share of the estate.',
      Executor: 'The person or entity appointed to administer the estate in accordance with this document.',
      'Digital Assets': 'Cryptocurrency, tokens, NFTs, digital wallets, exchange accounts, DeFi positions, and any other blockchain-based assets.'
    };

    if (type === 'trust') {
      definitions['Trust Property'] = 'All assets transferred to and held by the Trustee under this Agreement.';
      definitions['Trustor'] = 'The person who creates and funds the trust, also known as Grantor or Settlor.';
      definitions['Trustee'] = 'The person or entity responsible for managing trust assets.';
    }

    return definitions;
  }

  _buildArticles(type, params) {
    const articles = [];
    const beneficiaries = params.beneficiaries || [];

    if (type === 'will' || type === 'trust') {
      articles.push({
        number: 'I',
        title: type === 'will' ? 'Revocation of Prior Instruments' : 'Creation of Trust',
        content: type === 'will'
          ? 'I hereby revoke all prior wills, codicils, and testamentary dispositions heretofore made by me.'
          : `The Trustor hereby creates and establishes this Trust, to be known as the "${params.trustName || 'Family Trust'}", effective as of the date first written above.`
      });

      articles.push({
        number: 'II',
        title: type === 'will' ? 'Appointment of Executor' : 'Trust Property',
        content: type === 'will'
          ? `I appoint ${params.executor?.name || '[EXECUTOR NAME]'} as the Executor of this Will with full power and authority to manage my estate.`
          : 'The Trustor transfers the property described in Schedule A to the Trustee, to be held and distributed in accordance with the terms of this Agreement.'
      });

      if (beneficiaries.length > 0) {
        articles.push({
          number: 'III',
          title: 'Distribution of Estate',
          content: 'I direct that my estate be distributed to the following beneficiaries: ' +
            beneficiaries.map(b => `${b.name || 'Unnamed'} (${b.percentage || 0}%)`).join('; ') + '.'
        });
      }
    }

    return articles;
  }

  _buildSignatories(type, params) {
    const signatories = [];
    const roleMap = { will: 'Testator', trust: 'Trustor', power_of_attorney: 'Principal', healthcare_directive: 'Principal' };

    const principalRole = roleMap[type] || 'Signatory';
    const principal = params.testator || params.trustor || params.principal || params.decedent || {};
    signatories.push({ role: principalRole, name: principal.name || '[NAME]', date: '', signature: '' });

    if (type === 'trust' && params.trustee) {
      signatories.push({ role: 'Trustee', name: params.trustee.name || '[TRUSTEE NAME]', date: '', signature: '' });
    }

    return signatories;
  }

  _buildPOAPowers(params) {
    const allPowers = [
      { id: 'financial', label: 'Financial Management', description: 'Manage bank accounts, investments, and financial transactions' },
      { id: 'real_estate', label: 'Real Estate', description: 'Buy, sell, lease, or manage real property' },
      { id: 'tax', label: 'Tax Affairs', description: 'File tax returns and handle tax-related matters' },
      { id: 'legal', label: 'Legal Proceedings', description: 'Initiate or defend legal actions on behalf of the principal' },
      { id: 'business', label: 'Business Operations', description: 'Manage business interests and operations' },
      { id: 'digital_assets', label: 'Digital Assets', description: 'Manage cryptocurrency, tokens, NFTs, and blockchain accounts' },
      { id: 'insurance', label: 'Insurance', description: 'Manage insurance policies and claims' },
      { id: 'government', label: 'Government Benefits', description: 'Apply for and manage government benefits' }
    ];

    const selected = params.selectedPowers || allPowers.map(p => p.id);
    return allPowers.filter(p => selected.includes(p.id));
  }

  _getRequiredClauses(type, jurisdictionKey, params) {
    const requiredIds = REQUIRED_CLAUSES_BY_TYPE[type] || [];
    const clauses = [];
    const jurisdictionClauses = JURISDICTION_CLAUSES[jurisdictionKey] || JURISDICTION_CLAUSES.us_general;
    const baseClauses = { ...JURISDICTION_CLAUSES.us_general, ...jurisdictionClauses };

    for (const clauseId of requiredIds) {
      let text = baseClauses[clauseId] || '';
      text = text.replace('{state}', params.state || params.jurisdiction || '[STATE]');
      text = text.replace('{witnessCount}', String(this._getWitnessCount(params.jurisdiction)));
      clauses.push({ id: clauseId, text, required: true, present: text.length > 0 });
    }

    if (jurisdictionKey === 'us_community_property') {
      for (const [id, text] of Object.entries(JURISDICTION_CLAUSES.us_community_property)) {
        let rendered = text.replace('{state}', params.state || params.jurisdiction || '[STATE]');
        clauses.push({ id, text: rendered, required: true, present: true });
      }
    }

    return clauses;
  }

  _getWitnessCount(jurisdiction) {
    const j = (jurisdiction || '').toUpperCase();
    if (j === 'VT') return 3;
    return 2;
  }

  _requiresNotarization(type, jurisdiction) {
    if (type === 'trust' || type === 'power_of_attorney') return true;
    const j = (jurisdiction || '').toUpperCase();
    if (['FR', 'FRA', 'DE', 'DEU', 'JP', 'JPN', 'BR', 'BRA'].includes(j)) return true;
    return false;
  }

  _renderDocument(type, sections, clauses, params, jurisdiction) {
    const lines = [];
    const header = sections.header;
    lines.push(header.title);
    lines.push('='.repeat(header.title.length));
    lines.push('');
    lines.push(`Date: ${header.date}`);
    lines.push(`Jurisdiction: ${jurisdiction || 'Not specified'}`);
    lines.push(`Document Number: ${header.documentNumber}`);
    lines.push('');

    if (sections.recitals) {
      lines.push('RECITALS');
      lines.push('-'.repeat(8));
      for (const recital of sections.recitals.whereas || []) {
        lines.push(recital);
        lines.push('');
      }
    }

    if (sections.definitions) {
      lines.push('DEFINITIONS');
      lines.push('-'.repeat(11));
      for (const [term, def] of Object.entries(sections.definitions.terms || {})) {
        lines.push(`"${term}" means ${def}`);
        lines.push('');
      }
    }

    if (sections.operative_provisions) {
      lines.push('OPERATIVE PROVISIONS');
      lines.push('-'.repeat(20));
      for (const article of sections.operative_provisions.articles || []) {
        lines.push(`ARTICLE ${article.number}: ${article.title}`);
        lines.push(article.content);
        lines.push('');
      }
    }

    if (clauses.length > 0) {
      lines.push('REQUIRED LEGAL CLAUSES');
      lines.push('-'.repeat(22));
      for (const clause of clauses) {
        lines.push(`[${clause.id.toUpperCase()}]`);
        lines.push(clause.text);
        lines.push('');
      }
    }

    if (sections.signatures) {
      lines.push('SIGNATURES');
      lines.push('-'.repeat(10));
      for (const sig of sections.signatures.signatories || []) {
        lines.push(`${sig.role}: ________________________`);
        lines.push(`Name: ${sig.name}`);
        lines.push(`Date: ________________________`);
        lines.push('');
      }
    }

    lines.push('---');
    lines.push('IMPORTANT NOTICE: This document was generated by HEIR.ES as a draft for review purposes.');
    lines.push('This document should be reviewed by a qualified attorney before execution.');

    return lines.join('\n');
  }

  customizeForJurisdiction(document, jurisdiction) {
    const jurisdictionKey = this._resolveJurisdictionKey(jurisdiction);
    const jurisdictionClauses = JURISDICTION_CLAUSES[jurisdictionKey];

    if (!jurisdictionClauses) return document;

    const updatedClauses = [...document.requiredClauses];

    for (const [id, text] of Object.entries(jurisdictionClauses)) {
      const existingIdx = updatedClauses.findIndex(c => c.id === id);
      const rendered = text.replace('{state}', jurisdiction).replace('{witnessCount}', String(this._getWitnessCount(jurisdiction)));
      if (existingIdx >= 0) {
        updatedClauses[existingIdx] = { ...updatedClauses[existingIdx], text: rendered };
      } else {
        updatedClauses.push({ id, text: rendered, required: true, present: true, addedBy: 'jurisdiction_customization' });
      }
    }

    const updatedSections = { ...document.sections };
    if (updatedSections.witness_attestation) {
      updatedSections.witness_attestation = {
        ...updatedSections.witness_attestation,
        witnessCount: this._getWitnessCount(jurisdiction)
      };
    }
    if (updatedSections.notarization) {
      updatedSections.notarization = {
        ...updatedSections.notarization,
        required: this._requiresNotarization(document.type, jurisdiction)
      };
    }

    return {
      ...document,
      jurisdiction,
      requiredClauses: updatedClauses,
      sections: updatedSections,
      metadata: { ...document.metadata, jurisdictionKey, customizedAt: new Date().toISOString() },
      content: this._renderDocument(document.type, updatedSections, updatedClauses, document.metadata.params, jurisdiction)
    };
  }

  validateLegalLanguage(document) {
    const requiredClauseIds = REQUIRED_CLAUSES_BY_TYPE[document.type] || [];
    const presentClauseIds = new Set(document.requiredClauses.filter(c => c.present).map(c => c.id));
    const missingClauses = requiredClauseIds.filter(id => !presentClauseIds.has(id));

    const sectionNames = Object.keys(document.sections || {});
    const expectedSections = DOCUMENT_TYPES[document.type]?.sections || [];
    const missingSections = expectedSections.filter(s => !sectionNames.includes(s));

    const contentLength = (document.content || '').length;
    const hasSignatureBlock = sectionNames.includes('signatures');
    const hasHeader = sectionNames.includes('header');

    const issues = [];

    for (const clause of missingClauses) {
      issues.push({
        type: 'missing_clause',
        severity: 'high',
        clause,
        message: `Required legal clause "${clause}" is missing from the document.`
      });
    }

    for (const section of missingSections) {
      issues.push({
        type: 'missing_section',
        severity: 'medium',
        section,
        message: `Expected section "${section}" is missing from the document.`
      });
    }

    if (!hasSignatureBlock) {
      issues.push({ type: 'missing_signatures', severity: 'high', message: 'Document lacks a signature block.' });
    }

    if (contentLength < 200) {
      issues.push({ type: 'insufficient_content', severity: 'high', message: 'Document content appears insufficiently detailed.' });
    }

    return {
      valid: issues.filter(i => i.severity === 'high').length === 0,
      issues,
      clausesCoverage: {
        required: requiredClauseIds.length,
        present: requiredClauseIds.length - missingClauses.length,
        missing: missingClauses
      },
      sectionsCoverage: {
        expected: expectedSections.length,
        present: expectedSections.length - missingSections.length,
        missing: missingSections
      }
    };
  }

  translateDocument(document, targetLanguage) {
    if (!SUPPORTED_LANGUAGES[targetLanguage]) {
      throw new Error(`Unsupported language: ${targetLanguage}. Supported: ${Object.keys(SUPPORTED_LANGUAGES).join(', ')}`);
    }

    const translations = {
      es: { will: 'Testamento', trust: 'Fideicomiso', power_of_attorney: 'Poder Notarial', healthcare_directive: 'Directiva Médica', draft_notice: 'AVISO IMPORTANTE: Este documento fue generado por HEIR.ES como borrador para revisión.', recitals: 'CONSIDERANDOS', definitions: 'DEFINICIONES', signatures: 'FIRMAS' },
      fr: { will: 'Testament', trust: 'Fiducie', power_of_attorney: 'Procuration', healthcare_directive: 'Directive Médicale', draft_notice: 'AVIS IMPORTANT: Ce document a été généré par HEIR.ES comme brouillon pour examen.', recitals: 'CONSIDÉRANTS', definitions: 'DÉFINITIONS', signatures: 'SIGNATURES' },
      de: { will: 'Testament', trust: 'Treuhandvertrag', power_of_attorney: 'Vollmacht', healthcare_directive: 'Patientenverfügung', draft_notice: 'WICHTIGER HINWEIS: Dieses Dokument wurde von HEIR.ES als Entwurf zur Überprüfung erstellt.', recitals: 'ERWÄGUNGSGRÜNDE', definitions: 'DEFINITIONEN', signatures: 'UNTERSCHRIFTEN' },
      pt: { will: 'Testamento', trust: 'Fideicomisso', power_of_attorney: 'Procuração', healthcare_directive: 'Diretiva de Saúde', draft_notice: 'AVISO IMPORTANTE: Este documento foi gerado pelo HEIR.ES como rascunho para revisão.', recitals: 'CONSIDERANDOS', definitions: 'DEFINIÇÕES', signatures: 'ASSINATURAS' },
      zh: { will: '遗嘱', trust: '信托协议', power_of_attorney: '委托书', healthcare_directive: '医疗指示', draft_notice: '重要通知：本文件由 HEIR.ES 生成，仅供审核参考。', recitals: '鉴于条款', definitions: '定义', signatures: '签名' },
      ja: { will: '遺言書', trust: '信託契約', power_of_attorney: '委任状', healthcare_directive: '医療指示書', draft_notice: '重要通知：この文書は HEIR.ES によって審査用ドラフトとして生成されました。', recitals: '前文', definitions: '定義', signatures: '署名' },
      ar: { will: 'وصية', trust: 'صندوق ائتمان', power_of_attorney: 'توكيل رسمي', healthcare_directive: 'توجيه طبي', draft_notice: 'ملاحظة هامة: تم إنشاء هذا المستند بواسطة HEIR.ES كمسودة للمراجعة.', recitals: 'حيثيات', definitions: 'تعريفات', signatures: 'التوقيعات' }
    };

    const langTranslations = translations[targetLanguage] || {};

    return {
      ...document,
      language: targetLanguage,
      translatedTitle: langTranslations[document.type] || document.typeLabel,
      translatedNotice: langTranslations.draft_notice || 'IMPORTANT: This document is a draft generated by HEIR.ES for review purposes.',
      translatedSectionLabels: {
        recitals: langTranslations.recitals || 'RECITALS',
        definitions: langTranslations.definitions || 'DEFINITIONS',
        signatures: langTranslations.signatures || 'SIGNATURES'
      },
      metadata: {
        ...document.metadata,
        originalLanguage: document.language || 'en',
        translatedAt: new Date().toISOString(),
        translationMethod: 'template_based',
        translationDisclaimer: 'This translation is provided for reference purposes. Legal documents should be prepared in the official language of the applicable jurisdiction and reviewed by a qualified attorney.'
      }
    };
  }

  compareVersions(docA, docB) {
    const diffs = [];

    if (docA.type !== docB.type) {
      diffs.push({ field: 'type', oldValue: docA.type, newValue: docB.type, significance: 'major' });
    }

    if (docA.jurisdiction !== docB.jurisdiction) {
      diffs.push({ field: 'jurisdiction', oldValue: docA.jurisdiction, newValue: docB.jurisdiction, significance: 'major' });
    }

    const sectionsA = Object.keys(docA.sections || {});
    const sectionsB = Object.keys(docB.sections || {});
    const addedSections = sectionsB.filter(s => !sectionsA.includes(s));
    const removedSections = sectionsA.filter(s => !sectionsB.includes(s));

    for (const section of addedSections) {
      diffs.push({ field: `sections.${section}`, change: 'added', significance: 'medium' });
    }
    for (const section of removedSections) {
      diffs.push({ field: `sections.${section}`, change: 'removed', significance: 'medium' });
    }

    const clausesA = new Set((docA.requiredClauses || []).map(c => c.id));
    const clausesB = new Set((docB.requiredClauses || []).map(c => c.id));

    for (const clause of clausesB) {
      if (!clausesA.has(clause)) {
        diffs.push({ field: `clauses.${clause}`, change: 'added', significance: 'high' });
      }
    }
    for (const clause of clausesA) {
      if (!clausesB.has(clause)) {
        diffs.push({ field: `clauses.${clause}`, change: 'removed', significance: 'high' });
      }
    }

    const contentChanged = docA.content !== docB.content;

    return {
      documentA: { id: docA.id, version: docA.version, createdAt: docA.createdAt },
      documentB: { id: docB.id, version: docB.version, createdAt: docB.createdAt },
      totalDifferences: diffs.length,
      contentChanged,
      differences: diffs,
      summary: diffs.length === 0
        ? 'Documents are identical.'
        : `Found ${diffs.length} difference(s): ${diffs.filter(d => d.significance === 'major').length} major, ${diffs.filter(d => d.significance === 'high').length} high, ${diffs.filter(d => d.significance === 'medium').length} medium.`
    };
  }

  getRequiredDocuments(estate) {
    const required = [];
    const jurisdiction = estate.state || estate.jurisdiction;

    required.push({ type: 'will', priority: 'critical', reason: 'Foundational estate planning document required in all jurisdictions.' });

    if (estate.totalValue > 100000) {
      required.push({ type: 'trust', priority: 'high', reason: 'Recommended for estates over $100,000 to avoid probate and provide asset protection.' });
    }

    required.push({ type: 'power_of_attorney', priority: 'critical', reason: 'Required to designate financial decision-making authority in case of incapacity.' });
    required.push({ type: 'healthcare_directive', priority: 'critical', reason: 'Required to designate healthcare decision-making authority and express treatment preferences.' });

    if (estate.totalValue >= 12920000) {
      required.push({ type: 'tax_return', priority: 'high', reason: 'Federal estate tax return (Form 706) required for estates exceeding the federal exemption.' });
    }

    const stateData = this._getStateData(jurisdiction);
    if (stateData?.hasEstateTax && estate.totalValue >= stateData.exemption) {
      required.push({ type: 'tax_return', priority: 'high', reason: `State estate tax return required in ${stateData.name}.`, variant: 'state' });
    }

    required.push({ type: 'beneficiary_designation', priority: 'high', reason: 'Ensures proper beneficiary designations on all accounts.' });

    if ((estate.assets || []).some(a => a.type === 'crypto' || a.type === 'nft' || a.type === 'defi')) {
      required.push({ type: 'digital_asset_list', priority: 'high', reason: 'Inventory of digital assets with access instructions is essential for crypto estates.' });
    }

    const existingTypes = new Set((estate.documents || []).map(d => d.type));
    for (const doc of required) {
      doc.exists = existingTypes.has(doc.type);
      doc.label = DOCUMENT_TYPES[doc.type]?.label || doc.type;
    }

    return required;
  }

  _getStateData(jurisdiction) {
    const stateMap = {
      CT: { name: 'Connecticut', hasEstateTax: true, exemption: 12920000 },
      DC: { name: 'DC', hasEstateTax: true, exemption: 4528800 },
      HI: { name: 'Hawaii', hasEstateTax: true, exemption: 5490000 },
      IL: { name: 'Illinois', hasEstateTax: true, exemption: 4000000 },
      ME: { name: 'Maine', hasEstateTax: true, exemption: 6410000 },
      MD: { name: 'Maryland', hasEstateTax: true, exemption: 5000000 },
      MA: { name: 'Massachusetts', hasEstateTax: true, exemption: 2000000 },
      MN: { name: 'Minnesota', hasEstateTax: true, exemption: 3000000 },
      NY: { name: 'New York', hasEstateTax: true, exemption: 6940000 },
      OR: { name: 'Oregon', hasEstateTax: true, exemption: 1000000 },
      RI: { name: 'Rhode Island', hasEstateTax: true, exemption: 1774583 },
      VT: { name: 'Vermont', hasEstateTax: true, exemption: 5000000 },
      WA: { name: 'Washington', hasEstateTax: true, exemption: 2193000 }
    };
    return stateMap[jurisdiction] || null;
  }

  generateComplianceChecklist(estate) {
    const requiredDocs = this.getRequiredDocuments(estate);
    const jurisdiction = estate.state || estate.jurisdiction;
    const checklist = [];

    for (const doc of requiredDocs) {
      checklist.push({
        id: `doc-${doc.type}`,
        category: 'documentation',
        item: `Prepare ${doc.label}`,
        description: doc.reason,
        priority: doc.priority,
        completed: doc.exists,
        jurisdictionSpecific: false
      });
    }

    checklist.push({
      id: 'review-beneficiaries',
      category: 'beneficiary_management',
      item: 'Review and update beneficiary designations',
      description: 'Ensure all accounts have current, accurate beneficiary designations.',
      priority: 'high',
      completed: false,
      jurisdictionSpecific: false
    });

    checklist.push({
      id: 'verify-distribution',
      category: 'distribution',
      item: 'Verify distribution percentages total 100%',
      description: 'Confirm that beneficiary shares sum to exactly 100%.',
      priority: 'critical',
      completed: (estate.beneficiaries || []).reduce((s, b) => s + (b.percentage || 0), 0) === 100,
      jurisdictionSpecific: false
    });

    if (estate.dateOfDeath) {
      const dod = new Date(estate.dateOfDeath);
      const deadlines = [
        { months: 3, item: 'File petition for probate', id: 'probate-petition' },
        { months: 4, item: 'File estate inventory', id: 'estate-inventory' },
        { months: 9, item: 'File federal estate tax return', id: 'federal-tax' },
        { months: 9, item: 'File state estate tax return', id: 'state-tax' },
        { months: 12, item: 'File final estate accounting', id: 'final-accounting' }
      ];

      for (const dl of deadlines) {
        const dueDate = new Date(dod);
        dueDate.setMonth(dueDate.getMonth() + dl.months);
        checklist.push({
          id: dl.id,
          category: 'filing',
          item: dl.item,
          description: `Due by ${dueDate.toLocaleDateString()}`,
          priority: new Date() > dueDate ? 'critical' : 'high',
          completed: estate.filings?.[dl.id]?.completed || false,
          deadline: dueDate.toISOString(),
          jurisdictionSpecific: dl.id.includes('state')
        });
      }
    }

    return {
      estateId: estate.id,
      jurisdiction,
      generatedAt: new Date().toISOString(),
      totalItems: checklist.length,
      completedItems: checklist.filter(c => c.completed).length,
      completionPercentage: checklist.length > 0
        ? Math.round((checklist.filter(c => c.completed).length / checklist.length) * 100)
        : 0,
      items: checklist
    };
  }
}

export { DOCUMENT_TYPES, SUPPORTED_LANGUAGES, JURISDICTION_CLAUSES };
export default DocumentGeneratorAI;
