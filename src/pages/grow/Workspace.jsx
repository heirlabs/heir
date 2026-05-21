import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LayoutGrid, ExternalLink, Maximize2, Search, Filter, Star } from 'lucide-react';
import { ChainSelector, CHAINS } from '../../components/growth';

/**
 * Workspace Page
 * DeFAI Element Workspace - "Figma for DeFAI agents"
 * Embeds the DeFAI workspace for building custom trading dashboards
 */

const SAMPLE_ELEMENTS = [
  {
    id: 'price-chart',
    name: 'Price Chart',
    description: 'Real-time price charts with technical indicators',
    category: 'trading',
    tier: 'free',
    rating: 4.8,
    users: 12400
  },
  {
    id: 'portfolio-tracker',
    name: 'Portfolio Tracker',
    description: 'Track your holdings across wallets',
    category: 'portfolio',
    tier: 'free',
    rating: 4.6,
    users: 8900
  },
  {
    id: 'ai-signals',
    name: 'AI Trading Signals',
    description: 'DEFAIza powered trading signals',
    category: 'ai',
    tier: 'premium',
    rating: 4.9,
    users: 5600
  },
  {
    id: 'staking-calculator',
    name: 'Staking Calculator',
    description: 'Calculate your potential staking rewards',
    category: 'defi',
    tier: 'free',
    rating: 4.5,
    users: 7200
  },
  {
    id: 'whale-tracker',
    name: 'Whale Tracker',
    description: 'Monitor large wallet movements',
    category: 'analytics',
    tier: 'premium',
    rating: 4.7,
    users: 4300
  },
  {
    id: 'news-feed',
    name: 'Crypto News Feed',
    description: 'Real-time news from top sources',
    category: 'info',
    tier: 'free',
    rating: 4.3,
    users: 9800
  }
];

export default function WorkspacePage() {
  const [selectedChain, setSelectedChain] = useState('solana');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const chain = CHAINS[selectedChain];

  const filteredElements = SAMPLE_ELEMENTS.filter(el => {
    const matchesSearch = el.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          el.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || el.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ['all', 'trading', 'portfolio', 'ai', 'defi', 'analytics', 'info'];

  if (selectedChain !== 'solana') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--color-bg)',
        padding: '2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          textAlign: 'center',
          maxWidth: '400px'
        }}>
          <LayoutGrid size={64} style={{ color: 'var(--color-text-subtle)', marginBottom: '1.5rem' }} />
          <h2 style={{ color: 'var(--color-text)', marginBottom: '0.5rem' }}>Coming to Base Soon</h2>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>
            Element Workspace is currently only available on Solana. 
            Base support is coming soon.
          </p>
          <button
            onClick={() => setSelectedChain('solana')}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'linear-gradient(135deg, #9945FF, #14F195)',
              border: 'none',
              borderRadius: '10px',
              color: 'var(--color-text)',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Switch to Solana
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      padding: '2rem'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <Link 
            to="/grow" 
            style={{ 
              color: 'var(--color-text-muted)', 
              textDecoration: 'none',
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              marginBottom: '1rem'
            }}
          >
            <ArrowLeft size={16} />
            Back to Growth Hub
          </Link>
          
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div>
              <h1 style={{ 
                margin: 0, 
                color: 'var(--color-text)', 
                fontSize: '2rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem'
              }}>
                <LayoutGrid size={28} style={{ color: '#FF6B6B' }} />
                Element Workspace
              </h1>
              <p style={{ 
                margin: '0.5rem 0 0', 
                color: 'var(--color-text-muted)'
              }}>
                Build your custom DeFi dashboard with modular elements
              </p>
            </div>
            
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <ChainSelector 
                selectedChain={selectedChain}
                onChainChange={setSelectedChain}
                compact
              />
              <a
                href="https://app.defai.app/workspace"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '0.5rem 1rem',
                  background: 'linear-gradient(135deg, #FF6B6B, #FF8E53)',
                  borderRadius: '10px',
                  color: 'var(--color-text)',
                  textDecoration: 'none',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.9rem'
                }}
              >
                <Maximize2 size={16} />
                Full Workspace
                <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          marginBottom: '2rem',
          flexWrap: 'wrap'
        }}>
          <div style={{
            flex: 1,
            minWidth: '250px',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.75rem 1rem',
            background: 'var(--color-surface)',
            borderRadius: '10px',
            border: '1px solid var(--color-border)'
          }}>
            <Search size={18} style={{ color: 'var(--color-text-muted)' }} />
            <input
              type="text"
              placeholder="Search elements..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                color: 'var(--color-text)',
                outline: 'none',
                fontSize: '0.95rem'
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '0.5rem 1rem',
                  background: selectedCategory === cat ? 'rgba(255,107,107,0.2)' : 'var(--color-surface)',
                  border: selectedCategory === cat ? '1px solid #FF6B6B' : '1px solid var(--color-border)',
                  borderRadius: '8px',
                  color: selectedCategory === cat ? '#FF6B6B' : 'var(--color-text-muted)',
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                  fontSize: '0.85rem'
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Element Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '1.5rem'
        }}>
          {filteredElements.map(element => (
            <ElementCard key={element.id} element={element} />
          ))}
        </div>

        {/* CTA to full workspace */}
        <div style={{
          marginTop: '3rem',
          padding: '2rem',
          background: 'linear-gradient(135deg, rgba(255,107,107,0.1), rgba(255,142,83,0.1))',
          borderRadius: '16px',
          border: '1px solid rgba(255,107,107,0.2)',
          textAlign: 'center'
        }}>
          <h3 style={{ color: 'var(--color-text)', marginBottom: '0.5rem' }}>
            Want the full experience?
          </h3>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>
            Access the infinite canvas, drag-and-drop elements, and build your perfect trading setup
          </p>
          <a
            href="https://app.defai.app/workspace"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '1rem 2rem',
              background: 'linear-gradient(135deg, #FF6B6B, #FF8E53)',
              borderRadius: '12px',
              color: 'var(--color-text)',
              textDecoration: 'none',
              fontWeight: 600
            }}
          >
            <LayoutGrid size={20} />
            Open Full Workspace
            <ExternalLink size={16} />
          </a>
        </div>
      </div>
    </div>
  );
}

function ElementCard({ element }) {
  return (
    <div style={{
      background: 'var(--color-surface)',
      borderRadius: '16px',
      border: '1px solid var(--color-border)',
      padding: '1.5rem',
      cursor: 'pointer',
      transition: 'all 0.3s ease'
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = 'translateY(-4px)';
      e.currentTarget.style.borderColor = 'rgba(255,107,107,0.3)';
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = 'none';
      e.currentTarget.style.borderColor = 'var(--color-border)';
    }}
    >
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '1rem'
      }}>
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '12px',
          background: 'linear-gradient(135deg, rgba(255,107,107,0.2), rgba(255,142,83,0.2))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <LayoutGrid size={24} style={{ color: '#FF6B6B' }} />
        </div>
        {element.tier === 'premium' && (
          <span style={{
            padding: '4px 8px',
            background: 'linear-gradient(135deg, #FFD700, #FFA500)',
            borderRadius: '6px',
            fontSize: '0.7rem',
            fontWeight: 600,
            color: '#000'
          }}>
            Premium
          </span>
        )}
      </div>

      <h3 style={{ color: 'var(--color-text)', margin: '0 0 0.5rem', fontSize: '1.1rem' }}>
        {element.name}
      </h3>
      <p style={{ 
        color: 'var(--color-text-muted)', 
        fontSize: '0.85rem',
        marginBottom: '1rem',
        lineHeight: 1.5
      }}>
        {element.description}
      </p>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: '1rem',
        borderTop: '1px solid var(--color-border)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Star size={14} style={{ color: '#FFD700', fill: '#FFD700' }} />
          <span style={{ color: 'var(--color-text)', fontWeight: 500, fontSize: '0.9rem' }}>
            {element.rating}
          </span>
        </div>
        <span style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
          {element.users.toLocaleString()} users
        </span>
      </div>
    </div>
  );
}
