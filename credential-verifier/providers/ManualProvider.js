/**
 * ManualProvider
 * 
 * Fallback provider that escalates all verifications to manual review.
 * Used when no automated provider is available for a credential type.
 */

import BaseProvider from './BaseProvider.js';

export default class ManualProvider extends BaseProvider {
  constructor() {
    super({
      name: 'manual',
      displayName: 'Manual Review',
      supportedTypes: ['*'], // Supports all types as fallback
      supportedJurisdictions: ['*'] // Supports all jurisdictions
    });
  }
  
  /**
   * Manual provider can verify anything (by escalating to humans)
   */
  canVerify(credentialType, jurisdiction) {
    return true;
  }
  
  /**
   * Always escalates to manual review
   */
  async verify(params) {
    const { credentialType, licenseNumber, jurisdiction, applicantName } = params;
    
    console.log(`[ManualProvider] Escalating ${credentialType} verification to manual review`);
    console.log(`  License: ${licenseNumber}`);
    console.log(`  Jurisdiction: ${jurisdiction.country}${jurisdiction.state ? `-${jurisdiction.state}` : ''}`);
    console.log(`  Applicant: ${applicantName?.firstName} ${applicantName?.lastName}`);
    
    // Determine reason based on credential type and jurisdiction
    const reason = this.getEscalationReason(credentialType, jurisdiction);
    
    return this.manualReviewResult(reason);
  }
  
  /**
   * Get appropriate escalation reason
   */
  getEscalationReason(credentialType, jurisdiction) {
    const reasons = {
      bar_license: {
        default: 'Bar license verification requires manual review - no automated provider available for this jurisdiction',
        US: 'State bar verification pending automated scraper implementation'
      },
      cpa_license: {
        default: 'CPA license verification requires manual review - international jurisdiction',
        US: 'CPAverify integration pending'
      },
      cfp_certification: {
        default: 'CFP certification verification requires manual review - international certification',
        US: 'CFP Board integration pending'
      },
      insurance_license: {
        default: 'Insurance license verification requires manual review - no automated provider available'
      },
      finra_registration: {
        default: 'FINRA registration verification requires manual review - BrokerCheck integration pending'
      },
      notary_commission: {
        default: 'Notary commission verification requires manual review'
      },
      islamic_finance_cert: {
        default: 'Islamic finance certification verification requires manual review - specialized credential'
      }
    };
    
    const typeReasons = reasons[credentialType] || { default: 'Credential type requires manual verification' };
    
    return typeReasons[jurisdiction?.country] || typeReasons.default;
  }
}

