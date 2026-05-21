import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Search, Filter, Users, MapPin, Briefcase,
  Shield, ChevronRight, X, UserPlus, Star, Award
} from 'lucide-react';
import { API } from '../../config';

const INTERESTS = [
  { id: 'estate_planning', label: 'Estate Planning' },
  { id: 'crypto_assets', label: 'Crypto Assets' },
  { id: 'real_estate', label: 'Real Estate' },
  { id: 'business_succession', label: 'Business Succession' },
  { id: 'family_trusts', label: 'Family Trusts' },
  { id: 'tax_planning', label: 'Tax Planning' },
  { id: 'international_planning', label: 'International' },
  { id: 'islamic_inheritance', label: 'Islamic Law' }
];

function Discover() {
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    fetchProfiles();
  }, [selectedInterests, page]);

  const fetchProfiles = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedInterests.length) {
        params.append('interests', selectedInterests.join(','));
      }
      if (searchQuery) {
        params.append('search', searchQuery);
      }
      params.append('page', page);
      params.append('limit', 20);
      
      const response = await fetch(`${API.URL}/api/social/discover?${params}`, {
        credentials: 'include'
      });
      const data = await response.json();
      
      if (page === 1) {
        setProfiles(data.profiles || []);
      } else {
        setProfiles(prev => [...prev, ...(data.profiles || [])]);
      }
      
      setHasMore(data.pagination?.page < data.pagination?.pages);
    } catch (err) {
      console.error('Error fetching profiles:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchProfiles();
  };

  const toggleInterest = (interest) => {
    setSelectedInterests(prev => 
      prev.includes(interest)
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
    setPage(1);
  };

  const clearFilters = () => {
    setSelectedInterests([]);
    setSearchQuery('');
    setPage(1);
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <Link to="/community" style={styles.backLink}>← Community</Link>
        <h1 style={styles.title}>Discover Members</h1>
        <p style={styles.subtitle}>
          Connect with other KYC-verified members
        </p>
      </header>

      {/* Search */}
      <form onSubmit={handleSearch} style={styles.searchForm}>
        <div style={styles.searchWrapper}>
          <Search size={18} color="#888" style={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search by name or interests..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={styles.searchInput}
          />
        </div>
        <button 
          type="button"
          style={styles.filterButton}
          onClick={() => setShowFilters(!showFilters)}
        >
          <Filter size={18} />
          {selectedInterests.length > 0 && (
            <span style={styles.filterBadge}>{selectedInterests.length}</span>
          )}
        </button>
      </form>

      {/* Filters */}
      {showFilters && (
        <div style={styles.filtersPanel}>
          <div style={styles.filtersHeader}>
            <h4 style={styles.filtersTitle}>Filter by Interests</h4>
            {selectedInterests.length > 0 && (
              <button style={styles.clearButton} onClick={clearFilters}>
                Clear all
              </button>
            )}
          </div>
          <div style={styles.interestChips}>
            {INTERESTS.map(interest => (
              <button
                key={interest.id}
                style={{
                  ...styles.interestChip,
                  ...(selectedInterests.includes(interest.id) && styles.interestChipActive)
                }}
                onClick={() => toggleInterest(interest.id)}
              >
                {interest.label}
                {selectedInterests.includes(interest.id) && (
                  <X size={14} style={{ marginLeft: '4px' }} />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {loading && page === 1 ? (
        <div style={styles.loadingContainer}>
          <div style={styles.spinner}></div>
        </div>
      ) : profiles.length === 0 ? (
        <div style={styles.emptyState}>
          <Users size={48} color="#888" />
          <h3>No members found</h3>
          <p>Try adjusting your search or filters</p>
        </div>
      ) : (
        <div style={styles.profilesList}>
          {profiles.map(profile => {
            // Check if this is an early access user without social profile
            const isEarlyUser = profile.type === 'early';
            const canNavigate = profile.profileUrl || !isEarlyUser;
            
            const CardWrapper = canNavigate ? Link : 'div';
            const cardProps = canNavigate ? { to: profile.profileUrl || `/community/profile/${profile.handle}` } : {};
            
            return (
              <CardWrapper
                key={profile._id}
                {...cardProps}
                style={{
                  ...styles.profileCard,
                  ...(isEarlyUser && !canNavigate ? styles.earlyUserCard : {})
                }}
              >
                {profile.avatar ? (
                  <img src={profile.avatar} alt="" style={styles.avatar} />
                ) : (
                  <div style={{
                    ...styles.avatarPlaceholder,
                    ...(isEarlyUser ? styles.earlyAvatarPlaceholder : {})
                  }}>
                    {profile.avatarInitial || profile.displayName?.charAt(0) || '?'}
                  </div>
                )}
                
                <div style={styles.profileInfo}>
                  <div style={styles.nameRow}>
                    <h3 style={styles.displayName}>{profile.displayName}</h3>
                    {profile.badges?.kycVerified && (
                      <Shield size={14} color="#34a853" title="KYC Verified" />
                    )}
                    {profile.badges?.earlyAccess && (
                      <Star size={14} color="#cfb53b" title="Early Access" />
                    )}
                    {profile.badges?.premium && (
                      <Award size={14} color="#8b5cf6" title="Premium Member" />
                    )}
                  </div>
                  <p style={styles.handle}>@{profile.handle}</p>
                  
                  {profile.bio && (
                    <p style={styles.bio}>{profile.bio}</p>
                  )}
                  
                  <div style={styles.metaRow}>
                    {profile.location && (
                      <span style={styles.metaItem}>
                        <MapPin size={12} /> {profile.location}
                      </span>
                    )}
                    {profile.profession && (
                      <span style={styles.metaItem}>
                        <Briefcase size={12} /> {profile.profession}
                      </span>
                    )}
                    {profile.points !== undefined && (
                      <span style={styles.metaItem}>
                        <Star size={12} /> {profile.points} points
                      </span>
                    )}
                    {profile.referralCount !== undefined && profile.referralCount > 0 && (
                      <span style={styles.metaItem}>
                        <Users size={12} /> {profile.referralCount} referrals
                      </span>
                    )}
                  </div>
                  
                  {profile.interests?.length > 0 && (
                    <div style={styles.interestTags}>
                      {profile.interests.slice(0, 3).map(interest => (
                        <span key={interest} style={styles.interestTag}>
                          {interest.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  {profile.needsProfile && (
                    <div style={styles.needsProfileTag}>
                      Early Access Member - Profile Coming Soon
                    </div>
                  )}
                </div>
                
                {canNavigate ? (
                  <ChevronRight size={20} color="#888" />
                ) : (
                  <div style={styles.comingSoon}>
                    Coming Soon
                  </div>
                )}
              </CardWrapper>
            );
          })}
          
          {/* Load More */}
          {hasMore && (
            <button
              style={styles.loadMoreButton}
              onClick={() => setPage(p => p + 1)}
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Load More'}
            </button>
          )}
        </div>
      )}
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
  searchForm: {
    display: 'flex',
    gap: '12px',
    padding: '16px 20px'
  },
  searchWrapper: {
    position: 'relative',
    flex: 1
  },
  searchIcon: {
    position: 'absolute',
    left: '14px',
    top: '50%',
    transform: 'translateY(-50%)'
  },
  searchInput: {
    width: '100%',
    padding: '12px 12px 12px 44px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box'
  },
  filterButton: {
    position: 'relative',
    padding: '12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    color: 'var(--color-text)',
    cursor: 'pointer'
  },
  filterBadge: {
    position: 'absolute',
    top: '-4px',
    right: '-4px',
    background: '#cfb53b',
    color: '#000',
    fontSize: '0.7rem',
    fontWeight: '600',
    borderRadius: '10px',
    padding: '2px 6px'
  },
  filtersPanel: {
    padding: '0 20px 16px'
  },
  filtersHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px'
  },
  filtersTitle: {
    fontSize: '0.9rem',
    fontWeight: '600',
    margin: 0,
    color: '#aaa'
  },
  clearButton: {
    background: 'none',
    border: 'none',
    color: '#cfb53b',
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  interestChips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px'
  },
  interestChip: {
    display: 'flex',
    alignItems: 'center',
    padding: '6px 12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    color: '#888',
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  interestChipActive: {
    background: 'rgba(207, 181, 59, 0.2)',
    borderColor: 'rgba(207, 181, 59, 0.3)',
    color: '#cfb53b'
  },
  loadingContainer: {
    display: 'flex',
    justifyContent: 'center',
    padding: '60px 0'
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
    padding: '60px 20px',
    color: '#888'
  },
  profilesList: {
    padding: '0 20px'
  },
  profileCard: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    padding: '16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    marginBottom: '12px',
    textDecoration: 'none',
    color: 'var(--color-text)'
  },
  avatar: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    objectFit: 'cover',
    flexShrink: 0
  },
  avatarPlaceholder: {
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
  profileInfo: {
    flex: 1,
    minWidth: 0
  },
  nameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  displayName: {
    fontSize: '1rem',
    fontWeight: '600',
    margin: 0
  },
  handle: {
    fontSize: '0.85rem',
    color: '#888',
    margin: '2px 0 8px 0'
  },
  bio: {
    fontSize: '0.9rem',
    color: '#aaa',
    margin: '0 0 8px 0',
    lineHeight: 1.4,
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden'
  },
  metaRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '8px'
  },
  metaItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.8rem',
    color: '#666'
  },
  interestTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px'
  },
  interestTag: {
    padding: '2px 8px',
    background: 'rgba(207, 181, 59, 0.15)',
    borderRadius: '4px',
    fontSize: '0.7rem',
    color: '#cfb53b',
    textTransform: 'capitalize'
  },
  loadMoreButton: {
    width: '100%',
    padding: '14px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    cursor: 'pointer',
    marginTop: '8px'
  },
  earlyUserCard: {
    cursor: 'default',
    opacity: 0.9
  },
  earlyAvatarPlaceholder: {
    background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)'
  },
  needsProfileTag: {
    marginTop: '8px',
    padding: '4px 8px',
    background: 'rgba(139, 92, 246, 0.1)',
    border: '1px solid rgba(139, 92, 246, 0.2)',
    borderRadius: '4px',
    color: '#a78bfa',
    fontSize: '0.75rem',
    display: 'inline-block'
  },
  comingSoon: {
    padding: '6px 10px',
    background: 'rgba(139, 92, 246, 0.1)',
    borderRadius: '6px',
    color: '#a78bfa',
    fontSize: '0.8rem',
    fontWeight: '500'
  }
};

export default Discover;

