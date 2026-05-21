import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Link2, AlertCircle, Check, ChevronDown, ChevronRight,
  Plus, FileText, Users, DollarSign, RefreshCw
} from 'lucide-react';
import { VaultService } from '../../services/vault';

/**
 * EstateSelector - Allows users to link an existing estate (smart contract) 
 * to a legal document instead of manually entering beneficiaries/assets
 */
function EstateSelector({ onEstateSelect, selectedEstate, documentType = 'will' }) {
  const [estates, setEstates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isExpanded, setIsExpanded] = useState(true);
  const [selectedId, setSelectedId] = useState(selectedEstate?.id || null);

  useEffect(() => {
    loadEstates();
  }, []);

  const loadEstates = async () => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('[EstateSelector] Starting to load estates...');
      
      // First check session to get user info with wallets
      const user = await VaultService.checkSession();
      console.log('[EstateSelector] User session:', user ? 'authenticated' : 'not authenticated');
      
      if (!user) {
        setError('Please log in to view your estates');
        setIsLoading(false);
        return;
      }

      // Set user for VaultService
      VaultService.setUser(user);
      
      // Now get estates
      console.log('[EstateSelector] Fetching estates...');
      const response = await VaultService.getContracts();
      console.log('[EstateSelector] getContracts response:', response);
      
      // Include both deployed and draft contracts
      const allEstates = [
        ...(response.contracts || []).map(c => ({ 
          ...c, 
          isDraft: false,
          // Map contract config to expected format
          beneficiaries: c.config?.beneficiaries || [],
          assets: c.config?.assets || []
        })),
        ...(response.drafts || []).map(d => ({ 
          ...d, 
          isDraft: true,
          // For drafts, beneficiaries/assets may not be available without PIN
          beneficiaries: d.beneficiaries || [],
          assets: d.assets || []
        }))
      ];
      
      console.log('[EstateSelector] Loaded estates:', allEstates);
      
      if (allEstates.length === 0) {
        console.log('[EstateSelector] No estates found - drafts:', response.drafts?.length || 0, ', contracts:', response.contracts?.length || 0);
      }
      
      setEstates(allEstates);
    } catch (err) {
      console.error('[EstateSelector] Failed to load estates:', err);
      setError('Failed to load your estates');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelect = (estate) => {
    setSelectedId(estate.id || estate._id || estate.contractAddress);
    
    // Extract beneficiaries and assets from the estate
    const estateData = {
      id: estate.id || estate._id || estate.contractAddress,
      name: estate.name || `Estate ${estate.contractAddress?.slice(0, 8)}...`,
      isDraft: estate.isDraft,
      contractAddress: estate.contractAddress,
      network: estate.network,
      beneficiaries: estate.config?.beneficiaries || estate.beneficiaries || [],
      assets: estate.config?.assets || estate.assets || [],
      owner: estate.owner,
      config: estate.config
    };
    
    onEstateSelect(estateData);
  };

  const formatAddress = (address) => {
    if (!address) return 'Draft';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getStatusBadge = (estate) => {
    if (estate.isDraft) {
      return (
        <span style={{
          background: 'rgba(255, 152, 0, 0.2)',
          color: '#ff9800',
          padding: '0.2rem 0.5rem',
          borderRadius: '12px',
          fontSize: '0.7rem',
          fontWeight: '600'
        }}>
          DRAFT
        </span>
      );
    }
    return (
      <span style={{
        background: 'rgba(76, 175, 80, 0.2)',
        color: '#4caf50',
        padding: '0.2rem 0.5rem',
        borderRadius: '12px',
        fontSize: '0.7rem',
        fontWeight: '600'
      }}>
        DEPLOYED
      </span>
    );
  };

  if (isLoading) {
    return (
      <div style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '12px',
        padding: '2rem',
        textAlign: 'center'
      }}>
        <RefreshCw size={24} color="#cfb53b" style={{ animation: 'spin 1s linear infinite' }} />
        <p style={{ marginTop: '0.75rem', opacity: 0.6 }}>Loading your estates...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Error state - show error message (e.g. not authenticated, load failure)
  if (error && estates.length === 0) {
    return (
      <div style={{
        background: 'rgba(255, 107, 107, 0.05)',
        border: '1px solid rgba(255, 107, 107, 0.2)',
        borderRadius: '12px',
        padding: '2rem',
        textAlign: 'center'
      }}>
        <div style={{
          background: 'rgba(255, 107, 107, 0.1)',
          width: 'fit-content',
          padding: '1rem',
          borderRadius: '50%',
          margin: '0 auto 1rem'
        }}>
          <AlertCircle size={32} color="#ff6b6b" />
        </div>
        <h3 style={{ marginBottom: '0.5rem' }}>Unable to Load Estates</h3>
        <p style={{ opacity: 0.7, marginBottom: '1.5rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
          {error}
        </p>
        <button
          onClick={loadEstates}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'var(--color-surface)',
            color: 'var(--color-text)',
            padding: '0.75rem 1.5rem',
            borderRadius: '25px',
            border: '1px solid var(--color-border)',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          <RefreshCw size={18} /> Try Again
        </button>
      </div>
    );
  }

  // No estates - prompt user to create one
  if (estates.length === 0) {
    return (
      <div style={{
        background: 'rgba(207, 181, 59, 0.05)',
        border: '1px solid rgba(207, 181, 59, 0.2)',
        borderRadius: '12px',
        padding: '2rem',
        textAlign: 'center'
      }}>
        <div style={{
          background: 'rgba(207, 181, 59, 0.1)',
          width: 'fit-content',
          padding: '1rem',
          borderRadius: '50%',
          margin: '0 auto 1rem'
        }}>
          <AlertCircle size={32} color="#cfb53b" />
        </div>
        <h3 style={{ marginBottom: '0.5rem' }}>No Estates Found</h3>
        <p style={{ opacity: 0.7, marginBottom: '1.5rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
          You need to create an estate first before generating a {documentType}. 
          Your estate defines your beneficiaries and assets.
        </p>
        <Link
          to="/wizard"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
            color: 'black',
            padding: '0.75rem 1.5rem',
            borderRadius: '25px',
            textDecoration: 'none',
            fontWeight: 'bold'
          }}
        >
          <Plus size={18} /> Create Your First Estate
        </Link>
      </div>
    );
  }

  return (
    <div style={{
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1rem 1.25rem',
          background: 'transparent',
          border: 'none',
          color: 'var(--color-text)',
          cursor: 'pointer'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link2 size={20} color="#cfb53b" />
          <span style={{ fontWeight: '600', fontSize: '1rem' }}>LINK TO ESTATE</span>
        </div>
        {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
      </button>

      {isExpanded && (
        <div style={{ padding: '0 1.25rem 1.25rem' }}>
          <p style={{ 
            fontSize: '0.9rem', 
            opacity: 0.7, 
            marginBottom: '1rem',
            lineHeight: 1.5
          }}>
            Select an estate to automatically include its beneficiaries and assets in this {documentType}.
          </p>

          {error && (
            <div style={{
              background: 'rgba(255, 107, 107, 0.1)',
              border: '1px solid rgba(255, 107, 107, 0.3)',
              borderRadius: '8px',
              padding: '0.75rem',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <AlertCircle size={16} color="#ff6b6b" />
              <span style={{ color: '#ff6b6b', fontSize: '0.9rem' }}>{error}</span>
            </div>
          )}

          {/* Estate List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {estates.map((estate) => {
              const estateId = estate.id || estate._id || estate.contractAddress;
              const isSelected = selectedId === estateId;
              const beneficiaryCount = estate.config?.beneficiaries?.length || estate.beneficiaries?.length || 0;
              const assetCount = estate.config?.assets?.length || estate.assets?.length || 0;

              return (
                <button
                  key={estateId}
                  onClick={() => handleSelect(estate)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1rem',
                    background: isSelected 
                      ? 'rgba(207, 181, 59, 0.1)' 
                      : 'var(--color-surface)',
                    border: isSelected 
                      ? '2px solid #cfb53b' 
                      : '1px solid var(--color-border)',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    color: 'var(--color-text)',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.75rem',
                      marginBottom: '0.5rem'
                    }}>
                      <FileText size={18} color={isSelected ? '#cfb53b' : 'var(--color-text-muted)'} />
                      <span style={{ fontWeight: '500' }}>
                        {estate.name || `Estate ${formatAddress(estate.contractAddress)}`}
                      </span>
                      {getStatusBadge(estate)}
                    </div>
                    
                    <div style={{ 
                      display: 'flex', 
                      gap: '1.5rem',
                      fontSize: '0.85rem',
                      opacity: 0.6
                    }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Users size={14} /> {beneficiaryCount} beneficiar{beneficiaryCount !== 1 ? 'ies' : 'y'}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <DollarSign size={14} /> {assetCount} asset{assetCount !== 1 ? 's' : ''}
                      </span>
                      {estate.network && (
                        <span>{estate.network}</span>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <div style={{
                      background: '#cfb53b',
                      borderRadius: '50%',
                      padding: '0.25rem'
                    }}>
                      <Check size={16} color="black" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Create new estate link */}
          <Link
            to="/wizard"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              marginTop: '1rem',
              padding: '0.75rem',
              background: 'transparent',
              border: '1px dashed var(--color-border)',
              borderRadius: '8px',
              color: 'var(--color-text-muted)',
              textDecoration: 'none',
              fontSize: '0.9rem',
              transition: 'all 0.2s'
            }}
          >
            <Plus size={16} /> Create New Estate
          </Link>

          {/* Selected estate preview */}
          {selectedId && (
            <SelectedEstatePreview 
              estate={estates.find(e => 
                (e.id || e._id || e.contractAddress) === selectedId
              )} 
            />
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Preview of selected estate's beneficiaries and assets
 */
function SelectedEstatePreview({ estate }) {
  if (!estate) return null;

  const beneficiaries = estate.config?.beneficiaries || estate.beneficiaries || [];
  const assets = estate.config?.assets || estate.assets || [];

  return (
    <div style={{
      marginTop: '1.25rem',
      padding: '1rem',
      background: 'rgba(207, 181, 59, 0.05)',
      border: '1px solid rgba(207, 181, 59, 0.15)',
      borderRadius: '10px'
    }}>
      <h4 style={{ 
        marginBottom: '1rem', 
        fontSize: '0.9rem', 
        color: '#cfb53b',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem'
      }}>
        <Check size={16} /> Estate Linked - Data Preview
      </h4>

      {/* Beneficiaries Preview */}
      {beneficiaries.length > 0 && (
        <div style={{ marginBottom: '1rem' }}>
          <h5 style={{ 
            fontSize: '0.8rem', 
            opacity: 0.6, 
            marginBottom: '0.5rem',
            textTransform: 'uppercase'
          }}>
            Beneficiaries ({beneficiaries.length})
          </h5>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {beneficiaries.map((b, i) => (
              <span 
                key={i}
                style={{
                  background: 'var(--color-surface)',
                  padding: '0.35rem 0.75rem',
                  borderRadius: '15px',
                  fontSize: '0.85rem'
                }}
              >
                {b.name || `${b.firstName || ''} ${b.lastName || ''}`.trim() || `Beneficiary ${i + 1}`}
                {b.sharePercent && ` (${b.sharePercent}%)`}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Assets Preview */}
      {assets.length > 0 && (
        <div>
          <h5 style={{ 
            fontSize: '0.8rem', 
            opacity: 0.6, 
            marginBottom: '0.5rem',
            textTransform: 'uppercase'
          }}>
            Assets ({assets.length})
          </h5>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {assets.map((a, i) => (
              <span 
                key={i}
                style={{
                  background: 'var(--color-surface)',
                  padding: '0.35rem 0.75rem',
                  borderRadius: '15px',
                  fontSize: '0.85rem'
                }}
              >
                {a.description || a.type || `Asset ${i + 1}`}
              </span>
            ))}
          </div>
        </div>
      )}

      {beneficiaries.length === 0 && assets.length === 0 && (
        <p style={{ fontSize: '0.85rem', opacity: 0.6 }}>
          This estate has no beneficiaries or assets defined yet. 
          You can still link it and add them later.
        </p>
      )}
    </div>
  );
}

export default EstateSelector;

