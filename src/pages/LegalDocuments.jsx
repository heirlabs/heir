import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  FileText, Plus, ArrowLeft, Shield, Filter, Search, 
  SortAsc, SortDesc, RefreshCw, LayoutGrid, List
} from 'lucide-react';
import LegalDocumentsList from '../components/legal/LegalDocumentsList';
import LifeStageSelector from '../components/legal/LifeStageSelector';
import DocumentRecommendations from '../components/legal/DocumentRecommendations';
import BackToDashboard from '../components/common/BackToDashboard';
import { LegalDocumentsService } from '../services/legalDocuments';
import { OpenSignService } from '../services/opensign';
import { VaultService } from '../services/vault';

function LegalDocuments({ onBackToDashboard }) {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [linkedContracts, setLinkedContracts] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [profile, setProfile] = useState(null);
  
  // Filters and View Options
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortOrder, setSortOrder] = useState('desc'); // desc = newest first
  const [selectedLifeStage, setSelectedLifeStage] = useState('young-adult');
  const [viewMode, setViewMode] = useState('recommendations'); // 'recommendations' or 'list'

  useEffect(() => {
    loadDocuments();
    loadProfile();
    loadLifeStagePreference();
  }, []);

  const loadProfile = () => {
    const user = VaultService.user;
    if (user) {
      setProfile(user.profile);
    }
  };

  const loadLifeStagePreference = async () => {
    try {
      const { lifeStage } = await LegalDocumentsService.getLifeStagePreference();
      setSelectedLifeStage(lifeStage);
    } catch (error) {
      console.error('Failed to load life stage preference:', error);
      // Use default 'young-adult'
    }
  };

  const loadDocuments = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const data = await LegalDocumentsService.getDocuments();
      setDocuments(data.documents || []);
      setLinkedContracts(data.linkedContracts || {});
    } catch (err) {
      console.error('Failed to load documents:', err);
      setError(err.message || 'Failed to load documents');
    } finally {
      setIsLoading(false);
    }
  };

  const handleView = (doc) => {
    navigate(`/legal-documents/view/${doc.id}`);
  };

  const handleEdit = (doc) => {
    navigate(`/legal-documents/edit/${doc.id}`);
  };

  const handleDelete = async (doc) => {
    if (!window.confirm(`Are you sure you want to delete this ${doc.type.replace('_', ' ')}? This cannot be undone.`)) {
      return;
    }

    try {
      await LegalDocumentsService.deleteDocument(doc.id);
      setDocuments(prev => prev.filter(d => d.id !== doc.id));
    } catch (err) {
      console.error('Failed to delete document:', err);
      alert(err.message || 'Failed to delete document');
    }
  };

  const handleSign = (doc) => {
    navigate(`/legal-documents/sign/${doc.id}`);
  };

  const handleDownload = async (doc) => {
    try {
      const blob = await OpenSignService.downloadSignedDocument(doc.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.name || doc.type}_signed.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download document:', err);
      alert(err.message || 'Failed to download document');
    }
  };

  const handleLink = (doc) => {
    navigate(`/legal-documents/link/${doc.id}`);
  };

  const handleCreateDocument = (documentType) => {
    navigate(`/legal-documents/new?type=${documentType}`);
  };

  const handleLifeStageChange = async (stage) => {
    setSelectedLifeStage(stage);
    try {
      await LegalDocumentsService.saveLifeStagePreference(stage);
    } catch (error) {
      console.error('Failed to save life stage preference:', error);
      // Continue anyway, it's saved locally as fallback
    }
  };

  // Filter and sort documents
  const filteredDocuments = documents
    .filter(doc => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const name = (doc.name || '').toLowerCase();
        const type = doc.type.toLowerCase();
        if (!name.includes(query) && !type.includes(query)) {
          return false;
        }
      }
      
      // Type filter
      if (filterType !== 'all' && doc.type !== filterType) {
        return false;
      }
      
      // Status filter
      if (filterStatus !== 'all' && doc.status !== filterStatus) {
        return false;
      }
      
      return true;
    })
    .sort((a, b) => {
      const dateA = new Date(a.createdAt || 0);
      const dateB = new Date(b.createdAt || 0);
      const timeA = isNaN(dateA.getTime()) ? 0 : dateA.getTime();
      const timeB = isNaN(dateB.getTime()) ? 0 : dateB.getTime();
      return sortOrder === 'desc' ? timeB - timeA : timeA - timeB;
    });

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      padding: '2rem',
      fontFamily: 'Inter, sans-serif'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Back Navigation */}
        <BackToDashboard 
          onBackToDashboard={onBackToDashboard} 
          fallbackNavigate={navigate}
          section="legal-documents"
          style={{ margin: '1rem 0' }}
        />

        {/* Header */}
        <header style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: '3rem' 
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <img src="/assets/logo-geometric.png" alt="Heir" style={{ height: '36px' }} />
            <span style={{ fontSize: '1.3rem', fontWeight: 'bold', letterSpacing: '2px' }}>HEIR</span>
          </div>
        </header>

        {/* Page Title */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'flex-start',
          marginBottom: '2rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div>
            <h1 style={{ 
              fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', 
              marginBottom: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}>
              <FileText color="#cfb53b" /> Legal Documents
            </h1>
            <p style={{ opacity: 0.6, fontSize: '1rem', maxWidth: '600px' }}>
              Get personalized document recommendations based on your life stage and create essential legal documents.
            </p>
          </div>
          
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            {/* View Mode Toggle */}
            <div style={{
              background: 'var(--color-surface)',
              borderRadius: '8px',
              padding: '0.25rem',
              display: 'flex',
              gap: '0.25rem'
            }}>
              <button
                onClick={() => setViewMode('recommendations')}
                style={{
                  background: viewMode === 'recommendations' ? 'rgba(207, 181, 59, 0.2)' : 'transparent',
                  border: viewMode === 'recommendations' ? '1px solid rgba(207, 181, 59, 0.4)' : '1px solid transparent',
                  color: viewMode === 'recommendations' ? '#cfb53b' : 'var(--color-text-muted)',
                  padding: '0.5rem 0.75rem',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}
              >
                <LayoutGrid size={14} /> Recommendations
              </button>
              <button
                onClick={() => setViewMode('list')}
                style={{
                  background: viewMode === 'list' ? 'rgba(207, 181, 59, 0.2)' : 'transparent',
                  border: viewMode === 'list' ? '1px solid rgba(207, 181, 59, 0.4)' : '1px solid transparent',
                  color: viewMode === 'list' ? '#cfb53b' : 'var(--color-text-muted)',
                  padding: '0.5rem 0.75rem',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}
              >
                <List size={14} /> My Documents
              </button>
            </div>

            <button
              onClick={() => navigate('/legal-documents/new')}
              style={{
                background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
                color: 'black',
                border: 'none',
                padding: '0.875rem 1.5rem',
                borderRadius: '25px',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.95rem',
                boxShadow: '0 4px 15px rgba(207, 181, 59, 0.3)'
              }}
            >
              <Plus size={18} /> Create Document
            </button>
          </div>
        </div>

        {/* Life Stage Selector */}
        <div style={{ marginBottom: '2rem' }}>
          <LifeStageSelector
            selectedStage={selectedLifeStage}
            onStageSelect={handleLifeStageChange}
          />
        </div>

        {/* Filters - Only show in list mode */}
        {viewMode === 'list' && (
          <div style={{
            background: 'var(--color-surface)',
            borderRadius: '12px',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            gap: '1rem',
            flexWrap: 'wrap',
            alignItems: 'center'
          }}>
          {/* Search */}
          <div style={{ 
            position: 'relative', 
            flex: '1 1 200px',
            minWidth: '200px'
          }}>
            <Search 
              size={16} 
              style={{ 
                position: 'absolute', 
                left: '0.75rem', 
                top: '50%', 
                transform: 'translateY(-50%)',
                color: 'var(--color-text-subtle)'
              }} 
            />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem 0.75rem 0.6rem 2.25rem',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                color: 'var(--color-text)',
                fontSize: '0.9rem',
                outline: 'none'
              }}
            />
          </div>

          {/* Type Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={14} color="var(--color-text-muted)" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                padding: '0.6rem 0.75rem',
                color: 'var(--color-text)',
                fontSize: '0.9rem',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="all">All Types</option>
              <option value="will">Wills</option>
              <option value="trust">Trusts</option>
              <option value="poa">Power of Attorney</option>
              <option value="healthcare_directive">Healthcare Directive</option>
            </select>
          </div>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              padding: '0.6rem 0.75rem',
              color: 'var(--color-text)',
              fontSize: '0.9rem',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="all">All Status</option>
            <option value="draft">Draft</option>
            <option value="pending_signature">Pending Signature</option>
            <option value="signed">Signed</option>
            <option value="filed">Filed</option>
          </select>

          {/* Sort Toggle */}
          <button
            onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              padding: '0.6rem 0.75rem',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.85rem'
            }}
          >
            {sortOrder === 'desc' ? <SortDesc size={14} /> : <SortAsc size={14} />}
            {sortOrder === 'desc' ? 'Newest' : 'Oldest'}
          </button>

          {/* Refresh */}
          <button
            onClick={loadDocuments}
            disabled={isLoading}
            style={{
              background: 'transparent',
              border: 'none',
              padding: '0.5rem',
              color: 'var(--color-text-muted)',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title="Refresh"
          >
            <RefreshCw size={16} style={{ 
              animation: isLoading ? 'spin 1s linear infinite' : 'none' 
            }} />
          </button>
        </div>
        )}

        {/* Error Message */}
        {error && (
          <div style={{
            background: 'rgba(255, 107, 107, 0.1)',
            border: '1px solid rgba(255, 107, 107, 0.3)',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '1.5rem',
            color: '#ff6b6b'
          }}>
            {error}
          </div>
        )}

        {/* Main Content - Recommendations or Document List */}
        {viewMode === 'recommendations' ? (
          <DocumentRecommendations
            selectedStage={selectedLifeStage}
            userDocuments={documents}
            onCreateDocument={handleCreateDocument}
          />
        ) : (
          <LegalDocumentsList
            documents={filteredDocuments}
            onView={handleView}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onSign={handleSign}
            onDownload={handleDownload}
            onLink={handleLink}
            isLoading={isLoading}
          />
        )}

        {/* Quick Stats - Only show in list mode */}
        {viewMode === 'list' && !isLoading && documents.length > 0 && (
          <div style={{
            marginTop: '2rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '1rem'
          }}>
            {[
              { label: 'Total', count: documents.length, color: '#cfb53b' },
              { label: 'Drafts', count: documents.filter(d => d.status === 'draft').length, color: '#666' },
              { label: 'Pending', count: documents.filter(d => d.status === 'pending_signature').length, color: '#ff9800' },
              { label: 'Signed', count: documents.filter(d => d.status === 'signed' || d.status === 'filed').length, color: '#4caf50' }
            ].map(stat => (
              <div key={stat.label} style={{
                background: 'var(--color-surface)',
                borderRadius: '8px',
                padding: '1rem',
                textAlign: 'center'
              }}>
                <div style={{ 
                  fontSize: '1.75rem', 
                  fontWeight: 'bold', 
                  color: stat.color,
                  marginBottom: '0.25rem'
                }}>
                  {stat.count}
                </div>
                <div style={{ fontSize: '0.85rem', opacity: 0.6 }}>{stat.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Info Card */}
        <div style={{
          marginTop: '3rem',
          background: 'rgba(207, 181, 59, 0.05)',
          border: '1px solid rgba(207, 181, 59, 0.2)',
          borderRadius: '12px',
          padding: '1.5rem'
        }}>
          <h3 style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem',
            marginBottom: '0.75rem',
            fontSize: '1.1rem'
          }}>
            <Shield size={20} color="#cfb53b" /> Link to Smart Contracts
          </h3>
          <p style={{ opacity: 0.7, lineHeight: '1.6', fontSize: '0.95rem' }}>
            Legal documents can be linked to your smart contracts for a complete estate planning solution. 
            This creates an on-chain reference to your legal documents while keeping sensitive information 
            secure and private.
          </p>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default LegalDocuments;

