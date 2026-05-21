import React from 'react';

/**
 * Agent credentials and knowledge domains data
 */
const AGENT_CREDENTIALS = {
  lead_wealth_advisor: {
    title: 'Lead Wealth Advisor',
    certifications: ['CFP', 'CFA', 'CPWA'],
    expertise: ['Holistic Planning', 'Team Coordination', 'Client Relations'],
    knowledgeDomains: [
      'Comprehensive estate planning',
      'Multi-generational wealth transfer',
      'Advisory team coordination',
      'Client needs assessment'
    ],
    description: 'Coordinates your consultation and connects you with specialists based on your needs.'
  },
  estate_attorney: {
    title: 'Estate Planning Attorney',
    certifications: ['JD', 'LLM Estate Planning', 'TEP'],
    expertise: ['Wills & Trusts', 'Probate', 'Estate Documents'],
    knowledgeDomains: [
      'Will drafting and execution',
      'Trust formation and administration',
      'Probate avoidance strategies',
      'Power of attorney documents',
      'Healthcare directives'
    ],
    description: 'Explains legal concepts around wills, trusts, probate, and estate documents.'
  },
  tax_specialist: {
    title: 'Tax Specialist',
    certifications: ['CPA', 'MST', 'EA'],
    expertise: ['Estate Tax', 'Gift Tax', 'Income Tax Planning'],
    knowledgeDomains: [
      'Federal estate tax strategies',
      'Gift tax exemptions',
      'Capital gains planning',
      'Charitable deduction optimization',
      'State tax considerations'
    ],
    description: 'Focuses on estate tax, gift tax, and capital gains planning strategies.'
  },
  trust_officer: {
    title: 'Trust Officer',
    certifications: ['CTFA', 'CFP', 'AEP'],
    expertise: ['Trust Administration', 'Fiduciary Duties', 'Distributions'],
    knowledgeDomains: [
      'Trust administration procedures',
      'Trustee responsibilities',
      'Beneficiary distributions',
      'Trust accounting',
      'Fiduciary standards'
    ],
    description: 'Specializes in trust administration, trustee duties, and beneficiary distributions.'
  },
  wealth_manager: {
    title: 'Wealth Manager',
    certifications: ['CFA', 'CFP', 'CIMA'],
    expertise: ['Wealth Preservation', 'Liquidity Planning', 'Asset Protection'],
    knowledgeDomains: [
      'Wealth preservation strategies',
      'Liquidity management',
      'Asset protection planning',
      'Family office services',
      'Risk management'
    ],
    description: 'Specializes in wealth preservation, liquidity strategy, and portfolio health.'
  },
  portfolio_manager: {
    title: 'Portfolio Manager',
    certifications: ['CFA', 'CAIA', 'FRM'],
    expertise: ['Investment Allocation', 'Risk Management', 'Portfolio Construction'],
    knowledgeDomains: [
      'Strategic asset allocation',
      'Portfolio rebalancing',
      'Risk-adjusted returns',
      'Alternative investments',
      'Market analysis'
    ],
    description: 'Discusses investment allocation, risk management, and portfolio construction.'
  },
  family_wealth_strategist: {
    title: 'Family Wealth Strategist',
    certifications: ['CFP', 'ChFC', 'CEPA'],
    expertise: ['Multi-Gen Transfer', 'Family Governance', 'Heir Preparation'],
    knowledgeDomains: [
      'Multi-generational wealth transfer',
      'Family governance structures',
      'Heir education programs',
      'Family meetings facilitation',
      'Values-based planning'
    ],
    description: 'Focuses on multi-generational wealth transfer, family governance, and preparing heirs.'
  },
  business_succession_planner: {
    title: 'Business Succession Planner',
    certifications: ['CEPA', 'CExP', 'CVA'],
    expertise: ['Business Valuation', 'Exit Planning', 'Ownership Transfer'],
    knowledgeDomains: [
      'Business succession planning',
      'Exit strategy development',
      'Buy-sell agreements',
      'Key person planning',
      'ESOP considerations'
    ],
    description: 'Specializes in business ownership transitions and succession planning.'
  },
  philanthropy_advisor: {
    title: 'Philanthropy Advisor',
    certifications: ['CAP', 'CFRE', 'AEP'],
    expertise: ['Charitable Giving', 'Foundations', 'Donor-Advised Funds'],
    knowledgeDomains: [
      'Charitable remainder trusts',
      'Private foundations',
      'Donor-advised funds',
      'Planned giving strategies',
      'Impact investing'
    ],
    description: 'Helps with charitable giving strategies, foundations, and donor-advised funds.'
  },
  private_banker: {
    title: 'Private Banker',
    certifications: ['CFP', 'CPWA', 'CTFA'],
    expertise: ['Banking Solutions', 'Credit Facilities', 'Liquidity'],
    knowledgeDomains: [
      'Private banking services',
      'Credit and lending',
      'Liquidity solutions',
      'Cash management',
      'Specialized financing'
    ],
    description: 'Focuses on banking, credit facilities, and liquidity solutions.'
  },
  digital_assets_specialist: {
    title: 'Digital Assets Specialist',
    certifications: ['CBDC', 'CDAP', 'Blockchain Certified'],
    expertise: ['Cryptocurrency', 'NFTs', 'Blockchain Planning'],
    knowledgeDomains: [
      'Cryptocurrency custody',
      'NFT inheritance planning',
      'Smart contract estates',
      'Digital wallet security',
      'Blockchain-based trusts'
    ],
    description: 'Focuses on cryptocurrency custody, NFT inheritance, and blockchain estate planning.'
  },
  cross_border_specialist: {
    title: 'Cross-Border Specialist',
    certifications: ['TEP', 'LLM International Tax', 'STEP'],
    expertise: ['International Estates', 'Tax Treaties', 'Multi-Jurisdiction'],
    knowledgeDomains: [
      'International estate planning',
      'Tax treaty optimization',
      'Multi-jurisdictional succession',
      'Foreign trust rules',
      'Expatriate planning'
    ],
    description: 'Helps navigate international estate planning and multi-jurisdictional succession.'
  },
  insurance_specialist: {
    title: 'Insurance Specialist',
    certifications: ['CLU', 'ChFC', 'LUTCF'],
    expertise: ['Life Insurance', 'ILITs', 'Estate Liquidity'],
    knowledgeDomains: [
      'Life insurance strategies',
      'Irrevocable life insurance trusts',
      'Estate liquidity planning',
      'Long-term care insurance',
      'Survivorship policies'
    ],
    description: 'Explains how life insurance, ILITs, and annuities support estate planning.'
  },
  real_estate_specialist: {
    title: 'Real Estate Specialist',
    certifications: ['CCIM', 'CPM', 'SIOR'],
    expertise: ['Property Succession', '1031 Exchanges', 'Real Estate Trusts'],
    knowledgeDomains: [
      'Real property titling',
      '1031 exchange strategies',
      'Qualified personal residence trusts',
      'Real estate partnerships',
      'Conservation easements'
    ],
    description: 'Focuses on property titling, 1031 exchanges, and real estate succession.'
  },
  islamic_scholar: {
    title: 'Islamic Finance Scholar',
    certifications: ['CIFE', 'Islamic Finance Diploma', 'Shariah Scholar'],
    expertise: ['Faraid', 'Wasiyyah', 'Shariah Compliance'],
    knowledgeDomains: [
      'Faraid (Islamic inheritance law)',
      'Wasiyyah (Islamic will)',
      'Shariah-compliant investments',
      'Fixed shares for heirs',
      'Bequest limitations (1/3 rule)'
    ],
    description: 'Specializes in Sharia-compliant inheritance rules (Faraid) and Islamic finance.'
  },
  jewish_scholar: {
    title: 'Jewish Law Scholar',
    certifications: ['Rabbinical Ordination', 'JD', 'Halacha Expert'],
    expertise: ['Yerusha', 'Bechor Rights', 'Halacha Integration'],
    knowledgeDomains: [
      'Yerusha (Jewish inheritance)',
      'Bechor (firstborn) double portion',
      'Sons vs daughters inheritance',
      'Halachic prenuptial agreements',
      'Integration with civil law'
    ],
    description: 'Specializes in Halacha inheritance laws and integration with civil systems.'
  },
  hindu_advisor: {
    title: 'Hindu Law Advisor',
    certifications: ['LLM Hindu Law', 'STEP', 'Hindu Succession Expert'],
    expertise: ['Hindu Succession', 'HUF', 'Mitakshara/Dayabhaga'],
    knowledgeDomains: [
      'Hindu Succession Act',
      'Hindu Undivided Family (HUF)',
      'Mitakshara school',
      'Dayabhaga school',
      'Coparcenary property'
    ],
    description: 'Specializes in Hindu succession law and HUF structures.'
  },
  christian_advisor: {
    title: 'Christian Stewardship Advisor',
    certifications: ['CAP', 'CFP', 'Theological Training'],
    expertise: ['Biblical Stewardship', 'Generational Blessing', 'Tithing'],
    knowledgeDomains: [
      'Biblical stewardship principles',
      'Generational blessing',
      'Charitable giving structures',
      'Faith-based family governance',
      'Ministry endowments'
    ],
    description: 'Helps integrate biblical stewardship principles into estate plans.'
  },
  chinese_advisor: {
    title: 'Chinese Tradition Advisor',
    certifications: ['Chinese Law Expert', 'Cultural Consultant', 'STEP'],
    expertise: ['Filial Piety', 'Ancestral Property', 'Chinese Succession'],
    knowledgeDomains: [
      'Filial piety in inheritance',
      'Ancestral property customs',
      'Male primogeniture traditions',
      'Modern Chinese succession law',
      'Hong Kong/Taiwan variations'
    ],
    description: 'Specializes in filial piety principles and Chinese inheritance traditions.'
  },
  japanese_advisor: {
    title: 'Japanese Law Advisor',
    certifications: ['Japanese Bar', 'LLM', 'STEP Japan'],
    expertise: ['Koseki System', 'Iryubun', 'Japanese Civil Code'],
    knowledgeDomains: [
      'Koseki (family register)',
      'Iryubun (statutory shares)',
      'Japanese Civil Code succession',
      'Adoption for inheritance',
      'Spousal inheritance rights'
    ],
    description: 'Specializes in the koseki system and Japanese Civil Code succession.'
  },
  african_customary_advisor: {
    title: 'African Customary Law Advisor',
    certifications: ['LLM African Law', 'Cultural Expert', 'STEP Africa'],
    expertise: ['Ubuntu', 'Communal Property', 'Customary/Statutory Integration'],
    knowledgeDomains: [
      'Ubuntu philosophy in inheritance',
      'Communal property concepts',
      'Customary law recognition',
      'Intestate succession acts',
      'Traditional vs modern conflict'
    ],
    description: 'Specializes in Ubuntu philosophy and African customary inheritance law.'
  },
  indigenous_advisor: {
    title: 'Indigenous Law Advisor',
    certifications: ['Indigenous Law Expert', 'Tribal Consultant', 'JD'],
    expertise: ['Tribal Customs', 'Collective Rights', 'Land Rights'],
    knowledgeDomains: [
      'Tribal inheritance customs',
      'Collective land ownership',
      'Trust land succession',
      'Federal Indian law intersection',
      'Cultural preservation planning'
    ],
    description: 'Specializes in tribal customs and indigenous inheritance traditions.'
  },
  secular_advisor: {
    title: 'Secular Law Advisor',
    certifications: ['JD', 'LLM', 'TEP'],
    expertise: ['Civil Law', 'Testamentary Freedom', 'Equal Distribution'],
    knowledgeDomains: [
      'Common law succession',
      'Civil law inheritance',
      'Testamentary freedom',
      'Intestate succession',
      'Equal distribution principles'
    ],
    description: 'Specializes in modern civil law inheritance without religious considerations.'
  }
};

/**
 * AgentCredentials - Display agent qualifications and knowledge domains
 */
const AgentCredentials = ({ agent, expanded = false, onToggle }) => {
  const credentials = AGENT_CREDENTIALS[agent?.id];

  if (!credentials) {
    return null;
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header} onClick={onToggle}>
        <div style={styles.titleRow}>
          <span style={styles.title}>{credentials.title}</span>
          <span style={styles.expandIcon}>{expanded ? '▼' : '▶'}</span>
        </div>
        <p style={styles.description}>{credentials.description}</p>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div style={styles.content}>
          {/* Certifications */}
          <div style={styles.section}>
            <h4 style={styles.sectionTitle}>Certifications</h4>
            <div style={styles.tags}>
              {credentials.certifications.map((cert, idx) => (
                <span key={idx} style={styles.certTag}>{cert}</span>
              ))}
            </div>
          </div>

          {/* Expertise */}
          <div style={styles.section}>
            <h4 style={styles.sectionTitle}>Areas of Expertise</h4>
            <div style={styles.tags}>
              {credentials.expertise.map((exp, idx) => (
                <span key={idx} style={styles.expertiseTag}>{exp}</span>
              ))}
            </div>
          </div>

          {/* Knowledge Domains */}
          <div style={styles.section}>
            <h4 style={styles.sectionTitle}>Knowledge Domains</h4>
            <ul style={styles.domainList}>
              {credentials.knowledgeDomains.map((domain, idx) => (
                <li key={idx} style={styles.domainItem}>{domain}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Compact version for chat header
 */
export const AgentCredentialsBadge = ({ agent }) => {
  const credentials = AGENT_CREDENTIALS[agent?.id];

  if (!credentials) {
    return null;
  }

  return (
    <div style={styles.badge}>
      <div style={styles.badgeCerts}>
        {credentials.certifications.slice(0, 3).map((cert, idx) => (
          <span key={idx} style={styles.badgeCert}>{cert}</span>
        ))}
      </div>
    </div>
  );
};

const styles = {
  container: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 8,
    overflow: 'hidden',
  },
  header: {
    padding: 12,
    cursor: 'pointer',
  },
  titleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 10,
    color: 'var(--color-text)',
    fontFamily: '"Press Start 2P", monospace',
  },
  expandIcon: {
    fontSize: 8,
    color: 'var(--color-text-muted)',
  },
  description: {
    fontSize: 9,
    color: 'var(--color-text-muted)',
    margin: 0,
    lineHeight: 1.4,
    fontFamily: 'system-ui, sans-serif',
  },
  content: {
    padding: '0 12px 12px',
    borderTop: '1px solid var(--color-border)',
  },
  section: {
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 8,
    color: 'var(--color-text-muted)',
    margin: '0 0 8px 0',
    fontFamily: '"Press Start 2P", monospace',
    textTransform: 'uppercase',
  },
  tags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  certTag: {
    padding: '4px 8px',
    background: 'rgba(79, 70, 229, 0.3)',
    border: '1px solid rgba(79, 70, 229, 0.5)',
    borderRadius: 4,
    fontSize: 8,
    color: '#a5b4fc',
    fontFamily: '"Press Start 2P", monospace',
  },
  expertiseTag: {
    padding: '4px 8px',
    background: 'rgba(34, 197, 94, 0.2)',
    border: '1px solid rgba(34, 197, 94, 0.4)',
    borderRadius: 4,
    fontSize: 8,
    color: '#86efac',
    fontFamily: '"Press Start 2P", monospace',
  },
  domainList: {
    margin: 0,
    padding: '0 0 0 16px',
    fontSize: 9,
    color: 'var(--color-text)',
    lineHeight: 1.6,
    fontFamily: 'system-ui, sans-serif',
  },
  domainItem: {
    marginBottom: 4,
  },
  // Badge styles
  badge: {
    display: 'inline-flex',
  },
  badgeCerts: {
    display: 'flex',
    gap: 4,
  },
  badgeCert: {
    padding: '2px 6px',
    background: 'rgba(79, 70, 229, 0.2)',
    borderRadius: 3,
    fontSize: 6,
    color: '#a5b4fc',
    fontFamily: '"Press Start 2P", monospace',
  },
};

export default AgentCredentials;
