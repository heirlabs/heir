import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { 
  Briefcase, MapPin, Star, Clock, 
  Globe, Check, Filter, Search,
  ChevronRight, Award, Calendar,
  Phone, Mail, ExternalLink, Shield,
  Zap, Users, Scale, Activity, Crown
} from 'lucide-react';
import { API } from '../../config';

const SPECIALIZATIONS = [
  { id: 'estate_planning', name: 'Estate Planning', icon: '📜' },
  { id: 'crypto_assets', name: 'Crypto Assets', icon: '₿' },
  { id: 'real_estate', name: 'Real Estate', icon: '🏠' },
  { id: 'business_succession', name: 'Business Succession', icon: '🏢' },
  { id: 'family_trusts', name: 'Family Trusts', icon: '👨‍👩‍👧‍👦' },
  { id: 'tax_planning', name: 'Tax Planning', icon: '📊' },
  { id: 'international_planning', name: 'International', icon: '🌍' },
  { id: 'islamic_inheritance', name: 'Islamic Law', icon: '☪️' },
  { id: 'wealth_management', name: 'Wealth Management', icon: '💰' }
];

function Advisors() {
  const { advisorId } = useParams();
  const navigate = useNavigate();
  const [advisors, setAdvisors] = useState([]);
  const [featuredAdvisors, setFeaturedAdvisors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    specializations: [],
    acceptingClients: true,
    sortBy: 'recommended' // Default to recommended which prioritizes Pro users
  });

  useEffect(() => {
    if (!advisorId) {
      fetchAdvisors();
      fetchFeatured();
    }
  }, [advisorId, filters]);

  // Dev bypass headers for testing
  const getHeaders = () => {
    const headers = {};
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const fetchAdvisors = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.specializations.length) {
        params.append('specializations', filters.specializations.join(','));
      }
      if (filters.acceptingClients) {
        params.append('acceptingClients', 'true');
      }
      params.append('sortBy', filters.sortBy);
      
      const response = await fetch(`${API.URL}/api/advisors?${params}`, {
        credentials: 'include',
        headers: getHeaders()
      });
      const data = await response.json();
      setAdvisors(data.advisors || []);
    } catch (err) {
      console.error('Error fetching advisors:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFeatured = async () => {
    try {
      const response = await fetch(`${API.URL}/api/advisors/featured`, {
        credentials: 'include',
        headers: getHeaders()
      });
      const data = await response.json();
      setFeaturedAdvisors(data.advisors || []);
    } catch (err) {
      console.error('Error fetching featured:', err);
    }
  };

  const toggleSpecialization = (id) => {
    setFilters(prev => ({
      ...prev,
      specializations: prev.specializations.includes(id)
        ? prev.specializations.filter(s => s !== id)
        : [...prev.specializations, id]
    }));
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <Link to="/community" style={styles.backLink}>← Community</Link>
        <h1 style={styles.title}>Find an Advisor</h1>
        <p style={styles.subtitle}>
          Connect with verified estate planning professionals
        </p>
      </header>

      {/* Get Matched CTA - Smart Recommendation */}
      <div style={styles.matchCta}>
        <div style={styles.matchCtaContent}>
          <div style={styles.matchCtaIcon}>
            <Zap size={24} color="#cfb53b" />
          </div>
          <div style={styles.matchCtaText}>
            <h3 style={styles.matchCtaTitle}>Get Matched with Advisors</h3>
            <p style={styles.matchCtaDesc}>
              Find lawyers, accountants, and specialists licensed in your jurisdiction
            </p>
          </div>
        </div>
        <Link to="/community/advisors/match" style={styles.matchCtaButton}>
          <Scale size={16} />
          Find My Team
        </Link>
      </div>

      {/* Professional Types Quick Links */}
      <div style={styles.professionalTypes}>
        <div style={styles.typeCard} onClick={() => navigate('/community/advisors/match')}>
          <span style={styles.typeIcon}>⚖️</span>
          <span style={styles.typeName}>Attorneys</span>
        </div>
        <div style={styles.typeCard} onClick={() => navigate('/community/advisors/match')}>
          <span style={styles.typeIcon}>🧮</span>
          <span style={styles.typeName}>CPAs</span>
        </div>
        <div style={styles.typeCard} onClick={() => navigate('/community/advisors/match')}>
          <span style={styles.typeIcon}>💼</span>
          <span style={styles.typeName}>Financial</span>
        </div>
        <div style={styles.typeCard} onClick={() => navigate('/community/advisors/match')}>
          <span style={styles.typeIcon}>☪️</span>
          <span style={styles.typeName}>Islamic</span>
        </div>
      </div>

      {/* Search & Filter */}
      <div style={styles.searchSection}>
        <button 
          style={styles.filterButton}
          onClick={() => setShowFilters(!showFilters)}
        >
          <Filter size={18} />
          Filter
          {filters.specializations.length > 0 && (
            <span style={styles.filterCount}>{filters.specializations.length}</span>
          )}
        </button>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div style={styles.filtersPanel}>
          <h4 style={styles.filterTitle}>Specializations</h4>
          <div style={styles.filterChips}>
            {SPECIALIZATIONS.map(spec => (
              <button
                key={spec.id}
                style={{
                  ...styles.filterChip,
                  ...(filters.specializations.includes(spec.id) && styles.filterChipActive)
                }}
                onClick={() => toggleSpecialization(spec.id)}
              >
                {spec.icon} {spec.name}
              </button>
            ))}
          </div>
          
          <div style={styles.filterRow}>
            <label style={styles.filterLabel}>
              <input
                type="checkbox"
                checked={filters.acceptingClients}
                onChange={(e) => setFilters(prev => ({
                  ...prev,
                  acceptingClients: e.target.checked
                }))}
                style={styles.checkbox}
              />
              Only show advisors accepting clients
            </label>
          </div>
          
          <div style={styles.filterRow}>
            <span style={styles.filterLabel}>Sort by:</span>
            <select
              value={filters.sortBy}
              onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value }))}
              style={styles.select}
            >
              <option value="recommended">Recommended</option>
              <option value="rating">Highest Rated</option>
              <option value="experience">Most Experienced</option>
              <option value="reviews">Most Reviews</option>
            </select>
          </div>
        </div>
      )}

      {/* Featured Advisors */}
      {featuredAdvisors.length > 0 && !filters.specializations.length && (
        <div style={styles.featuredSection}>
          <h2 style={styles.sectionTitle}>
            <Award size={20} color="#cfb53b" />
            Featured Advisors
          </h2>
          <div style={styles.featuredGrid}>
            {featuredAdvisors.map(advisor => (
              <Link
                key={advisor._id}
                to={`/community/advisors/${advisor._id}`}
                style={styles.featuredCard}
              >
                <div style={styles.featuredBadge}>Featured</div>
                {advisor.socialProfileId?.avatar ? (
                  <img 
                    src={advisor.socialProfileId.avatar} 
                    alt="" 
                    style={styles.featuredAvatar} 
                  />
                ) : (
                  <div style={styles.featuredAvatarPlaceholder}>
                    {advisor.socialProfileId?.displayName?.charAt(0) || '?'}
                  </div>
                )}
                <h3 style={styles.featuredName}>
                  {advisor.socialProfileId?.displayName}
                  {advisor.socialProfileId?.badges?.vipProvider && (
                    <span style={styles.vipBadgeSmall} title="VIP Professional">
                      <Crown size={12} />
                    </span>
                  )}
                </h3>
                <p style={styles.featuredTitle}>{advisor.title}</p>
                <div style={styles.ratingRow}>
                  <Star size={14} color="#cfb53b" fill="#cfb53b" />
                  <span>{advisor.stats?.rating?.toFixed(1) || 'New'}</span>
                  <span style={styles.reviewCount}>
                    ({advisor.stats?.reviewCount || 0})
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* All Advisors */}
      <div style={styles.advisorsList}>
        <h2 style={styles.sectionTitle}>
          {filters.specializations.length > 0 ? 'Matching Advisors' : 'All Advisors'}
        </h2>
        
        {loading ? (
          <div style={styles.loadingContainer}>
            <div style={styles.spinner}></div>
          </div>
        ) : advisors.length === 0 ? (
          <div style={styles.emptyState}>
            <Briefcase size={48} color="#888" />
            <h3>No advisors found</h3>
            <p>Try adjusting your filters</p>
          </div>
        ) : (
          advisors.map(advisor => {
            const isPro = advisor.isPro || advisor.subscription?.plan === 'advisor_pro';
            const isVip = advisor.socialProfileId?.badges?.vipProvider;
            
            return (
              <Link
                key={advisor._id}
                to={`/community/advisors/${advisor._id}`}
                style={{
                  ...styles.advisorCard,
                  ...(isPro && styles.proAdvisorCard)
                }}
              >
                {/* Pro Badge Ribbon */}
                {isPro && (
                  <div style={styles.proRibbon}>
                    <Crown size={12} />
                    PRO
                  </div>
                )}
                
                <div style={styles.advisorHeader}>
                  {advisor.socialProfileId?.avatar ? (
                    <img 
                      src={advisor.socialProfileId.avatar} 
                      alt="" 
                      style={styles.advisorAvatar} 
                    />
                  ) : (
                    <div style={styles.advisorAvatarPlaceholder}>
                      {advisor.socialProfileId?.displayName?.charAt(0) || '?'}
                    </div>
                  )}
                  <div style={styles.advisorInfo}>
                    <div style={styles.advisorNameRow}>
                      <h3 style={styles.advisorName}>
                        {advisor.socialProfileId?.displayName}
                      </h3>
                      {advisor.verificationStatus === 'verified' && (
                        <Shield size={16} color="#34a853" title="Verified" />
                      )}
                      {isVip && (
                        <span style={styles.vipBadge} title="VIP Professional">
                          <Crown size={14} />
                          <span>VIP</span>
                        </span>
                      )}
                      {isPro && !isVip && (
                        <span style={styles.proBadge} title="Pro Advisor">
                          <Crown size={14} />
                          <span>PRO</span>
                        </span>
                      )}
                    </div>
                    <p style={styles.advisorTitle}>{advisor.title}</p>
                    {advisor.firm && (
                      <p style={styles.advisorFirm}>{advisor.firm}</p>
                    )}
                  </div>
                </div>
                
                <div style={styles.advisorMeta}>
                  <div style={styles.ratingBadge}>
                    <Star size={14} color="#cfb53b" fill="#cfb53b" />
                    <span>{advisor.stats?.rating?.toFixed(1) || 'New'}</span>
                    <span style={styles.reviewCount}>
                      ({advisor.stats?.reviewCount || 0} reviews)
                    </span>
                  </div>
                  
                  {advisor.yearsExperience && (
                    <span style={styles.metaItem}>
                      <Clock size={14} /> {advisor.yearsExperience} years
                    </span>
                  )}
                  
                  {advisor.acceptingClients && (
                    <span style={styles.acceptingBadge}>
                      <Check size={14} /> Accepting Clients
                    </span>
                  )}
                  
                  {isPro && advisor.stats?.responseTime && (
                    <span style={styles.responseTimeBadge}>
                      <Clock size={12} /> {advisor.stats.responseTime.replace(/_/g, ' ')}
                    </span>
                  )}
                </div>
                
                {advisor.specializations?.length > 0 && (
                  <div style={styles.specializationTags}>
                    {advisor.specializations.slice(0, 4).map(spec => (
                      <span key={spec} style={styles.specTag}>
                        {spec.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                )}
                
                <ChevronRight size={20} color="#888" style={styles.chevron} />
              </Link>
            );
          })
        )}
      </div>

      {/* Actuarial Tools Section */}
      <div style={styles.actuarialSection}>
        <div style={styles.actuarialIcon}>
          <Activity size={24} color="#8b5cf6" />
        </div>
        <div style={styles.actuarialContent}>
          <h3 style={styles.actuarialTitle}>Actuarial Analysis Tools</h3>
          <p style={styles.actuarialText}>
            AI-powered life expectancy calculations and estate planning risk assessments for you and your beneficiaries.
          </p>
          <Link to="/actuarial" style={styles.actuarialButton}>
            <Activity size={16} />
            Access Actuarial Tools
          </Link>
        </div>
      </div>

      {/* Become an Advisor CTA */}
      <div style={styles.ctaSection}>
        <h3 style={styles.ctaTitle}>Are you a professional advisor?</h3>
        <p style={styles.ctaText}>
          Join our network of verified estate planning professionals
        </p>
        <div style={styles.ctaButtons}>
          <button 
            style={styles.ctaButton}
            onClick={() => navigate('/community/advisors/apply')}
          >
            Apply to Join
          </button>
          <button 
            style={styles.ctaButtonSecondary}
            onClick={() => navigate('/community/advisors/dashboard')}
          >
            Advisor Dashboard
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
    margin: '8px 0 4px 0'
  },
  subtitle: {
    fontSize: '0.95rem',
    color: '#888',
    margin: 0
  },
  matchCta: {
    margin: '16px 20px',
    padding: '20px',
    background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.15) 0%, rgba(184, 148, 45, 0.1) 100%)',
    border: '1px solid rgba(207, 181, 59, 0.3)',
    borderRadius: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '16px'
  },
  matchCtaContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px'
  },
  matchCtaIcon: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    background: 'rgba(207, 181, 59, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  matchCtaText: {
    flex: 1
  },
  matchCtaTitle: {
    fontSize: '1.05rem',
    fontWeight: '600',
    margin: '0 0 4px 0',
    color: 'var(--color-text)'
  },
  matchCtaDesc: {
    fontSize: '0.85rem',
    color: '#aaa',
    margin: 0
  },
  matchCtaButton: {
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
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  },
  professionalTypes: {
    display: 'flex',
    gap: '10px',
    padding: '0 20px',
    marginBottom: '8px',
    overflowX: 'auto',
    scrollbarWidth: 'none'
  },
  typeCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    minWidth: '70px'
  },
  typeIcon: {
    fontSize: '1.5rem'
  },
  typeName: {
    fontSize: '0.75rem',
    color: '#888'
  },
  searchSection: {
    padding: '16px 20px',
    display: 'flex',
    gap: '12px'
  },
  filterButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    cursor: 'pointer'
  },
  filterCount: {
    background: '#cfb53b',
    color: '#000',
    fontSize: '0.75rem',
    fontWeight: '600',
    borderRadius: '10px',
    padding: '2px 6px'
  },
  filtersPanel: {
    padding: '0 20px 16px',
    borderBottom: '1px solid var(--color-border)'
  },
  filterTitle: {
    fontSize: '0.9rem',
    fontWeight: '600',
    margin: '0 0 12px 0',
    color: '#aaa'
  },
  filterChips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '16px'
  },
  filterChip: {
    padding: '6px 12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    color: '#888',
    fontSize: '0.8rem',
    cursor: 'pointer'
  },
  filterChipActive: {
    background: 'rgba(207, 181, 59, 0.2)',
    borderColor: 'rgba(207, 181, 59, 0.3)',
    color: '#cfb53b'
  },
  filterRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginTop: '12px'
  },
  filterLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '0.9rem',
    color: '#aaa'
  },
  checkbox: {
    accentColor: '#cfb53b'
  },
  select: {
    padding: '6px 12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '6px',
    color: 'var(--color-text)',
    fontSize: '0.85rem'
  },
  featuredSection: {
    padding: '20px'
  },
  sectionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '1.1rem',
    fontWeight: '600',
    margin: '0 0 16px 0'
  },
  featuredGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
    gap: '12px'
  },
  featuredCard: {
    position: 'relative',
    padding: '20px 12px',
    background: 'rgba(207, 181, 59, 0.05)',
    border: '1px solid rgba(207, 181, 59, 0.2)',
    borderRadius: '16px',
    textDecoration: 'none',
    color: 'var(--color-text)',
    textAlign: 'center'
  },
  featuredBadge: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    padding: '2px 8px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    borderRadius: '4px',
    fontSize: '0.65rem',
    fontWeight: '600',
    color: '#000'
  },
  featuredAvatar: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    objectFit: 'cover',
    margin: '0 auto 12px'
  },
  featuredAvatarPlaceholder: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.5rem',
    fontWeight: '600',
    color: '#000',
    margin: '0 auto 12px'
  },
  featuredName: {
    fontSize: '0.95rem',
    fontWeight: '600',
    margin: '0 0 4px 0'
  },
  featuredTitle: {
    fontSize: '0.8rem',
    color: '#888',
    margin: '0 0 8px 0'
  },
  ratingRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
    fontSize: '0.85rem'
  },
  reviewCount: {
    color: '#888',
    fontSize: '0.8rem'
  },
  advisorsList: {
    padding: '0 20px'
  },
  loadingContainer: {
    display: 'flex',
    justifyContent: 'center',
    padding: '40px 0'
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '3px solid rgba(207, 181, 59, 0.3)',
    borderTopColor: '#cfb53b',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  emptyState: {
    textAlign: 'center',
    padding: '40px 20px',
    color: '#888'
  },
  advisorCard: {
    display: 'block',
    position: 'relative',
    padding: '16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    marginBottom: '12px',
    textDecoration: 'none',
    color: 'var(--color-text)',
    overflow: 'hidden'
  },
  proAdvisorCard: {
    background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.08) 0%, var(--color-surface) 100%)',
    border: '1px solid rgba(207, 181, 59, 0.2)'
  },
  proRibbon: {
    position: 'absolute',
    top: '12px',
    right: '-32px',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 40px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    color: '#000',
    fontSize: '0.65rem',
    fontWeight: '700',
    transform: 'rotate(45deg)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  proBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 8px',
    borderRadius: '6px',
    background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.25) 0%, rgba(184, 148, 45, 0.25) 100%)',
    border: '1px solid rgba(207, 181, 59, 0.5)',
    color: '#cfb53b',
    fontSize: '0.7rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  responseTimeBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.75rem',
    color: '#8b5cf6',
    padding: '2px 8px',
    background: 'rgba(139, 92, 246, 0.15)',
    borderRadius: '4px',
    textTransform: 'capitalize'
  },
  advisorHeader: {
    display: 'flex',
    gap: '12px',
    marginBottom: '12px'
  },
  advisorAvatar: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    objectFit: 'cover'
  },
  advisorAvatarPlaceholder: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.3rem',
    fontWeight: '600',
    color: '#000',
    flexShrink: 0
  },
  advisorInfo: {
    flex: 1
  },
  advisorNameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  vipBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 8px',
    borderRadius: '6px',
    background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.2) 0%, rgba(218, 165, 32, 0.2) 100%)',
    border: '1px solid rgba(207, 181, 59, 0.4)',
    color: '#cfb53b',
    fontSize: '0.7rem',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  vipBadgeSmall: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: '6px',
    padding: '2px 4px',
    borderRadius: '4px',
    background: 'rgba(207, 181, 59, 0.2)',
    border: '1px solid rgba(207, 181, 59, 0.4)',
    color: '#cfb53b'
  },
  advisorName: {
    fontSize: '1.05rem',
    fontWeight: '600',
    margin: 0
  },
  advisorTitle: {
    fontSize: '0.9rem',
    color: '#cfb53b',
    margin: '2px 0'
  },
  advisorFirm: {
    fontSize: '0.85rem',
    color: '#888',
    margin: 0
  },
  advisorMeta: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '12px'
  },
  ratingBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.85rem'
  },
  metaItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.85rem',
    color: '#888'
  },
  acceptingBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.8rem',
    color: '#34a853',
    padding: '2px 8px',
    background: 'rgba(52, 168, 83, 0.15)',
    borderRadius: '4px'
  },
  specializationTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px'
  },
  specTag: {
    padding: '4px 8px',
    background: 'rgba(66, 133, 244, 0.15)',
    borderRadius: '4px',
    fontSize: '0.75rem',
    color: '#4285f4',
    textTransform: 'capitalize'
  },
  chevron: {
    position: 'absolute',
    right: '16px',
    top: '50%',
    transform: 'translateY(-50%)'
  },
  actuarialSection: {
    margin: '32px 20px 0',
    padding: '20px',
    background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.05) 100%)',
    border: '1px solid rgba(139, 92, 246, 0.2)',
    borderRadius: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '16px'
  },
  actuarialIcon: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    background: 'rgba(139, 92, 246, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  actuarialContent: {
    flex: 1
  },
  actuarialTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    margin: '0 0 4px 0',
    color: '#f9fafb'
  },
  actuarialText: {
    fontSize: '0.85rem',
    color: '#9ca3af',
    margin: '0 0 12px 0'
  },
  actuarialButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 16px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    border: 'none',
    borderRadius: '8px',
    color: 'var(--color-text)',
    fontSize: '0.85rem',
    fontWeight: '500',
    textDecoration: 'none',
    cursor: 'pointer'
  },
  ctaSection: {
    margin: '32px 20px 0',
    padding: '24px',
    background: 'rgba(207, 181, 59, 0.1)',
    border: '1px solid rgba(207, 181, 59, 0.2)',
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
    padding: '12px 24px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    border: 'none',
    borderRadius: '10px',
    color: '#000',
    fontSize: '0.95rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  ctaButtonSecondary: {
    padding: '12px 24px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    fontWeight: '500',
    cursor: 'pointer'
  }
};

export default Advisors;

