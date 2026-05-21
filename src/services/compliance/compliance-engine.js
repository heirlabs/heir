import { US_STATES, INTERNATIONAL_JURISDICTIONS } from './regulatory-monitor';

const RULE_CATEGORIES = [
  'beneficiary_limits', 'asset_restrictions', 'distribution_rules',
  'tax_requirements', 'filing_deadlines', 'reporting_requirements',
  'documentation_requirements', 'witness_requirements'
];

const SCORE_WEIGHTS = {
  tax_compliance: 0.30,
  distribution_rules: 0.25,
  filing_compliance: 0.20,
  beneficiary_rules: 0.15,
  documentation: 0.10
};

const COMPLIANCE_RULES = {
  beneficiary_limits: {
    us_general: {
      maxBeneficiaries: 100,
      minAge: 0,
      allowsMinors: true,
      requiresGuardianForMinors: true,
      allowsEntities: true,
      allowsCharities: true,
      spousalElectiveShare: true
    },
    us_community_property: {
      maxBeneficiaries: 100,
      minAge: 0,
      allowsMinors: true,
      requiresGuardianForMinors: true,
      allowsEntities: true,
      allowsCharities: true,
      spousalElectiveShare: false,
      communityPropertySplit: 0.5
    },
    forced_heirship: {
      maxBeneficiaries: 100,
      minAge: 0,
      allowsMinors: true,
      requiresGuardianForMinors: true,
      reservedPortionChildren: 0.5,
      reservedPortionSpouse: 0.25
    }
  },
  tax_requirements: {
    federal: {
      formRequired: 'IRS Form 706',
      filingThreshold: 12920000,
      topRate: 0.40,
      portabilityAvailable: true,
      gstExemption: 12920000,
      annualGiftExclusion: 18000,
      filingDeadlineMonths: 9,
      extensionAvailableMonths: 6
    },
    state_estate_tax: {
      applicableStates: ['CT', 'DC', 'HI', 'IL', 'ME', 'MD', 'MA', 'MN', 'NY', 'OR', 'RI', 'VT', 'WA'],
      formRequired: 'State Estate Tax Return',
      filingDeadlineMonths: 9
    },
    state_inheritance_tax: {
      applicableStates: ['IA', 'KY', 'MD', 'NE', 'NJ', 'PA'],
      formRequired: 'State Inheritance Tax Return',
      exemptRelationships: ['spouse', 'child'],
      rates: { IA: 15, KY: 16, MD: 10, NE: 18, NJ: 16, PA: 15 }
    }
  },
  filing_deadlines: {
    probate: { deadlineMonths: 3, description: 'File petition for probate' },
    inventory: { deadlineMonths: 4, description: 'File estate inventory with court' },
    creditor_notice: { deadlineDays: 90, description: 'Publish notice to creditors' },
    federal_tax: { deadlineMonths: 9, extensionMonths: 6, description: 'File Form 706' },
    state_tax: { deadlineMonths: 9, description: 'File state estate/inheritance tax return' },
    final_accounting: { deadlineMonths: 12, description: 'File final estate accounting' },
    distribution: { deadlineMonths: 18, description: 'Complete asset distribution' }
  },
  documentation_requirements: {
    will: { required: true, witnesses: 2, notarization: false, selfProving: true },
    trust: { required: false, witnesses: 0, notarization: true, funding: true },
    power_of_attorney: { required: true, witnesses: 2, notarization: true, durable: true },
    healthcare_directive: { required: true, witnesses: 2, notarization: false, hipaaAuth: true },
    beneficiary_designations: { required: true, perAccount: true, reviewFrequency: 'annual' },
    digital_asset_list: { required: false, recommended: true, encryptionRequired: true }
  }
};

function generateIssueId() {
  return `CI-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export class ComplianceEngine {
  constructor() {
    this.complianceHistory = new Map();
    this.scheduledReviews = new Map();
  }

  verifyCompliance(estate) {
    const applicableRules = this.identifyApplicableRules(estate);
    const results = {
      estateId: estate.id,
      timestamp: new Date().toISOString(),
      overallStatus: 'compliant',
      score: 0,
      issues: [],
      warnings: [],
      passed: [],
      ruleResults: {}
    };

    const categoryScores = {
      tax_compliance: this._verifyTaxCompliance(estate, applicableRules),
      distribution_rules: this._verifyDistributionRules(estate, applicableRules),
      filing_compliance: this._verifyFilingCompliance(estate, applicableRules),
      beneficiary_rules: this._verifyBeneficiaryRules(estate, applicableRules),
      documentation: this._verifyDocumentation(estate, applicableRules)
    };

    for (const [category, result] of Object.entries(categoryScores)) {
      results.ruleResults[category] = result;
      results.issues.push(...result.issues);
      results.warnings.push(...result.warnings);
      results.passed.push(...result.passed);
    }

    results.score = this._calculateWeightedScore(categoryScores);

    if (results.issues.some(i => i.severity === 'critical')) {
      results.overallStatus = 'non_compliant';
    } else if (results.issues.length > 0) {
      results.overallStatus = 'needs_attention';
    } else if (results.warnings.length > 0) {
      results.overallStatus = 'compliant_with_warnings';
    }

    this._storeComplianceResult(estate.id, results);

    return results;
  }

  _verifyTaxCompliance(estate, rules) {
    const result = { score: 100, issues: [], warnings: [], passed: [] };
    const totalValue = estate.totalValue || 0;
    const jurisdiction = estate.state || estate.jurisdiction;

    const federalThreshold = COMPLIANCE_RULES.tax_requirements.federal.filingThreshold;
    if (totalValue >= federalThreshold) {
      if (!estate.federalTaxReturn) {
        result.issues.push({
          id: generateIssueId(),
          severity: 'critical',
          category: 'tax_compliance',
          title: 'Federal Estate Tax Return Required',
          description: `Estate value ($${totalValue.toLocaleString()}) exceeds federal filing threshold ($${federalThreshold.toLocaleString()}). IRS Form 706 must be filed.`,
          resolution: 'Prepare and file IRS Form 706 within 9 months of date of death.',
          deadline: this._calculateDeadline(estate.dateOfDeath, 9)
        });
        result.score -= 40;
      } else {
        result.passed.push('Federal estate tax return filed');
      }
    } else {
      result.passed.push('Estate below federal filing threshold');
    }

    const estateTaxStates = COMPLIANCE_RULES.tax_requirements.state_estate_tax.applicableStates;
    if (estateTaxStates.includes(jurisdiction)) {
      const stateData = US_STATES[jurisdiction];
      if (stateData && totalValue >= stateData.exemption) {
        if (!estate.stateTaxReturn) {
          result.issues.push({
            id: generateIssueId(),
            severity: 'high',
            category: 'tax_compliance',
            title: `${stateData.name} Estate Tax Return Required`,
            description: `Estate value exceeds ${stateData.name} exemption of $${stateData.exemption.toLocaleString()}.`,
            resolution: `File state estate tax return for ${stateData.name}.`,
            deadline: this._calculateDeadline(estate.dateOfDeath, stateData.filingDeadline)
          });
          result.score -= 25;
        } else {
          result.passed.push(`${stateData.name} estate tax return filed`);
        }
      }
    }

    const inheritanceTaxStates = COMPLIANCE_RULES.tax_requirements.state_inheritance_tax.applicableStates;
    if (inheritanceTaxStates.includes(jurisdiction)) {
      const nonExemptBeneficiaries = (estate.beneficiaries || []).filter(b => {
        const exempt = COMPLIANCE_RULES.tax_requirements.state_inheritance_tax.exemptRelationships;
        return !exempt.includes(b.relationship);
      });
      if (nonExemptBeneficiaries.length > 0) {
        result.warnings.push({
          id: generateIssueId(),
          severity: 'medium',
          category: 'tax_compliance',
          title: 'State Inheritance Tax May Apply',
          description: `${nonExemptBeneficiaries.length} beneficiary(ies) may be subject to state inheritance tax in ${jurisdiction}.`,
          resolution: 'Review beneficiary relationships and calculate potential inheritance tax liability.'
        });
        result.score -= 10;
      }
    }

    result.score = Math.max(0, result.score);
    return result;
  }

  _verifyDistributionRules(estate, rules) {
    const result = { score: 100, issues: [], warnings: [], passed: [] };
    const beneficiaries = estate.beneficiaries || [];
    const jurisdiction = estate.state || estate.jurisdiction;

    const totalPercentage = beneficiaries.reduce((sum, b) => sum + (b.percentage || 0), 0);
    if (beneficiaries.length > 0 && Math.abs(totalPercentage - 100) > 0.01) {
      result.issues.push({
        id: generateIssueId(),
        severity: 'high',
        category: 'distribution_rules',
        title: 'Distribution Percentages Do Not Total 100%',
        description: `Beneficiary shares total ${totalPercentage}% instead of 100%.`,
        resolution: 'Adjust beneficiary percentages to total exactly 100%.'
      });
      result.score -= 30;
    } else if (beneficiaries.length > 0) {
      result.passed.push('Distribution percentages total 100%');
    }

    const stateData = US_STATES[jurisdiction];
    if (stateData?.communityProperty) {
      const spouse = beneficiaries.find(b => b.relationship === 'spouse');
      if (spouse && spouse.percentage < 50) {
        result.warnings.push({
          id: generateIssueId(),
          severity: 'medium',
          category: 'distribution_rules',
          title: 'Community Property State - Spouse Share Below 50%',
          description: `In community property states like ${stateData.name}, the surviving spouse typically owns 50% of community assets. Current spouse share: ${spouse.percentage}%.`,
          resolution: 'Verify that the distribution properly accounts for community property rights.'
        });
        result.score -= 15;
      }
    }

    const intlData = INTERNATIONAL_JURISDICTIONS[jurisdiction];
    if (intlData?.forcedHeirship) {
      const children = beneficiaries.filter(b => b.relationship === 'child');
      const childrenTotal = children.reduce((sum, b) => sum + (b.percentage || 0), 0);
      const minChildrenShare = COMPLIANCE_RULES.beneficiary_limits.forced_heirship.reservedPortionChildren * 100;
      if (childrenTotal < minChildrenShare) {
        result.issues.push({
          id: generateIssueId(),
          severity: 'critical',
          category: 'distribution_rules',
          title: 'Forced Heirship Violation',
          description: `Children's combined share (${childrenTotal}%) is below the legally required minimum (${minChildrenShare}%) in ${intlData.name}.`,
          resolution: `Increase children's total share to at least ${minChildrenShare}%.`
        });
        result.score -= 40;
      }
    }

    if (beneficiaries.length === 0) {
      result.issues.push({
        id: generateIssueId(),
        severity: 'high',
        category: 'distribution_rules',
        title: 'No Beneficiaries Designated',
        description: 'Estate has no designated beneficiaries. Assets may be distributed via intestacy laws.',
        resolution: 'Add at least one beneficiary to the estate plan.'
      });
      result.score -= 35;
    }

    result.score = Math.max(0, result.score);
    return result;
  }

  _verifyFilingCompliance(estate, rules) {
    const result = { score: 100, issues: [], warnings: [], passed: [] };
    const now = new Date();

    if (!estate.dateOfDeath) {
      result.passed.push('Estate is pre-mortem - no filing deadlines active');
      return result;
    }

    const dod = new Date(estate.dateOfDeath);
    const deadlines = COMPLIANCE_RULES.filing_deadlines;

    for (const [filingType, deadline] of Object.entries(deadlines)) {
      const months = deadline.deadlineMonths || 0;
      const days = deadline.deadlineDays || 0;
      const dueDate = new Date(dod);
      if (months) dueDate.setMonth(dueDate.getMonth() + months);
      if (days) dueDate.setDate(dueDate.getDate() + days);

      const filingStatus = estate.filings?.[filingType];

      if (now > dueDate && !filingStatus?.completed) {
        result.issues.push({
          id: generateIssueId(),
          severity: 'critical',
          category: 'filing_compliance',
          title: `Overdue: ${deadline.description}`,
          description: `The ${filingType} filing was due on ${dueDate.toLocaleDateString()} and has not been completed.`,
          resolution: `Complete and file ${filingType} immediately. Late penalties may apply.`,
          deadline: dueDate.toISOString()
        });
        result.score -= 20;
      } else if (!filingStatus?.completed) {
        const daysUntilDue = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
        if (daysUntilDue <= 30) {
          result.warnings.push({
            id: generateIssueId(),
            severity: 'high',
            category: 'filing_compliance',
            title: `Upcoming: ${deadline.description}`,
            description: `The ${filingType} filing is due in ${daysUntilDue} days (${dueDate.toLocaleDateString()}).`,
            resolution: `Prepare ${filingType} filing before the deadline.`
          });
          result.score -= 5;
        } else {
          result.passed.push(`${deadline.description}: due in ${daysUntilDue} days`);
        }
      } else {
        result.passed.push(`${deadline.description}: completed`);
      }
    }

    result.score = Math.max(0, result.score);
    return result;
  }

  _verifyBeneficiaryRules(estate, rules) {
    const result = { score: 100, issues: [], warnings: [], passed: [] };
    const beneficiaries = estate.beneficiaries || [];
    const jurisdiction = estate.state || estate.jurisdiction;

    const stateData = US_STATES[jurisdiction];
    const ruleSet = stateData?.communityProperty
      ? COMPLIANCE_RULES.beneficiary_limits.us_community_property
      : COMPLIANCE_RULES.beneficiary_limits.us_general;

    if (beneficiaries.length > ruleSet.maxBeneficiaries) {
      result.issues.push({
        id: generateIssueId(),
        severity: 'medium',
        category: 'beneficiary_rules',
        title: 'Exceeds Maximum Beneficiaries',
        description: `Estate has ${beneficiaries.length} beneficiaries, exceeding the maximum of ${ruleSet.maxBeneficiaries}.`,
        resolution: 'Reduce the number of beneficiaries or restructure using trusts.'
      });
      result.score -= 20;
    }

    const minors = beneficiaries.filter(b => {
      if (!b.dateOfBirth) return false;
      const age = Math.floor((Date.now() - new Date(b.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
      return age < 18;
    });

    if (minors.length > 0 && ruleSet.requiresGuardianForMinors) {
      const minorsWithoutGuardian = minors.filter(m => !m.guardianId && !estate.guardians?.length);
      if (minorsWithoutGuardian.length > 0) {
        result.warnings.push({
          id: generateIssueId(),
          severity: 'high',
          category: 'beneficiary_rules',
          title: 'Minor Beneficiaries Without Guardian',
          description: `${minorsWithoutGuardian.length} minor beneficiary(ies) do not have a designated guardian.`,
          resolution: 'Designate a guardian for all minor beneficiaries.'
        });
        result.score -= 15;
      }
    }

    const addressCounts = {};
    for (const b of beneficiaries) {
      if (b.address) {
        addressCounts[b.address] = (addressCounts[b.address] || 0) + 1;
      }
    }
    const duplicates = Object.entries(addressCounts).filter(([, count]) => count > 1);
    if (duplicates.length > 0) {
      result.warnings.push({
        id: generateIssueId(),
        severity: 'medium',
        category: 'beneficiary_rules',
        title: 'Duplicate Beneficiary Addresses',
        description: `${duplicates.length} wallet address(es) appear multiple times in the beneficiary list.`,
        resolution: 'Review and deduplicate beneficiary entries.'
      });
      result.score -= 10;
    }

    result.score = Math.max(0, result.score);
    return result;
  }

  _verifyDocumentation(estate, rules) {
    const result = { score: 100, issues: [], warnings: [], passed: [] };
    const docs = estate.documents || [];
    const docTypes = new Set(docs.map(d => d.type));
    const requirements = COMPLIANCE_RULES.documentation_requirements;

    for (const [docType, req] of Object.entries(requirements)) {
      if (req.required && !docTypes.has(docType)) {
        result.issues.push({
          id: generateIssueId(),
          severity: 'high',
          category: 'documentation',
          title: `Missing Required Document: ${formatDocType(docType)}`,
          description: `A ${formatDocType(docType)} is required but has not been created.`,
          resolution: `Generate or upload a ${formatDocType(docType)} document.`
        });
        result.score -= 20;
      } else if (req.required) {
        result.passed.push(`${formatDocType(docType)}: present`);
      }

      if (req.recommended && !req.required && !docTypes.has(docType)) {
        result.warnings.push({
          id: generateIssueId(),
          severity: 'low',
          category: 'documentation',
          title: `Recommended Document Missing: ${formatDocType(docType)}`,
          description: `A ${formatDocType(docType)} is recommended for comprehensive estate planning.`,
          resolution: `Consider creating a ${formatDocType(docType)}.`
        });
        result.score -= 5;
      }
    }

    const oldDocs = docs.filter(d => {
      if (!d.updatedAt) return false;
      const ageMonths = (Date.now() - new Date(d.updatedAt).getTime()) / (1000 * 60 * 60 * 24 * 30);
      return ageMonths > 24;
    });

    if (oldDocs.length > 0) {
      result.warnings.push({
        id: generateIssueId(),
        severity: 'medium',
        category: 'documentation',
        title: 'Documents Need Review',
        description: `${oldDocs.length} document(s) have not been updated in over 2 years.`,
        resolution: 'Review and update outdated documents to reflect current wishes and circumstances.'
      });
      result.score -= 10;
    }

    result.score = Math.max(0, result.score);
    return result;
  }

  _calculateWeightedScore(categoryScores) {
    let weightedTotal = 0;
    for (const [category, result] of Object.entries(categoryScores)) {
      const weight = SCORE_WEIGHTS[category] || 0;
      weightedTotal += result.score * weight;
    }
    return Math.round(Math.max(0, Math.min(100, weightedTotal)));
  }

  _calculateDeadline(dateOfDeath, months) {
    if (!dateOfDeath) return null;
    const deadline = new Date(dateOfDeath);
    deadline.setMonth(deadline.getMonth() + months);
    return deadline.toISOString();
  }

  _storeComplianceResult(estateId, result) {
    const history = this.complianceHistory.get(estateId) || [];
    history.push({
      timestamp: result.timestamp,
      score: result.score,
      status: result.overallStatus,
      issueCount: result.issues.length,
      warningCount: result.warnings.length
    });
    if (history.length > 100) history.splice(0, history.length - 100);
    this.complianceHistory.set(estateId, history);
  }

  updateCompliance(estate, changes) {
    const updatedEstate = { ...estate };
    const appliedUpdates = [];

    for (const change of changes) {
      switch (change.category) {
        case 'exemption_amount':
          if (change.jurisdiction === 'FEDERAL') {
            updatedEstate.federalExemption = change.newValue;
          } else {
            updatedEstate.stateExemption = change.newValue;
          }
          appliedUpdates.push({ field: 'exemption', oldValue: change.previousValue, newValue: change.newValue, jurisdiction: change.jurisdiction });
          break;
        case 'tax_rate':
          updatedEstate.applicableTaxRate = typeof change.newValue === 'object' ? change.newValue.rate : change.newValue;
          appliedUpdates.push({ field: 'taxRate', oldValue: change.previousValue, newValue: change.newValue, jurisdiction: change.jurisdiction });
          break;
        case 'filing_requirement':
          updatedEstate.filingRequirements = updatedEstate.filingRequirements || {};
          updatedEstate.filingRequirements[change.jurisdiction] = {
            ...updatedEstate.filingRequirements[change.jurisdiction],
            lastUpdated: new Date().toISOString(),
            changeId: change.id
          };
          appliedUpdates.push({ field: 'filingRequirements', jurisdiction: change.jurisdiction });
          break;
      }
    }

    const newComplianceResult = this.verifyCompliance(updatedEstate);

    return {
      estate: updatedEstate,
      appliedUpdates,
      complianceResult: newComplianceResult,
      updatedAt: new Date().toISOString()
    };
  }

  getComplianceScore(estate) {
    const result = this.verifyCompliance(estate);
    return {
      score: result.score,
      status: result.overallStatus,
      breakdown: Object.fromEntries(
        Object.entries(result.ruleResults).map(([cat, r]) => [cat, r.score])
      ),
      issueCount: result.issues.length,
      warningCount: result.warnings.length,
      timestamp: result.timestamp
    };
  }

  getComplianceReport(estate) {
    const result = this.verifyCompliance(estate);
    const jurisdiction = estate.state || estate.jurisdiction;
    const stateData = US_STATES[jurisdiction] || INTERNATIONAL_JURISDICTIONS[jurisdiction];

    return {
      estateId: estate.id,
      estateName: estate.name || 'Unnamed Estate',
      jurisdiction: jurisdiction,
      jurisdictionName: stateData?.name || jurisdiction,
      generatedAt: new Date().toISOString(),
      summary: {
        overallScore: result.score,
        status: result.overallStatus,
        totalIssues: result.issues.length,
        criticalIssues: result.issues.filter(i => i.severity === 'critical').length,
        highIssues: result.issues.filter(i => i.severity === 'high').length,
        warnings: result.warnings.length,
        passedChecks: result.passed.length
      },
      categoryBreakdown: Object.entries(result.ruleResults).map(([category, r]) => ({
        category,
        label: formatCategory(category),
        score: r.score,
        weight: SCORE_WEIGHTS[category],
        weightedScore: Math.round(r.score * (SCORE_WEIGHTS[category] || 0)),
        issues: r.issues,
        warnings: r.warnings,
        passed: r.passed
      })),
      actionItems: this._generateActionItems(result),
      timeline: this.getComplianceHistory(estate.id),
      nextReviewDate: this._calculateNextReview(result),
      applicableRules: this.identifyApplicableRules(estate)
    };
  }

  _generateActionItems(result) {
    const items = [];

    for (const issue of result.issues) {
      items.push({
        id: issue.id,
        priority: issue.severity === 'critical' ? 1 : issue.severity === 'high' ? 2 : 3,
        type: 'issue',
        title: issue.title,
        description: issue.resolution || issue.description,
        category: issue.category,
        deadline: issue.deadline || null,
        status: 'pending'
      });
    }

    for (const warning of result.warnings) {
      items.push({
        id: warning.id,
        priority: 4,
        type: 'warning',
        title: warning.title,
        description: warning.resolution || warning.description,
        category: warning.category,
        deadline: null,
        status: 'pending'
      });
    }

    items.sort((a, b) => a.priority - b.priority);
    return items;
  }

  _calculateNextReview(result) {
    const now = new Date();
    if (result.overallStatus === 'non_compliant') {
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
    }
    if (result.overallStatus === 'needs_attention') {
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
    }
    return new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString();
  }

  identifyApplicableRules(estate) {
    const rules = [];
    const jurisdiction = estate.state || estate.jurisdiction;
    const totalValue = estate.totalValue || 0;
    const stateData = US_STATES[jurisdiction];
    const intlData = INTERNATIONAL_JURISDICTIONS[jurisdiction];

    rules.push({ category: 'documentation_requirements', source: 'universal', rules: COMPLIANCE_RULES.documentation_requirements });

    if (totalValue >= COMPLIANCE_RULES.tax_requirements.federal.filingThreshold) {
      rules.push({ category: 'tax_requirements', source: 'federal', rules: COMPLIANCE_RULES.tax_requirements.federal });
    }

    if (stateData?.hasEstateTax && totalValue >= stateData.exemption) {
      rules.push({ category: 'tax_requirements', source: jurisdiction, rules: { ...COMPLIANCE_RULES.tax_requirements.state_estate_tax, exemption: stateData.exemption, rate: stateData.taxRate } });
    }

    if (COMPLIANCE_RULES.tax_requirements.state_inheritance_tax.applicableStates.includes(jurisdiction)) {
      rules.push({ category: 'tax_requirements', source: `${jurisdiction}_inheritance`, rules: COMPLIANCE_RULES.tax_requirements.state_inheritance_tax });
    }

    if (stateData?.communityProperty) {
      rules.push({ category: 'beneficiary_limits', source: 'community_property', rules: COMPLIANCE_RULES.beneficiary_limits.us_community_property });
    } else if (intlData?.forcedHeirship) {
      rules.push({ category: 'beneficiary_limits', source: 'forced_heirship', rules: COMPLIANCE_RULES.beneficiary_limits.forced_heirship });
    } else {
      rules.push({ category: 'beneficiary_limits', source: 'us_general', rules: COMPLIANCE_RULES.beneficiary_limits.us_general });
    }

    if (estate.dateOfDeath) {
      rules.push({ category: 'filing_deadlines', source: 'general', rules: COMPLIANCE_RULES.filing_deadlines });
    }

    return rules;
  }

  resolveConflicts(rules) {
    const resolved = [];
    const grouped = {};

    for (const rule of rules) {
      if (!grouped[rule.category]) grouped[rule.category] = [];
      grouped[rule.category].push(rule);
    }

    for (const [category, categoryRules] of Object.entries(grouped)) {
      if (categoryRules.length === 1) {
        resolved.push(categoryRules[0]);
        continue;
      }

      const priorityOrder = ['federal', 'state', 'local', 'international', 'universal'];
      categoryRules.sort((a, b) => {
        const aIdx = priorityOrder.indexOf(a.source) === -1 ? 5 : priorityOrder.indexOf(a.source);
        const bIdx = priorityOrder.indexOf(b.source) === -1 ? 5 : priorityOrder.indexOf(b.source);
        return aIdx - bIdx;
      });

      const merged = { category, source: 'resolved', rules: {}, appliedSources: [] };
      for (const rule of categoryRules.reverse()) {
        merged.rules = { ...merged.rules, ...rule.rules };
        merged.appliedSources.push(rule.source);
      }
      merged.appliedSources.reverse();
      resolved.push(merged);
    }

    return resolved;
  }

  getComplianceHistory(estateId) {
    return this.complianceHistory.get(estateId) || [];
  }

  scheduleReview(estateId, date) {
    const reviewDate = date instanceof Date ? date : new Date(date);
    const review = {
      estateId,
      scheduledDate: reviewDate.toISOString(),
      createdAt: new Date().toISOString(),
      status: 'scheduled'
    };

    const reviews = this.scheduledReviews.get(estateId) || [];
    reviews.push(review);
    this.scheduledReviews.set(estateId, reviews);

    return review;
  }

  getScheduledReviews(estateId) {
    return (this.scheduledReviews.get(estateId) || [])
      .filter(r => r.status === 'scheduled' && new Date(r.scheduledDate) >= new Date());
  }
}

function formatDocType(type) {
  const names = {
    will: 'Last Will & Testament',
    trust: 'Trust Agreement',
    power_of_attorney: 'Power of Attorney',
    healthcare_directive: 'Healthcare Directive',
    beneficiary_designations: 'Beneficiary Designations',
    digital_asset_list: 'Digital Asset List'
  };
  return names[type] || type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function formatCategory(category) {
  const names = {
    tax_compliance: 'Tax Compliance',
    distribution_rules: 'Distribution Rules',
    filing_compliance: 'Filing Compliance',
    beneficiary_rules: 'Beneficiary Rules',
    documentation: 'Documentation'
  };
  return names[category] || category;
}

export { COMPLIANCE_RULES, SCORE_WEIGHTS, RULE_CATEGORIES };
export default ComplianceEngine;
