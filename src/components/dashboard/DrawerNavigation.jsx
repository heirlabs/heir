import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu, X, FileText, Scale, Briefcase, MessageCircle,
  Activity, Crown, Sparkles, Shield, Plus, Settings,
  Box, Users, Clock, FolderOpen, Wallet, User, LogOut, Home, Archive, Trophy
} from 'lucide-react';
import { Facehash } from 'facehash';
import { useTheme } from '../../providers/ThemeProvider';
import ThemeToggle from '../ThemeToggle';

const DrawerNavigation = ({ onLogout, profile, isUnlocked, vipStatus, onCreatePlan }) => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { theme } = useTheme();

  const toggleDrawer = () => setIsOpen(!isOpen);
  const closeDrawer = () => setIsOpen(false);

  const menuSections = [
    {
      title: 'Estate Planning',
      items: [
        {
          to: '/dashboard',
          icon: <Home size={20} />,
          label: 'Dashboard',
          description: 'Overview and quick actions'
        },
        {
          to: '/dashboard?section=drafts',
          icon: <FolderOpen size={20} />,
          label: 'My Drafts',
          description: 'View and manage saved estate plans'
        },
        {
          to: '/estate/new',
          icon: <Plus size={20} />,
          label: 'Create Estate Plan',
          description: 'Start a new inheritance contract'
        },
        {
          to: '/estate/new',
          icon: <FileText size={20} />,
          label: 'Contract Builder',
          description: 'Build smart contracts'
        },
        ...(isUnlocked ? [{
          to: '/base-vaults-v1',
          icon: <Archive size={20} />,
          label: 'Base Vaults v1',
          description: 'Legacy Heirloom Protocol vaults'
        }] : [])
      ]
    },
    {
      title: 'Legal Services',
      items: [
        {
          to: '/dashboard?section=legal-documents',
          icon: <Scale size={20} />,
          label: 'Legal Documents',
          description: 'Wills, trusts, powers of attorney'
        },
        {
          to: '/dashboard?section=founder',
          icon: <Briefcase size={20} />,
          label: 'Founder Planning',
          description: 'QSBS optimization & tax strategies'
        },
        {
          to: '/dashboard?section=filings',
          icon: <FolderOpen size={20} />,
          label: 'Government Filings',
          description: 'LLCs, deeds, trust documents'
        }
      ]
    },
    {
      title: 'Digital Legacy',
      items: [
        {
          to: '/dashboard?section=memoir',
          icon: <Sparkles size={20} />,
          label: 'Memoir',
          description: 'Stories, voice, and wisdom'
        },
        {
          to: '/compute-savings',
          icon: <Sparkles size={20} />,
          label: 'Compute Savings Plan',
          description: 'Reserve sovereign AI compute for your heirs'
        },
        {
          to: '/dashboard?section=actuarial',
          icon: <Activity size={20} />,
          label: 'Actuarial Analysis',
          description: 'AI life expectancy insights'
        }
      ]
    },
    {
      title: 'Community',
      items: [
        {
          to: '/early',
          icon: <Trophy size={20} />,
          label: 'Leaderboard',
          description: 'Points, squads & rankings'
        },
        {
          to: '/community',
          icon: <MessageCircle size={20} />,
          label: 'Community Chat',
          description: 'Chat with other HEIR members',
          highlight: true  // Add visual highlight
        },
        {
          to: '/community/messages',
          icon: <MessageCircle size={20} />,
          label: 'Direct Messages',
          description: 'Private conversations'
        },
        ...(vipStatus?.eligible ? [{
          to: '/vip',
          icon: <Crown size={20} />,
          label: 'VIP Professional',
          description: vipStatus?.certification?.status === 'certified' 
            ? 'AI Copilot & professional tools'
            : 'Get certified for AI tools'
        }] : [])
      ]
    },
    {
      title: 'Growth',
      items: [
        {
          to: '/grow',
          icon: <Activity size={20} />,
          label: 'DeFAI Growth',
          description: 'Grow your estate value'
        }
      ]
    },
    {
      title: 'Resources',
      items: [
        {
          to: '/dashboard?section=settings',
          icon: <Settings size={20} />,
          label: 'Settings',
          description: 'Audit logs & preferences'
        },
        {
          to: '/resources/legal-bridge',
          icon: <FileText size={20} />,
          label: 'Legal Bridge Guide',
          description: 'Bind contracts to identity'
        },
        {
          to: '/resources/security',
          icon: <Shield size={20} />,
          label: 'Security Guide',
          description: 'Key management best practices'
        }
      ]
    }
  ];

  const isCurrentPath = (path) => {
    if (path === '/dashboard') {
      return (location.pathname === '/dashboard' || location.pathname === '/estate') && !location.search.includes('section=');
    }
    
    // Handle dashboard sections
    const dashboardSectionMap = {
      '/dashboard?section=drafts': ['drafts', '/drafts'],
      '/dashboard?section=memoir': ['memoir', '/memoir'],
      '/dashboard?section=builder': ['builder', '/builder'],
      '/dashboard?section=legal-documents': ['legal-documents', '/legal-documents'],
      '/dashboard?section=founder': ['founder', '/founder/builder'],
      '/dashboard?section=filings': ['filings', '/filings'],
      '/dashboard?section=recovery': ['recovery', '/recovery'],
      '/dashboard?section=actuarial': ['actuarial', '/actuarial']
    };
    
    if (dashboardSectionMap[path]) {
      const [section, oldRoute] = dashboardSectionMap[path];
      return (location.pathname === '/dashboard' && location.search.includes(`section=${section}`)) ||
             location.pathname === oldRoute || location.pathname.startsWith(oldRoute);
    }
    
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Animation styles */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
      `}</style>
      
      {/* Menu Button */}
      <button
        onClick={toggleDrawer}
        style={{
          position: 'fixed',
          top: '1.5rem',
          left: '64px',
          zIndex: 1001,
          background: 'var(--drawer-button-bg)',
          border: '1px solid var(--drawer-button-border)',
          borderRadius: '12px',
          padding: '0.75rem',
          color: 'var(--color-text)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(10px)',
          transition: 'all 0.2s'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'var(--drawer-button-hover)';
          e.currentTarget.style.borderColor = 'var(--drawer-button-hover-border)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'var(--drawer-button-bg)';
          e.currentTarget.style.borderColor = 'var(--drawer-button-border)';
        }}
      >
        <Menu size={20} />
      </button>

      {/* Overlay */}
      {isOpen && (
        <div
          onClick={closeDrawer}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--glass-surface-strong)',
            zIndex: 1000,
            backdropFilter: 'blur(4px)'
          }}
        />
      )}

      {/* Drawer */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          height: '100vh',
          width: '380px',
          background: 'var(--drawer-bg)',
          transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.3s ease-in-out',
          zIndex: 1001,
          boxShadow: isOpen ? '4px 0 20px var(--color-shadow)' : 'none',
          border: '1px solid var(--color-border)',
          borderLeft: 'none',
          overflowY: 'auto'
        }}
      >
        {/* Drawer Header */}
        <div style={{
          padding: '1.5rem',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          background: 'var(--drawer-bg)',
          zIndex: 10
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <img src="/assets/logo-geometric.png" alt="Heir" style={{ height: '32px' }} />
            <span style={{ fontSize: '1.3rem', fontWeight: 'bold', letterSpacing: '1px', color: 'var(--color-text)' }}>
              HEIR
            </span>
          </div>
          <button
            onClick={closeDrawer}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              padding: '0.5rem',
              borderRadius: '8px',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--color-surface-hover)';
              e.currentTarget.style.color = 'var(--color-text)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'var(--color-text-muted)';
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* User Profile Section */}
        {profile?.firstName && (
          <div style={{
            padding: '1.5rem',
            borderBottom: '1px solid var(--color-border)',
            background: 'var(--drawer-profile-bg)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                overflow: 'hidden',
                flexShrink: 0
              }}>
                <Facehash
                  name={`${profile.firstName} ${profile.lastName || ''}`}
                  size={48}
                  colors={['#cfb53b', '#b8942d', '#8b6914', '#d4a843', '#e8c84a']}
                  variant="gradient"
                  interactive={false}
                  showInitial
                />
              </div>
              <div>
                <p style={{ color: 'var(--color-text)', fontWeight: '600', margin: 0 }}>
                  {profile.firstName} {profile.lastName || ''}
                </p>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', margin: 0 }}>
                  {profile.email}
                </p>
              </div>
            </div>
            {isUnlocked && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                color: 'var(--color-success)',
                fontSize: '0.85rem'
              }}>
                <Shield size={14} />
                <span>Vault Unlocked</span>
              </div>
            )}
          </div>
        )}

        {/* Navigation Sections */}
        <div style={{ padding: '1rem 0' }}>
          {menuSections.map((section, sectionIndex) => (
            <div key={sectionIndex} style={{ marginBottom: '1.5rem' }}>
              <h3 style={{
                color: 'var(--color-text-subtle)',
                fontSize: '0.8rem',
                fontWeight: '600',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                margin: '0 0 0.75rem 1.5rem',
                padding: 0
              }}>
                {section.title}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {section.items.map((item, itemIndex) => {
                  // Check if this is the "Create Estate Plan" item
                  const isCreatePlan = item.to === '/estate/new';
                  
                  const ItemWrapper = isCreatePlan ? 'div' : Link;
                  const itemProps = isCreatePlan 
                    ? {
                        onClick: () => {
                          if (onCreatePlan) {
                            onCreatePlan();
                            closeDrawer();
                          }
                        },
                        style: {
                          textDecoration: 'none',
                          color: 'inherit',
                          display: 'block',
                          cursor: 'pointer'
                        }
                      }
                    : {
                        to: item.to,
                        onClick: closeDrawer,
                        style: {
                          textDecoration: 'none',
                          color: 'inherit',
                          display: 'block'
                        }
                      };
                  
                  return (
                    <ItemWrapper
                      key={itemIndex}
                      {...itemProps}
                    >
                      <div style={{
                      padding: '1rem 1.5rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      background: isCurrentPath(item.to)
                        ? 'var(--drawer-active-bg)'
                        : 'transparent',
                      borderLeft: isCurrentPath(item.to)
                        ? '3px solid var(--color-accent)'
                        : '3px solid transparent',
                      color: isCurrentPath(item.to) ? 'var(--color-accent)' : 'var(--color-text)'
                    }}
                    onMouseEnter={(e) => {
                      if (!isCurrentPath(item.to)) {
                        e.currentTarget.style.background = 'var(--color-surface)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isCurrentPath(item.to)) {
                        e.currentTarget.style.background = 'transparent';
                      }
                    }}
                    >
                      <div style={{
                        color: isCurrentPath(item.to) ? 'var(--color-accent)' : 'var(--color-text-muted)'
                      }}>
                        {item.icon}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <span style={{
                          fontWeight: '500',
                          fontSize: '0.95rem',
                          marginBottom: '0.25rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>
                          {item.label}
                          {item.highlight && (
                            <span style={{
                              background: 'linear-gradient(135deg, var(--color-success), var(--color-success-text))',
                              color: '#ffffff', // Keep white on success background
                              padding: '2px 8px',
                              borderRadius: '12px',
                              fontSize: '0.7rem',
                              fontWeight: '600',
                              animation: 'pulse 2s infinite'
                            }}>
                              NEW
                            </span>
                          )}
                        </span>
                        <p style={{
                          fontSize: '0.8rem',
                          color: 'var(--color-text-subtle)',
                          margin: 0,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </ItemWrapper>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Drawer Footer */}
        <div style={{
          marginTop: 'auto',
          padding: '1.5rem',
          borderTop: '1px solid var(--color-border)',
          background: 'var(--glass-surface)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem'
        }}>
          {/* Theme Toggle */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0.75rem',
            background: 'var(--color-surface)',
            borderRadius: '12px',
            border: '1px solid var(--color-border)'
          }}>
            <ThemeToggle />
          </div>
          
          <button
            onClick={() => {
              closeDrawer();
              onLogout();
            }}
            style={{
              width: '100%',
              background: 'var(--drawer-logout-bg)',
              border: '1px solid var(--drawer-logout-border)',
              borderRadius: '12px',
              padding: '0.75rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              cursor: 'pointer',
              color: 'var(--drawer-logout-color)',
              fontSize: '0.9rem',
              fontWeight: '500',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--drawer-logout-hover)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--drawer-logout-bg)';
            }}
          >
            <LogOut size={16} />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </>
  );
};

export default DrawerNavigation;