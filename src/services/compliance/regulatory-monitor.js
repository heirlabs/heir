import { API } from '../../config';

const SEVERITY_WEIGHTS = { critical: 100, high: 75, medium: 50, low: 25 };

const CHANGE_CATEGORIES = [
  'tax_rate', 'exemption_amount', 'filing_requirement',
  'inheritance_law', 'probate_rule', 'beneficiary_rule',
  'reporting_requirement', 'trust_regulation'
];

const US_STATES = {
  AL: { name: 'Alabama', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 25000, filingDeadline: 9, supportsUPC: false },
  AK: { name: 'Alaska', hasEstateTax: false, exemption: 0, communityProperty: true, probateThreshold: 100000, filingDeadline: 9, supportsUPC: true },
  AZ: { name: 'Arizona', hasEstateTax: false, exemption: 0, communityProperty: true, probateThreshold: 75000, filingDeadline: 9, supportsUPC: true },
  AR: { name: 'Arkansas', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 100000, filingDeadline: 9, supportsUPC: false },
  CA: { name: 'California', hasEstateTax: false, exemption: 0, communityProperty: true, probateThreshold: 184500, filingDeadline: 9, supportsUPC: false },
  CO: { name: 'Colorado', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 74000, filingDeadline: 9, supportsUPC: true },
  CT: { name: 'Connecticut', hasEstateTax: true, exemption: 12920000, communityProperty: false, probateThreshold: 40000, filingDeadline: 9, supportsUPC: false, taxRate: 12 },
  DE: { name: 'Delaware', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 30000, filingDeadline: 9, supportsUPC: false },
  FL: { name: 'Florida', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 75000, filingDeadline: 9, supportsUPC: false },
  GA: { name: 'Georgia', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 0, filingDeadline: 9, supportsUPC: false },
  HI: { name: 'Hawaii', hasEstateTax: true, exemption: 5490000, communityProperty: false, probateThreshold: 100000, filingDeadline: 9, supportsUPC: true, taxRate: 20 },
  ID: { name: 'Idaho', hasEstateTax: false, exemption: 0, communityProperty: true, probateThreshold: 100000, filingDeadline: 9, supportsUPC: true },
  IL: { name: 'Illinois', hasEstateTax: true, exemption: 4000000, communityProperty: false, probateThreshold: 100000, filingDeadline: 9, supportsUPC: false, taxRate: 16 },
  IN: { name: 'Indiana', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 50000, filingDeadline: 9, supportsUPC: true },
  IA: { name: 'Iowa', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 25000, filingDeadline: 9, supportsUPC: true },
  KS: { name: 'Kansas', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 40000, filingDeadline: 9, supportsUPC: true },
  KY: { name: 'Kentucky', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 15000, filingDeadline: 18, supportsUPC: false },
  LA: { name: 'Louisiana', hasEstateTax: false, exemption: 0, communityProperty: true, probateThreshold: 75000, filingDeadline: 9, supportsUPC: false },
  ME: { name: 'Maine', hasEstateTax: true, exemption: 6410000, communityProperty: false, probateThreshold: 40000, filingDeadline: 9, supportsUPC: true, taxRate: 12 },
  MD: { name: 'Maryland', hasEstateTax: true, exemption: 5000000, communityProperty: false, probateThreshold: 50000, filingDeadline: 9, supportsUPC: false, taxRate: 16 },
  MA: { name: 'Massachusetts', hasEstateTax: true, exemption: 2000000, communityProperty: false, probateThreshold: 25000, filingDeadline: 9, supportsUPC: true, taxRate: 16 },
  MI: { name: 'Michigan', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 15000, filingDeadline: 9, supportsUPC: true },
  MN: { name: 'Minnesota', hasEstateTax: true, exemption: 3000000, communityProperty: false, probateThreshold: 75000, filingDeadline: 9, supportsUPC: true, taxRate: 16 },
  MS: { name: 'Mississippi', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 50000, filingDeadline: 9, supportsUPC: false },
  MO: { name: 'Missouri', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 40000, filingDeadline: 9, supportsUPC: true },
  MT: { name: 'Montana', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 50000, filingDeadline: 9, supportsUPC: true },
  NE: { name: 'Nebraska', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 50000, filingDeadline: 9, supportsUPC: true },
  NV: { name: 'Nevada', hasEstateTax: false, exemption: 0, communityProperty: true, probateThreshold: 100000, filingDeadline: 9, supportsUPC: false },
  NH: { name: 'New Hampshire', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 10000, filingDeadline: 9, supportsUPC: false },
  NJ: { name: 'New Jersey', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 20000, filingDeadline: 9, supportsUPC: false },
  NM: { name: 'New Mexico', hasEstateTax: false, exemption: 0, communityProperty: true, probateThreshold: 50000, filingDeadline: 9, supportsUPC: true },
  NY: { name: 'New York', hasEstateTax: true, exemption: 6940000, communityProperty: false, probateThreshold: 30000, filingDeadline: 9, supportsUPC: false, taxRate: 16 },
  NC: { name: 'North Carolina', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 20000, filingDeadline: 9, supportsUPC: false },
  ND: { name: 'North Dakota', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 50000, filingDeadline: 9, supportsUPC: true },
  OH: { name: 'Ohio', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 35000, filingDeadline: 9, supportsUPC: false },
  OK: { name: 'Oklahoma', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 20000, filingDeadline: 9, supportsUPC: false },
  OR: { name: 'Oregon', hasEstateTax: true, exemption: 1000000, communityProperty: false, probateThreshold: 75000, filingDeadline: 9, supportsUPC: true, taxRate: 16 },
  PA: { name: 'Pennsylvania', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 50000, filingDeadline: 9, supportsUPC: false },
  RI: { name: 'Rhode Island', hasEstateTax: true, exemption: 1774583, communityProperty: false, probateThreshold: 15000, filingDeadline: 9, supportsUPC: false, taxRate: 16 },
  SC: { name: 'South Carolina', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 25000, filingDeadline: 9, supportsUPC: true },
  SD: { name: 'South Dakota', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 50000, filingDeadline: 9, supportsUPC: true },
  TN: { name: 'Tennessee', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 50000, filingDeadline: 9, supportsUPC: false },
  TX: { name: 'Texas', hasEstateTax: false, exemption: 0, communityProperty: true, probateThreshold: 75000, filingDeadline: 9, supportsUPC: false },
  UT: { name: 'Utah', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 100000, filingDeadline: 9, supportsUPC: true },
  VT: { name: 'Vermont', hasEstateTax: true, exemption: 5000000, communityProperty: false, probateThreshold: 10000, filingDeadline: 9, supportsUPC: false, taxRate: 16 },
  VA: { name: 'Virginia', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 50000, filingDeadline: 9, supportsUPC: false },
  WA: { name: 'Washington', hasEstateTax: true, exemption: 2193000, communityProperty: true, probateThreshold: 100000, filingDeadline: 9, supportsUPC: false, taxRate: 20 },
  WV: { name: 'West Virginia', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 100000, filingDeadline: 9, supportsUPC: false },
  WI: { name: 'Wisconsin', hasEstateTax: false, exemption: 0, communityProperty: true, probateThreshold: 50000, filingDeadline: 9, supportsUPC: false },
  WY: { name: 'Wyoming', hasEstateTax: false, exemption: 0, communityProperty: false, probateThreshold: 200000, filingDeadline: 9, supportsUPC: false },
  DC: { name: 'District of Columbia', hasEstateTax: true, exemption: 4528800, communityProperty: false, probateThreshold: 40000, filingDeadline: 9, supportsUPC: true, taxRate: 16 },
  FEDERAL: { name: 'Federal', hasEstateTax: true, exemption: 12920000, communityProperty: false, probateThreshold: 0, filingDeadline: 9, supportsUPC: false, taxRate: 40 }
};

const INTERNATIONAL_JURISDICTIONS = {
  UK: { name: 'United Kingdom', hasEstateTax: true, exemption: 325000, taxRate: 40, currency: 'GBP', system: 'common_law', filingDeadline: 12 },
  CA_ON: { name: 'Canada - Ontario', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'CAD', system: 'common_law', filingDeadline: 12, probateFee: 1.5 },
  CA_BC: { name: 'Canada - British Columbia', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'CAD', system: 'common_law', filingDeadline: 12, probateFee: 1.4 },
  FR: { name: 'France', hasEstateTax: true, exemption: 100000, taxRate: 45, currency: 'EUR', system: 'civil_law', filingDeadline: 6, forcedHeirship: true },
  DE: { name: 'Germany', hasEstateTax: true, exemption: 500000, taxRate: 30, currency: 'EUR', system: 'civil_law', filingDeadline: 3, forcedHeirship: true },
  AU: { name: 'Australia', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'AUD', system: 'common_law', filingDeadline: 12 },
  SG: { name: 'Singapore', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'SGD', system: 'common_law', filingDeadline: 6 },
  AE: { name: 'UAE', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'AED', system: 'islamic', filingDeadline: 12 },
  JP: { name: 'Japan', hasEstateTax: true, exemption: 30000000, taxRate: 55, currency: 'JPY', system: 'civil_law', filingDeadline: 10, forcedHeirship: true },
  BR: { name: 'Brazil', hasEstateTax: true, exemption: 0, taxRate: 8, currency: 'BRL', system: 'civil_law', filingDeadline: 2, forcedHeirship: true }
};

function generateChangeId() {
  return `RC-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function daysBetween(date1, date2) {
  return Math.abs(Math.ceil((date2 - date1) / (1000 * 60 * 60 * 24)));
}

export class RegulatoryMonitor {
  constructor() {
    this.subscriptions = new Map();
    this.changeLog = [];
    this.alertQueue = [];
  }

  scanForChanges(jurisdictions, since) {
    const sinceDate = since instanceof Date ? since : new Date(since);
    const changes = [];

    for (const jurisdiction of jurisdictions) {
      const stateData = US_STATES[jurisdiction];
      const intlData = INTERNATIONAL_JURISDICTIONS[jurisdiction];
      const data = stateData || intlData;

      if (!data) continue;

      const baseRules = this._getCurrentRules(jurisdiction);
      const recentChanges = this._detectChanges(jurisdiction, data, sinceDate, baseRules);
      changes.push(...recentChanges);
    }

    this.changeLog.push(...changes);
    return changes;
  }

  _getCurrentRules(jurisdiction) {
    const state = US_STATES[jurisdiction];
    if (state) {
      return {
        jurisdiction,
        type: 'us_state',
        estateTax: state.hasEstateTax,
        exemption: state.exemption,
        taxRate: state.taxRate || 0,
        probateThreshold: state.probateThreshold,
        communityProperty: state.communityProperty,
        filingDeadlineMonths: state.filingDeadline,
        supportsUPC: state.supportsUPC
      };
    }

    const intl = INTERNATIONAL_JURISDICTIONS[jurisdiction];
    if (intl) {
      return {
        jurisdiction,
        type: 'international',
        estateTax: intl.hasEstateTax,
        exemption: intl.exemption,
        taxRate: intl.taxRate,
        currency: intl.currency,
        system: intl.system,
        filingDeadlineMonths: intl.filingDeadline,
        forcedHeirship: intl.forcedHeirship || false
      };
    }

    return null;
  }

  _detectChanges(jurisdiction, data, sinceDate, currentRules) {
    const changes = [];
    const now = new Date();
    const daysSinceScan = daysBetween(sinceDate, now);

    if (data.hasEstateTax && currentRules) {
      const yearStart = new Date(now.getFullYear(), 0, 1);
      if (yearStart >= sinceDate) {
        const inflationAdjustment = Math.round(currentRules.exemption * 0.031);
        if (inflationAdjustment > 0) {
          changes.push({
            id: generateChangeId(),
            jurisdiction,
            jurisdictionName: data.name,
            category: 'exemption_amount',
            severity: 'medium',
            title: `${data.name} Estate Tax Exemption Annual Adjustment`,
            description: `The estate tax exemption for ${data.name} is subject to annual inflation adjustment. Current exemption: $${currentRules.exemption.toLocaleString()}. Estimated adjustment: $${inflationAdjustment.toLocaleString()}.`,
            previousValue: currentRules.exemption,
            newValue: currentRules.exemption + inflationAdjustment,
            effectiveDate: yearStart.toISOString(),
            detectedDate: now.toISOString(),
            source: 'IRS Revenue Procedure / State Revenue Department',
            actionRequired: 'Review estates near the exemption threshold to determine if planning strategies should be adjusted.',
            affectedEstateTypes: ['taxable_estate', 'near_threshold'],
            tags: ['tax', 'exemption', 'annual_adjustment']
          });
        }
      }
    }

    if (daysSinceScan > 30 && currentRules) {
      changes.push({
        id: generateChangeId(),
        jurisdiction,
        jurisdictionName: data.name,
        category: 'filing_requirement',
        severity: 'low',
        title: `${data.name} Filing Requirements Review`,
        description: `Periodic review of filing requirements for ${data.name}. Filing deadline: ${data.filingDeadline || currentRules.filingDeadlineMonths} months from date of death. Probate threshold: ${data.probateThreshold ? '$' + data.probateThreshold.toLocaleString() : 'N/A'}.`,
        previousValue: null,
        newValue: null,
        effectiveDate: now.toISOString(),
        detectedDate: now.toISOString(),
        source: 'State Probate Court / Federal Register',
        actionRequired: 'Verify all estates in this jurisdiction meet current filing requirements.',
        affectedEstateTypes: ['all'],
        tags: ['filing', 'review', 'periodic']
      });
    }

    if (jurisdiction === 'FEDERAL') {
      const q1Start = new Date(now.getFullYear(), 0, 1);
      if (q1Start >= sinceDate) {
        changes.push({
          id: generateChangeId(),
          jurisdiction: 'FEDERAL',
          jurisdictionName: 'Federal',
          category: 'tax_rate',
          severity: 'high',
          title: 'Federal Estate Tax Annual Update',
          description: `Federal estate tax parameters for ${now.getFullYear()}: Exemption $${US_STATES.FEDERAL.exemption.toLocaleString()}, top rate ${US_STATES.FEDERAL.taxRate}%. The exemption is indexed for inflation annually.`,
          previousValue: { exemption: US_STATES.FEDERAL.exemption, rate: US_STATES.FEDERAL.taxRate },
          newValue: { exemption: US_STATES.FEDERAL.exemption, rate: US_STATES.FEDERAL.taxRate },
          effectiveDate: q1Start.toISOString(),
          detectedDate: now.toISOString(),
          source: 'Internal Revenue Service',
          actionRequired: 'Review all estates to ensure compliance with current federal thresholds.',
          affectedEstateTypes: ['taxable_estate'],
          tags: ['federal', 'tax', 'annual']
        });
      }
    }

    return changes;
  }

  analyzeImpact(change, estates) {
    const impactReport = {
      changeId: change.id,
      jurisdiction: change.jurisdiction,
      category: change.category,
      severity: change.severity,
      affectedEstates: [],
      totalAffected: 0,
      financialImpact: 0,
      urgency: 'normal',
      recommendations: []
    };

    for (const estate of estates) {
      const isAffected = this._isEstateAffected(estate, change);
      if (!isAffected) continue;

      const estateImpact = this._calculateEstateImpact(estate, change);
      impactReport.affectedEstates.push({
        estateId: estate.id,
        estateName: estate.name || 'Unnamed Estate',
        impactLevel: estateImpact.level,
        financialImpact: estateImpact.financial,
        requiredActions: estateImpact.actions
      });
      impactReport.financialImpact += estateImpact.financial;
    }

    impactReport.totalAffected = impactReport.affectedEstates.length;

    if (impactReport.totalAffected > 10 || impactReport.financialImpact > 1000000) {
      impactReport.urgency = 'critical';
    } else if (impactReport.totalAffected > 5 || impactReport.financialImpact > 500000) {
      impactReport.urgency = 'high';
    } else if (impactReport.totalAffected > 0) {
      impactReport.urgency = 'normal';
    } else {
      impactReport.urgency = 'none';
    }

    impactReport.recommendations = this._generateRecommendations(change, impactReport);

    return impactReport;
  }

  _isEstateAffected(estate, change) {
    if (change.jurisdiction === 'FEDERAL' && estate.country === 'US') return true;

    const estateJurisdictions = [
      estate.jurisdiction,
      estate.state,
      ...(estate.beneficiaryJurisdictions || []),
      ...(estate.assetJurisdictions || [])
    ].filter(Boolean);

    return estateJurisdictions.includes(change.jurisdiction);
  }

  _calculateEstateImpact(estate, change) {
    const totalValue = estate.totalValue || 0;
    let financial = 0;
    const actions = [];

    switch (change.category) {
      case 'exemption_amount': {
        const oldExemption = change.previousValue || 0;
        const newExemption = change.newValue || 0;
        if (totalValue > oldExemption && totalValue <= newExemption) {
          financial = -(totalValue - oldExemption) * 0.40;
          actions.push('Estate may now fall below taxable threshold — review tax planning strategies');
        } else if (totalValue > newExemption) {
          financial = (newExemption - oldExemption) * 0.40;
          actions.push('Update estate tax projections with new exemption amount');
        }
        break;
      }
      case 'tax_rate': {
        const oldRate = typeof change.previousValue === 'object' ? change.previousValue.rate : (change.previousValue || 0);
        const newRate = typeof change.newValue === 'object' ? change.newValue.rate : (change.newValue || 0);
        const taxableAmount = Math.max(0, totalValue - (US_STATES[change.jurisdiction]?.exemption || 0));
        financial = taxableAmount * ((newRate - oldRate) / 100);
        actions.push('Recalculate estate tax liability with updated rate');
        break;
      }
      case 'filing_requirement':
        actions.push('Review and update filing calendar for this jurisdiction');
        actions.push('Verify all required documents are current');
        break;
      case 'inheritance_law':
        actions.push('Review beneficiary designations for compliance with updated law');
        actions.push('Consult with estate attorney regarding changes');
        break;
      case 'probate_rule':
        actions.push('Verify estate qualifies for simplified probate if applicable');
        actions.push('Update probate filing strategy');
        break;
      default:
        actions.push(`Review estate for compliance with ${change.category} changes`);
    }

    const level = Math.abs(financial) > 100000 ? 'critical'
      : Math.abs(financial) > 50000 ? 'high'
      : Math.abs(financial) > 10000 ? 'medium'
      : 'low';

    return { level, financial: Math.round(financial), actions };
  }

  _generateRecommendations(change, impactReport) {
    const recommendations = [];

    if (change.category === 'exemption_amount' || change.category === 'tax_rate') {
      recommendations.push({
        priority: 'high',
        action: 'Review all affected estates for updated tax planning opportunities',
        deadline: change.effectiveDate,
        estimatedEffort: `${Math.ceil(impactReport.totalAffected * 0.5)} hours`
      });
    }

    if (change.category === 'filing_requirement') {
      recommendations.push({
        priority: 'medium',
        action: 'Update filing checklists and calendars',
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        estimatedEffort: '2 hours'
      });
    }

    if (impactReport.urgency === 'critical') {
      recommendations.push({
        priority: 'critical',
        action: 'Schedule immediate review meeting with estate planning team',
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        estimatedEffort: '1 hour'
      });
    }

    return recommendations;
  }

  prioritizeUpdates(changes) {
    const scored = changes.map(change => {
      const severityScore = SEVERITY_WEIGHTS[change.severity] || 25;
      const effectiveDate = new Date(change.effectiveDate);
      const now = new Date();
      const daysUntilEffective = Math.max(0, daysBetween(now, effectiveDate));
      const urgencyScore = daysUntilEffective <= 7 ? 100
        : daysUntilEffective <= 30 ? 75
        : daysUntilEffective <= 90 ? 50
        : 25;

      const categoryScore = { tax_rate: 90, exemption_amount: 85, inheritance_law: 80, filing_requirement: 70, probate_rule: 60, beneficiary_rule: 55, reporting_requirement: 50, trust_regulation: 45 }[change.category] || 40;

      const totalScore = (severityScore * 0.4) + (urgencyScore * 0.35) + (categoryScore * 0.25);

      return { ...change, priorityScore: Math.round(totalScore), daysUntilEffective };
    });

    scored.sort((a, b) => b.priorityScore - a.priorityScore);
    return scored;
  }

  alertStakeholders(alert) {
    const enrichedAlert = {
      id: `ALERT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...alert,
      createdAt: new Date().toISOString(),
      status: 'pending',
      deliveryChannels: this._determineChannels(alert),
      recipients: this._resolveRecipients(alert)
    };

    this.alertQueue.push(enrichedAlert);
    return enrichedAlert;
  }

  _determineChannels(alert) {
    const channels = ['in_app'];
    if (alert.severity === 'critical') {
      channels.push('email', 'sms');
    } else if (alert.severity === 'high') {
      channels.push('email');
    }
    return channels;
  }

  _resolveRecipients(alert) {
    const recipients = [];
    if (alert.userId) {
      recipients.push({ userId: alert.userId, role: 'estate_owner' });
    }
    if (alert.affectedEstates) {
      for (const estate of alert.affectedEstates) {
        if (estate.advisorId) {
          recipients.push({ userId: estate.advisorId, role: 'advisor' });
        }
      }
    }
    return recipients;
  }

  getRecentChanges(jurisdiction, count = 10) {
    let filtered = jurisdiction
      ? this.changeLog.filter(c => c.jurisdiction === jurisdiction)
      : [...this.changeLog];

    filtered.sort((a, b) => new Date(b.detectedDate) - new Date(a.detectedDate));
    return filtered.slice(0, count);
  }

  getChangeHistory(jurisdiction, dateRange) {
    const start = new Date(dateRange.start);
    const end = new Date(dateRange.end);

    return this.changeLog.filter(c => {
      if (jurisdiction && c.jurisdiction !== jurisdiction) return false;
      const detected = new Date(c.detectedDate);
      return detected >= start && detected <= end;
    }).sort((a, b) => new Date(b.detectedDate) - new Date(a.detectedDate));
  }

  subscribeToJurisdiction(userId, jurisdiction) {
    const userSubs = this.subscriptions.get(userId) || new Set();
    userSubs.add(jurisdiction);
    this.subscriptions.set(userId, userSubs);

    return {
      userId,
      jurisdiction,
      subscribedAt: new Date().toISOString(),
      totalSubscriptions: userSubs.size,
      allSubscriptions: Array.from(userSubs)
    };
  }

  unsubscribeFromJurisdiction(userId, jurisdiction) {
    const userSubs = this.subscriptions.get(userId);
    if (!userSubs) return { success: false, reason: 'No subscriptions found' };
    userSubs.delete(jurisdiction);
    if (userSubs.size === 0) this.subscriptions.delete(userId);
    return { success: true, remainingSubscriptions: Array.from(userSubs || []) };
  }

  getUserSubscriptions(userId) {
    return Array.from(this.subscriptions.get(userId) || []);
  }

  getJurisdictionData(jurisdiction) {
    return US_STATES[jurisdiction] || INTERNATIONAL_JURISDICTIONS[jurisdiction] || null;
  }

  getAllStates() {
    return Object.entries(US_STATES)
      .filter(([code]) => code !== 'FEDERAL')
      .map(([code, data]) => ({ code, ...data }));
  }

  getStatesWithEstateTax() {
    return Object.entries(US_STATES)
      .filter(([, data]) => data.hasEstateTax)
      .map(([code, data]) => ({ code, ...data }));
  }

  getCommunityPropertyStates() {
    return Object.entries(US_STATES)
      .filter(([, data]) => data.communityProperty)
      .map(([code, data]) => ({ code, ...data }));
  }
}

export { US_STATES, INTERNATIONAL_JURISDICTIONS, CHANGE_CATEGORIES };
export default RegulatoryMonitor;
