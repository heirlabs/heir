/**
 * RiskAssessment Component
 * 
 * Displays estate planning risk assessment with recommendations
 * based on actuarial analysis.
 */

import React from 'react';
import { motion } from 'framer-motion';
import { 
  AlertTriangle, 
  AlertCircle,
  CheckCircle,
  Info,
  Clock,
  Users,
  Shield,
  TrendingUp,
  FileText,
  DollarSign,
  ChevronRight
} from 'lucide-react';

const RiskAssessment = ({ lifeExpectancy, beneficiaries = [], beneficiaryProfiles = {} }) => {
  // Calculate risks based on data
  const risks = calculateRisks(lifeExpectancy, beneficiaries, beneficiaryProfiles);
  const recommendations = generateRecommendations(risks, lifeExpectancy);

  const getRiskColor = (level) => {
    switch (level) {
      case 'critical': return '#ef4444';
      case 'high': return '#f59e0b';
      case 'moderate': return '#3b82f6';
      case 'low': return '#10b981';
      default: return '#6b7280';
    }
  };

  const getRiskIcon = (level) => {
    switch (level) {
      case 'critical': return <AlertTriangle size={16} />;
      case 'high': return <AlertCircle size={16} />;
      case 'moderate': return <Info size={16} />;
      case 'low': return <CheckCircle size={16} />;
      default: return <Info size={16} />;
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'longevity': return <Clock size={18} />;
      case 'beneficiary': return <Users size={18} />;
      case 'legal': return <FileText size={18} />;
      case 'financial': return <DollarSign size={18} />;
      case 'protection': return <Shield size={18} />;
      default: return <Info size={18} />;
    }
  };

  return (
    <div style={styles.container}>
      {/* Overall Risk Score */}
      <div style={styles.overallScore}>
        <div style={styles.scoreCircle}>
          <svg width="100" height="100" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="6"
            />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke={getRiskColor(risks.overall.level)}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${risks.overall.score * 2.83} 283`}
              transform="rotate(-90 50 50)"
            />
          </svg>
          <div style={styles.scoreValue}>
            <span style={styles.scoreNumber}>{risks.overall.score}</span>
            <span style={styles.scoreLabel}>Risk Score</span>
          </div>
        </div>
        <div style={styles.overallInfo}>
          <div 
            style={{
              ...styles.riskBadge,
              background: `${getRiskColor(risks.overall.level)}20`,
              color: getRiskColor(risks.overall.level)
            }}
          >
            {getRiskIcon(risks.overall.level)}
            <span>{risks.overall.level.toUpperCase()} RISK</span>
          </div>
          <p style={styles.overallDescription}>
            {risks.overall.description}
          </p>
        </div>
      </div>

      {/* Risk Categories */}
      <div style={styles.categoriesSection}>
        <h4 style={styles.sectionTitle}>Risk Breakdown</h4>
        <div style={styles.categoriesGrid}>
          {risks.categories.map((category, index) => (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              style={styles.categoryCard}
            >
              <div style={styles.categoryHeader}>
                <div 
                  style={{
                    ...styles.categoryIcon,
                    background: `${getRiskColor(category.level)}20`,
                    color: getRiskColor(category.level)
                  }}
                >
                  {getCategoryIcon(category.id)}
                </div>
                <div style={styles.categoryInfo}>
                  <span style={styles.categoryName}>{category.name}</span>
                  <span 
                    style={{
                      ...styles.categoryLevel,
                      color: getRiskColor(category.level)
                    }}
                  >
                    {category.level}
                  </span>
                </div>
                <div style={styles.categoryScore}>
                  <span style={styles.categoryScoreValue}>{category.score}</span>
                  <span style={styles.categoryScoreMax}>/100</span>
                </div>
              </div>
              <div style={styles.categoryBar}>
                <div 
                  style={{
                    ...styles.categoryProgress,
                    width: `${category.score}%`,
                    background: getRiskColor(category.level)
                  }}
                />
              </div>
              <p style={styles.categoryDescription}>{category.description}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      <div style={styles.recommendationsSection}>
        <h4 style={styles.sectionTitle}>Recommendations</h4>
        <div style={styles.recommendationsList}>
          {recommendations.map((rec, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + index * 0.1 }}
              style={{
                ...styles.recommendationCard,
                borderLeftColor: rec.priority === 'urgent' ? '#ef4444' : 
                                 rec.priority === 'high' ? '#f59e0b' : '#3b82f6'
              }}
            >
              <div style={styles.recHeader}>
                <span 
                  style={{
                    ...styles.recPriority,
                    background: rec.priority === 'urgent' ? 'rgba(239,68,68,0.1)' : 
                                rec.priority === 'high' ? 'rgba(245,158,11,0.1)' : 'rgba(59,130,246,0.1)',
                    color: rec.priority === 'urgent' ? '#ef4444' : 
                           rec.priority === 'high' ? '#f59e0b' : '#3b82f6'
                  }}
                >
                  {rec.priority}
                </span>
                <span style={styles.recCategory}>{rec.category}</span>
              </div>
              <h5 style={styles.recTitle}>{rec.title}</h5>
              <p style={styles.recDescription}>{rec.description}</p>
              {rec.actions && rec.actions.length > 0 && (
                <div style={styles.recActions}>
                  {rec.actions.map((action, i) => (
                    <div key={i} style={styles.recAction}>
                      <ChevronRight size={14} color="#6366f1" />
                      <span>{action}</span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Planning Timeline */}
      <div style={styles.timelineSection}>
        <h4 style={styles.sectionTitle}>Suggested Timeline</h4>
        <div style={styles.timeline}>
          <div style={styles.timelineItem}>
            <div style={styles.timelineDot} />
            <div style={styles.timelineContent}>
              <span style={styles.timelineLabel}>Immediate</span>
              <span style={styles.timelineAction}>Update beneficiary designations</span>
            </div>
          </div>
          <div style={styles.timelineLine} />
          <div style={styles.timelineItem}>
            <div style={styles.timelineDot} />
            <div style={styles.timelineContent}>
              <span style={styles.timelineLabel}>30 Days</span>
              <span style={styles.timelineAction}>Review estate documents</span>
            </div>
          </div>
          <div style={styles.timelineLine} />
          <div style={styles.timelineItem}>
            <div style={styles.timelineDot} />
            <div style={styles.timelineContent}>
              <span style={styles.timelineLabel}>Annual</span>
              <span style={styles.timelineAction}>Full estate plan review</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Risk calculation logic
function calculateRisks(lifeExpectancy, beneficiaries, beneficiaryProfiles) {
  const categories = [];
  let totalScore = 0;

  // Longevity Risk
  const yearsRemaining = lifeExpectancy?.estimatedYears || 30;
  let longevityScore = 30;
  let longevityLevel = 'low';
  let longevityDesc = 'Adequate time for comprehensive estate planning.';

  if (yearsRemaining < 10) {
    longevityScore = 85;
    longevityLevel = 'critical';
    longevityDesc = 'Limited time horizon - prioritize essential documents immediately.';
  } else if (yearsRemaining < 20) {
    longevityScore = 60;
    longevityLevel = 'high';
    longevityDesc = 'Active estate planning recommended within the next year.';
  } else if (yearsRemaining < 30) {
    longevityScore = 40;
    longevityLevel = 'moderate';
    longevityDesc = 'Good planning window - establish foundational documents.';
  }

  categories.push({
    id: 'longevity',
    name: 'Longevity Risk',
    score: longevityScore,
    level: longevityLevel,
    description: longevityDesc
  });
  totalScore += longevityScore;

  // Beneficiary Risk
  let beneficiaryScore = 40;
  let beneficiaryLevel = 'moderate';
  let beneficiaryDesc = 'Standard beneficiary structure.';

  if (beneficiaries.length === 0) {
    beneficiaryScore = 70;
    beneficiaryLevel = 'high';
    beneficiaryDesc = 'No beneficiaries designated - assets may go to probate.';
  } else if (beneficiaries.length > 5) {
    beneficiaryScore = 55;
    beneficiaryLevel = 'moderate';
    beneficiaryDesc = 'Complex beneficiary structure may require trust consideration.';
  } else {
    beneficiaryScore = 25;
    beneficiaryLevel = 'low';
    beneficiaryDesc = 'Beneficiary structure appears manageable.';
  }

  // Check for minor beneficiaries
  const hasMinors = beneficiaries.some(b => {
    const profile = beneficiaryProfiles[beneficiaries.indexOf(b)];
    return profile?.currentAge < 18;
  });

  if (hasMinors) {
    beneficiaryScore += 15;
    beneficiaryDesc += ' Minor beneficiaries require guardian designation.';
  }

  categories.push({
    id: 'beneficiary',
    name: 'Beneficiary Risk',
    score: Math.min(100, beneficiaryScore),
    level: beneficiaryScore > 60 ? 'high' : beneficiaryScore > 40 ? 'moderate' : 'low',
    description: beneficiaryDesc
  });
  totalScore += beneficiaryScore;

  // Legal Documentation Risk (assumed moderate without more data)
  categories.push({
    id: 'legal',
    name: 'Documentation Risk',
    score: 45,
    level: 'moderate',
    description: 'Ensure will, trust, and power of attorney documents are current.'
  });
  totalScore += 45;

  // Financial Protection Risk
  categories.push({
    id: 'protection',
    name: 'Asset Protection',
    score: 40,
    level: 'moderate',
    description: 'Review insurance coverage and asset titling for protection gaps.'
  });
  totalScore += 40;

  // Calculate overall
  const overallScore = Math.round(totalScore / categories.length);
  let overallLevel = 'low';
  let overallDescription = 'Your estate planning risk profile is manageable.';

  if (overallScore >= 70) {
    overallLevel = 'critical';
    overallDescription = 'Immediate action recommended to address estate planning gaps.';
  } else if (overallScore >= 55) {
    overallLevel = 'high';
    overallDescription = 'Several areas require attention in your estate plan.';
  } else if (overallScore >= 35) {
    overallLevel = 'moderate';
    overallDescription = 'Standard risk level - regular review recommended.';
  }

  return {
    overall: {
      score: overallScore,
      level: overallLevel,
      description: overallDescription
    },
    categories
  };
}

// Generate recommendations based on risks
function generateRecommendations(risks, lifeExpectancy) {
  const recommendations = [];

  // Based on longevity
  const longevityRisk = risks.categories.find(c => c.id === 'longevity');
  if (longevityRisk?.level === 'critical' || longevityRisk?.level === 'high') {
    recommendations.push({
      priority: longevityRisk.level === 'critical' ? 'urgent' : 'high',
      category: 'Timeline',
      title: 'Accelerate Estate Planning',
      description: 'Based on actuarial projections, prioritizing estate planning activities is recommended.',
      actions: [
        'Schedule consultation with estate attorney',
        'Update or create will within 30 days',
        'Establish healthcare directive and power of attorney'
      ]
    });
  }

  // Based on beneficiary structure
  const beneficiaryRisk = risks.categories.find(c => c.id === 'beneficiary');
  if (beneficiaryRisk?.level === 'high') {
    recommendations.push({
      priority: 'high',
      category: 'Beneficiaries',
      title: 'Address Beneficiary Gaps',
      description: 'Your beneficiary structure needs attention to ensure assets transfer as intended.',
      actions: [
        'Designate primary beneficiaries for all accounts',
        'Consider contingent beneficiaries',
        'Review and update existing designations'
      ]
    });
  }

  // General recommendations
  recommendations.push({
    priority: 'medium',
    category: 'Documentation',
    title: 'Review Legal Documents',
    description: 'Regular review of estate documents ensures they reflect current wishes and circumstances.',
    actions: [
      'Verify will is properly executed',
      'Update powers of attorney if needed',
      'Review trust provisions and beneficiaries'
    ]
  });

  recommendations.push({
    priority: 'medium',
    category: 'Protection',
    title: 'Assess Insurance Coverage',
    description: 'Life insurance can provide liquidity for estate taxes and income replacement.',
    actions: [
      'Review current life insurance coverage',
      'Consider coverage gaps for dependents',
      'Evaluate long-term care insurance needs'
    ]
  });

  return recommendations;
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  overallScore: {
    display: 'flex',
    alignItems: 'center',
    gap: '24px',
    padding: '24px',
    background: 'rgba(0, 0, 0, 0.2)',
    borderRadius: '12px'
  },
  scoreCircle: {
    position: 'relative',
    width: '100px',
    height: '100px',
    flexShrink: 0
  },
  scoreValue: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center'
  },
  scoreNumber: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#f9fafb'
  },
  scoreLabel: {
    fontSize: '10px',
    color: '#9ca3af',
    textTransform: 'uppercase'
  },
  overallInfo: {
    flex: 1
  },
  riskBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    borderRadius: '16px',
    fontSize: '12px',
    fontWeight: '600',
    marginBottom: '8px'
  },
  overallDescription: {
    fontSize: '14px',
    color: '#d1d5db',
    margin: 0,
    lineHeight: 1.5
  },
  sectionTitle: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#9ca3af',
    margin: '0 0 16px 0',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  categoriesSection: {},
  categoriesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px'
  },
  categoryCard: {
    padding: '16px',
    background: 'rgba(0, 0, 0, 0.2)',
    borderRadius: '10px'
  },
  categoryHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '12px'
  },
  categoryIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  categoryInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column'
  },
  categoryName: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#f9fafb'
  },
  categoryLevel: {
    fontSize: '11px',
    textTransform: 'capitalize'
  },
  categoryScore: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '2px'
  },
  categoryScoreValue: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#f9fafb'
  },
  categoryScoreMax: {
    fontSize: '12px',
    color: '#6b7280'
  },
  categoryBar: {
    height: '4px',
    background: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '2px',
    marginBottom: '8px'
  },
  categoryProgress: {
    height: '100%',
    borderRadius: '2px',
    transition: 'width 0.5s ease'
  },
  categoryDescription: {
    fontSize: '12px',
    color: '#9ca3af',
    margin: 0,
    lineHeight: 1.4
  },
  recommendationsSection: {},
  recommendationsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  recommendationCard: {
    padding: '16px',
    background: 'rgba(0, 0, 0, 0.2)',
    borderRadius: '10px',
    borderLeft: '3px solid'
  },
  recHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '8px'
  },
  recPriority: {
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '10px',
    fontWeight: '600',
    textTransform: 'uppercase'
  },
  recCategory: {
    fontSize: '11px',
    color: '#6b7280'
  },
  recTitle: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#f9fafb',
    margin: '0 0 6px 0'
  },
  recDescription: {
    fontSize: '13px',
    color: '#9ca3af',
    margin: '0 0 12px 0',
    lineHeight: 1.4
  },
  recActions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  recAction: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    color: '#d1d5db'
  },
  timelineSection: {},
  timeline: {
    display: 'flex',
    alignItems: 'center',
    padding: '16px',
    background: 'rgba(0, 0, 0, 0.2)',
    borderRadius: '10px'
  },
  timelineItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  timelineDot: {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    background: '#6366f1'
  },
  timelineContent: {
    display: 'flex',
    flexDirection: 'column'
  },
  timelineLabel: {
    fontSize: '11px',
    color: '#6366f1',
    fontWeight: '600'
  },
  timelineAction: {
    fontSize: '12px',
    color: '#d1d5db'
  },
  timelineLine: {
    flex: 1,
    height: '2px',
    background: 'rgba(99, 102, 241, 0.3)',
    margin: '0 16px'
  }
};

export default RiskAssessment;

