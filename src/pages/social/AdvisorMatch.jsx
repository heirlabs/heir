import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Users, MapPin, Star, Clock, Shield, Award,
  ChevronRight, Check, AlertCircle, Briefcase,
  Scale, Calculator, Building, Globe, Phone,
  Mail, ExternalLink, Filter, Search, Zap
} from 'lucide-react';
import { API } from '../../config';

const PROFESSIONAL_ICONS = {
  estate_attorney: '⚖️',
  tax_attorney: '📊',
  cpa: '🧮',
  cfp: '💼',
  wealth_manager: '💰',
  insurance_specialist: '🛡️',
  notary: '📋',
  trust_officer: '🏦',
  islamic_scholar: '☪️'
};

const PRIORITY_COLORS = {
  critical: { bg: 'rgba(234, 67, 53, 0.15)', border: 'rgba(234, 67, 53, 0.3)', text: '#ea4335' },
  high: { bg: 'rgba(251, 188, 4, 0.15)', border: 'rgba(251, 188, 4, 0.3)', text: '#fbbc04' },
  recommended: { bg: 'rgba(66, 133, 244, 0.15)', border: 'rgba(66, 133, 244, 0.3)', text: '#4285f4' },
  optional: { bg: 'var(--color-surface)', border: 'var(--color-surface)', text: '#888' }
};

function AdvisorMatch() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState(null);
  const [selectedType, setSelectedType] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      // In development, use dev bypass header for testing
      const headers = {};
      if (import.meta.env.DEV) {
        headers['x-dev-bypass'] = 'true';
      }
      
      const response = await fetch(`${API.URL}/api/advisors/match`, {
        credentials: 'include',
        headers
      });
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to get recommendations');
      }
      
      setRecommendations(data);
    } catch (err) {
      console.error('Error fetching recommendations:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingState}>
          <div style={styles.spinner}></div>
          <h3 style={styles.loadingTitle}>Analyzing Your Needs</h3>
          <p style={styles.loadingText}>
            Finding jurisdictionally appropriate professionals...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.errorState}>
          <AlertCircle size={48} color="#ea4335" />
          <h3>Unable to Load Recommendations</h3>
          <p>{error}</p>
          <button style={styles.retryButton} onClick={fetchRecommendations}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <Link to="/community/advisors" style={styles.backLink}>← Advisor Directory</Link>
        <h1 style={styles.title}>Your Advisory Team</h1>
        <p style={styles.subtitle}>
          Personalized recommendations based on your jurisdiction and estate planning needs
        </p>
      </header>

      {/* Jurisdiction Info */}
      {recommendations?.jurisdiction && (
        <div style={styles.jurisdictionBanner}>
          <MapPin size={20} color="#cfb53b" />
          <div>
            <strong>Your Jurisdiction:</strong>{' '}
            {recommendations.jurisdiction.state && `${recommendations.jurisdiction.state}, `}
            {recommendations.jurisdiction.country}
            <span style={styles.legalSystem}>
              ({recommendations.jurisdiction.legalSystem?.replace(/_/g, ' ')} system)
            </span>
          </div>
        </div>
      )}

      {/* Needs Summary */}
      {recommendations?.userNeeds && (
        <div style={styles.needsSummary}>
          <h3 style={styles.needsTitle}>
            <Zap size={18} color="#cfb53b" />
            We identified these needs:
          </h3>
          <div style={styles.needsTags}>
            {recommendations.userNeeds.hasCryptoAssets && (
              <span style={styles.needTag}>₿ Crypto Assets</span>
            )}
            {recommendations.userNeeds.hasRealEstate && (
              <span style={styles.needTag}>🏠 Real Estate</span>
            )}
            {recommendations.userNeeds.hasBusinessInterests && (
              <span style={styles.needTag}>🏢 Business Interests</span>
            )}
            {recommendations.userNeeds.mayNeedIslamicLaw && (
              <span style={styles.needTag}>☪️ Islamic Law</span>
            )}
            {recommendations.userNeeds.hasInternationalAssets && (
              <span style={styles.needTag}>🌍 International</span>
            )}
          </div>
        </div>
      )}

      {/* Recommendation Categories */}
      {recommendations?.recommendations?.map((category) => (
        <div key={category.professionalType} style={styles.categorySection}>
          <div style={styles.categoryHeader}>
            <div style={styles.categoryTitleRow}>
              <span style={styles.categoryIcon}>{category.typeIcon}</span>
              <div>
                <h2 style={styles.categoryTitle}>{category.typeName}</h2>
                <p style={styles.categoryReason}>{category.reason}</p>
              </div>
            </div>
            <span style={{
              ...styles.priorityBadge,
              background: PRIORITY_COLORS[category.priority]?.bg,
              borderColor: PRIORITY_COLORS[category.priority]?.border,
              color: PRIORITY_COLORS[category.priority]?.text
            }}>
              {category.priority === 'critical' ? 'Essential' : 
               category.priority === 'high' ? 'Important' : 
               category.priority === 'recommended' ? 'Recommended' : 'Optional'}
            </span>
          </div>

          {category.advisors?.length > 0 ? (
            <div style={styles.advisorsList}>
              {category.advisors.map(({ advisor, matchScore, matchReasons }) => (
                <Link
                  key={advisor._id}
                  to={`/community/advisors/${advisor._id}`}
                  style={styles.advisorCard}
                >
                  {/* Match Score */}
                  <div style={styles.matchScoreContainer}>
                    <div style={{
                      ...styles.matchScore,
                      background: matchScore >= 80 ? 'linear-gradient(135deg, #34a853 0%, #2d9249 100%)' :
                                  matchScore >= 60 ? 'linear-gradient(135deg, #fbbc04 0%, #f9a825 100%)' :
                                  'linear-gradient(135deg, #4285f4 0%, #3367d6 100%)'
                    }}>
                      {matchScore}%
                    </div>
                    <span style={styles.matchLabel}>match</span>
                  </div>

                  {/* Advisor Info */}
                  <div style={styles.advisorInfo}>
                    <div style={styles.advisorHeader}>
                      {advisor.socialProfileId?.avatar ? (
                        <img 
                          src={advisor.socialProfileId.avatar} 
                          alt="" 
                          style={styles.avatar} 
                        />
                      ) : (
                        <div style={styles.avatarPlaceholder}>
                          {advisor.socialProfileId?.displayName?.charAt(0) || '?'}
                        </div>
                      )}
                      <div style={styles.advisorDetails}>
                        <div style={styles.nameRow}>
                          <h3 style={styles.advisorName}>
                            {advisor.socialProfileId?.displayName}
                          </h3>
                          <Shield size={14} color="#34a853" />
                        </div>
                        <p style={styles.advisorTitle}>{advisor.title}</p>
                        {advisor.firm && (
                          <p style={styles.advisorFirm}>{advisor.firm}</p>
                        )}
                      </div>
                    </div>

                    {/* Match Reasons */}
                    <div style={styles.matchReasons}>
                      {matchReasons?.slice(0, 3).map((reason, i) => (
                        <span key={i} style={styles.matchReason}>
                          <Check size={12} /> {reason}
                        </span>
                      ))}
                    </div>

                    {/* Stats */}
                    <div style={styles.advisorStats}>
                      <span style={styles.stat}>
                        <Star size={14} color="#cfb53b" fill="#cfb53b" />
                        {advisor.stats?.rating?.toFixed(1) || 'New'}
                        <span style={styles.statLabel}>
                          ({advisor.stats?.reviewCount || 0})
                        </span>
                      </span>
                      {advisor.yearsExperience && (
                        <span style={styles.stat}>
                          <Clock size={14} />
                          {advisor.yearsExperience} yrs
                        </span>
                      )}
                      {advisor.acceptingClients && (
                        <span style={styles.acceptingBadge}>
                          <Check size={12} /> Available
                        </span>
                      )}
                    </div>
                  </div>

                  <ChevronRight size={20} color="#888" />
                </Link>
              ))}
            </div>
          ) : (
            <div style={styles.noAdvisors}>
              <p>No verified {category.typeName.toLowerCase()}s found in your jurisdiction yet.</p>
              <Link to="/community/advisors" style={styles.browseLink}>
                Browse All Advisors
              </Link>
            </div>
          )}
        </div>
      ))}

      {/* CTA */}
      <div style={styles.ctaSection}>
        <h3 style={styles.ctaTitle}>Can't find the right fit?</h3>
        <p style={styles.ctaText}>
          Search our full directory of verified professionals
        </p>
        <div style={styles.ctaButtons}>
          <Link to="/community/advisors" style={styles.ctaButton}>
            <Search size={18} />
            Browse All Advisors
          </Link>
          <button 
            style={styles.ctaButtonSecondary}
            onClick={() => window.open('mailto:support@heir.es?subject=Advisor Request', '_blank')}
          >
            <Mail size={18} />
            Request Specific Expertise
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    color: 'var(--color-text)',
    paddingBottom: '40px'
  },
  header: {
    padding: '20px',
    borderBottom: '1px solid var(--color-border)'
  },
  backLink: {
    color: '#888',
    textDecoration: 'none',
    fontSize: '0.9rem'
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '700',
    margin: '8px 0 4px 0',
    background: 'linear-gradient(135deg, #cfb53b 0%, #f4d794 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent'
  },
  subtitle: {
    fontSize: '0.95rem',
    color: '#888',
    margin: 0
  },
  loadingState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
    textAlign: 'center',
    padding: '20px'
  },
  spinner: {
    width: '60px',
    height: '60px',
    border: '4px solid rgba(207, 181, 59, 0.2)',
    borderTopColor: '#cfb53b',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    marginBottom: '24px'
  },
  loadingTitle: {
    fontSize: '1.2rem',
    margin: '0 0 8px 0'
  },
  loadingText: {
    color: '#888',
    margin: 0
  },
  errorState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
    textAlign: 'center',
    padding: '20px',
    color: '#888'
  },
  retryButton: {
    marginTop: '16px',
    padding: '12px 24px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    border: 'none',
    borderRadius: '10px',
    color: '#000',
    fontWeight: '600',
    cursor: 'pointer'
  },
  jurisdictionBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    margin: '16px 20px',
    padding: '16px',
    background: 'rgba(207, 181, 59, 0.1)',
    border: '1px solid rgba(207, 181, 59, 0.2)',
    borderRadius: '12px'
  },
  legalSystem: {
    marginLeft: '8px',
    color: '#888',
    fontSize: '0.9rem',
    textTransform: 'capitalize'
  },
  needsSummary: {
    margin: '0 20px 20px',
    padding: '16px',
    background: 'var(--color-surface)',
    borderRadius: '12px',
    border: '1px solid var(--color-border)'
  },
  needsTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '0.95rem',
    fontWeight: '600',
    margin: '0 0 12px 0'
  },
  needsTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px'
  },
  needTag: {
    padding: '6px 12px',
    background: 'rgba(66, 133, 244, 0.15)',
    borderRadius: '16px',
    fontSize: '0.85rem',
    color: '#4285f4'
  },
  categorySection: {
    margin: '0 20px 24px'
  },
  categoryHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '16px'
  },
  categoryTitleRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px'
  },
  categoryIcon: {
    fontSize: '2rem'
  },
  categoryTitle: {
    fontSize: '1.1rem',
    fontWeight: '600',
    margin: 0
  },
  categoryReason: {
    fontSize: '0.85rem',
    color: '#888',
    margin: '4px 0 0 0'
  },
  priorityBadge: {
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '0.75rem',
    fontWeight: '600',
    border: '1px solid',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  advisorsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  advisorCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    textDecoration: 'none',
    color: 'var(--color-text)',
    transition: 'all 0.2s'
  },
  matchScoreContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px'
  },
  matchScore: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '0.9rem',
    color: 'var(--color-text)'
  },
  matchLabel: {
    fontSize: '0.7rem',
    color: '#888',
    textTransform: 'uppercase'
  },
  advisorInfo: {
    flex: 1
  },
  advisorHeader: {
    display: 'flex',
    gap: '12px',
    marginBottom: '10px'
  },
  avatar: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    objectFit: 'cover'
  },
  avatarPlaceholder: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.2rem',
    fontWeight: '600',
    color: '#000'
  },
  advisorDetails: {
    flex: 1
  },
  nameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  advisorName: {
    fontSize: '1rem',
    fontWeight: '600',
    margin: 0
  },
  advisorTitle: {
    fontSize: '0.85rem',
    color: '#cfb53b',
    margin: '2px 0'
  },
  advisorFirm: {
    fontSize: '0.8rem',
    color: '#888',
    margin: 0
  },
  matchReasons: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '10px'
  },
  matchReason: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.75rem',
    color: '#34a853',
    background: 'rgba(52, 168, 83, 0.1)',
    padding: '2px 8px',
    borderRadius: '4px'
  },
  advisorStats: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px'
  },
  stat: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.8rem',
    color: '#aaa'
  },
  statLabel: {
    color: '#666'
  },
  acceptingBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.75rem',
    color: '#34a853',
    background: 'rgba(52, 168, 83, 0.15)',
    padding: '2px 8px',
    borderRadius: '4px'
  },
  noAdvisors: {
    padding: '24px',
    textAlign: 'center',
    background: 'var(--color-surface)',
    borderRadius: '12px',
    color: '#888'
  },
  browseLink: {
    display: 'inline-block',
    marginTop: '12px',
    color: '#cfb53b',
    textDecoration: 'none'
  },
  ctaSection: {
    margin: '32px 20px 0',
    padding: '24px',
    background: 'rgba(66, 133, 244, 0.1)',
    border: '1px solid rgba(66, 133, 244, 0.2)',
    borderRadius: '16px',
    textAlign: 'center'
  },
  ctaTitle: {
    fontSize: '1.1rem',
    fontWeight: '600',
    margin: '0 0 8px 0'
  },
  ctaText: {
    fontSize: '0.9rem',
    color: '#888',
    margin: '0 0 16px 0'
  },
  ctaButtons: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'center',
    flexWrap: 'wrap'
  },
  ctaButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 20px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    border: 'none',
    borderRadius: '10px',
    color: '#000',
    fontSize: '0.9rem',
    fontWeight: '600',
    textDecoration: 'none',
    cursor: 'pointer'
  },
  ctaButtonSecondary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 20px',
    background: 'transparent',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    cursor: 'pointer'
  }
};

export default AdvisorMatch;

