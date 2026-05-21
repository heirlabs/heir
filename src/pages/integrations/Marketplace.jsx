import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API } from '../../config';
import { Search, Filter, CheckCircle, ExternalLink, Loader2, AlertCircle } from 'lucide-react';
import { getIntegrationsAuthHeaders } from '../../services/integrations';

/**
 * Integrations Marketplace
 * Browse and install available integrations
 */
export default function IntegrationsMarketplace() {
  const navigate = useNavigate();
  const [plugins, setPlugins] = useState([]);
  const [categories, setCategories] = useState([]);
  const [installedSlugs, setInstalledSlugs] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [installing, setInstalling] = useState(null);

  useEffect(() => {
    loadData();
  }, [selectedCategory, search]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load plugins, categories, and installed list in parallel
      const authHeaders = getIntegrationsAuthHeaders();
      const [pluginsRes, categoriesRes, installedRes] = await Promise.all([
        fetch(`${API.PLUGINS}?${new URLSearchParams({
          ...(selectedCategory && { category: selectedCategory }),
          ...(search && { search })
        })}`, { credentials: 'include', headers: authHeaders }),
        fetch(API.PLUGINS_CATEGORIES, { credentials: 'include', headers: authHeaders }),
        fetch(API.PLUGINS_USER_INSTALLED, { credentials: 'include', headers: authHeaders })
      ]);

      if (pluginsRes.ok) {
        const data = await pluginsRes.json();
        setPlugins(data.data || []);
      }

      if (categoriesRes.ok) {
        const data = await categoriesRes.json();
        setCategories(data.data || []);
      }

      if (installedRes.ok) {
        const data = await installedRes.json();
        const slugs = new Set((data.data || []).map(c => c.pluginSlug));
        setInstalledSlugs(slugs);
      }
    } catch (err) {
      console.error('Failed to load marketplace:', err);
      setError('Failed to load integrations');
    } finally {
      setLoading(false);
    }
  };

  const handleInstall = async (plugin) => {
    try {
      setInstalling(plugin.slug);
      
      const res = await fetch(`${API.PLUGINS}/${plugin.slug}/install`, {
        method: 'POST',
        credentials: 'include',
        headers: getIntegrationsAuthHeaders({ 'Content-Type': 'application/json' })
      });

      const data = await res.json();

      if (data.success) {
        setInstalledSlugs(prev => new Set([...prev, plugin.slug]));
        
        // If requires OAuth, navigate to connect
        if (data.data.requiresConnection) {
          navigate(`/integrations/connect/${plugin.slug}`);
        }
      } else {
        setError(data.error?.message || 'Failed to install');
      }
    } catch (err) {
      console.error('Install failed:', err);
      setError('Failed to install integration');
    } finally {
      setInstalling(null);
    }
  };

  const getCategoryIcon = (category) => {
    const icons = {
      crm: '👥',
      portfolio: '📊',
      financial_planning: '📈',
      brokerage: '💹',
      banking: '🏦',
      document: '📄',
      communication: '💬',
      analytics: '📉'
    };
    return icons[category] || '🔌';
  };

  return (
    <div className="marketplace-page">
      {/* Header */}
      <div className="marketplace-header">
        <div className="marketplace-header-inner">
          <div className="marketplace-header-top">
            <div>
              <h1 className="marketplace-title">Integrations Marketplace</h1>
              <p className="marketplace-subtitle">
                Connect your favorite financial tools and CRMs
              </p>
            </div>
            <button
              onClick={() => navigate('/integrations/settings')}
              className="marketplace-manage-btn"
            >
              Manage Connected
            </button>
          </div>

          {/* Search */}
          <div className="marketplace-search">
            <Search className="marketplace-search-icon" />
            <input
              type="text"
              placeholder="Search integrations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="marketplace-body">
        <div className="marketplace-layout">
          {/* Sidebar - Categories */}
          <div className="marketplace-sidebar">
            <h3 className="marketplace-sidebar-title">Categories</h3>
            <div className="marketplace-category-list">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`marketplace-category-button ${!selectedCategory ? 'is-active' : ''}`}
              >
                <span className="marketplace-category-label">All Integrations</span>
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`marketplace-category-button ${selectedCategory === cat.id ? 'is-active' : ''}`}
                >
                  <span className="marketplace-category-label">
                    <span>{getCategoryIcon(cat.id)}</span>
                    {cat.name}
                  </span>
                  <span className="marketplace-category-count">{cat.count}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Main Content - Plugin Grid */}
          <div className="marketplace-content">
            {error && (
              <div className="marketplace-alert">
                <AlertCircle className="marketplace-alert-icon" />
                <span>{error}</span>
              </div>
            )}

            {loading ? (
              <div className="marketplace-loading">
                <Loader2 className="marketplace-spinner" />
              </div>
            ) : plugins.length === 0 ? (
              <div className="marketplace-empty">
                <p>No integrations found</p>
              </div>
            ) : (
              <div className="marketplace-grid">
                {plugins.map(plugin => (
                  <PluginCard
                    key={plugin.slug}
                    plugin={plugin}
                    isInstalled={installedSlugs.has(plugin.slug)}
                    isInstalling={installing === plugin.slug}
                    onInstall={() => handleInstall(plugin)}
                    onManage={() => navigate(`/integrations/settings/${plugin.slug}`)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PluginCard({ plugin, isInstalled, isInstalling, onInstall, onManage }) {
  return (
    <div className="marketplace-card">
      {/* Header */}
      <div className="marketplace-card-header">
        {plugin.icons?.medium ? (
          <img 
            src={plugin.icons.medium} 
            alt={plugin.name}
            className="marketplace-card-icon"
          />
        ) : (
          <div className="marketplace-card-fallback">
            {plugin.name?.charAt(0)}
          </div>
        )}
        <div className="marketplace-card-meta">
          <h3 className="marketplace-card-title">{plugin.name}</h3>
          <p className="marketplace-card-vendor">{plugin.vendor?.name}</p>
        </div>
        {isInstalled && (
          <CheckCircle className="marketplace-installed-icon" />
        )}
      </div>

      {/* Description */}
      <p className="marketplace-card-description">
        {plugin.shortDescription}
      </p>

      {/* Category Badge */}
      <div className="marketplace-card-tags">
        <span className="marketplace-tag">
          {plugin.category?.replace(/_/g, ' ')}
        </span>
        {plugin.isFeatured && (
          <span className="marketplace-tag featured">
            Featured
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="marketplace-card-actions">
        {isInstalled ? (
          <button
            onClick={onManage}
            className="marketplace-button"
          >
            Manage
          </button>
        ) : (
          <button
            onClick={onInstall}
            disabled={isInstalling}
            className="marketplace-button primary"
          >
            {isInstalling ? (
              <>
                <Loader2 className="marketplace-button-spinner" />
                Installing...
              </>
            ) : (
              'Install'
            )}
          </button>
        )}
      </div>
    </div>
  );
}
