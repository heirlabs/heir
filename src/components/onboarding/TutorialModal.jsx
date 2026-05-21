import React, { useState } from 'react';
import { X, Shield, Plus, FileText, Wallet, CheckCircle, HelpCircle, User, Sparkles } from 'lucide-react';
import { useTheme } from '../../providers/ThemeProvider';
import AvatarTour from './AvatarTour';

export default function TutorialModal({ isOpen, onClose }) {
  const { theme } = useTheme();
  const [showAvatarTour, setShowAvatarTour] = useState(false);

  if (!isOpen) return (
    <>
      {/* Render Avatar Tour even when modal is closed if tour is active */}
      <AvatarTour 
        isOpen={showAvatarTour}
        onClose={() => setShowAvatarTour(false)}
      />
    </>
  );

  const steps = [
    {
      icon: <Shield size={24} />,
      title: 'Secure Your Vault',
      description: 'Set a 4-digit PIN to encrypt your estate data and protect your digital legacy.',
      color: 'var(--color-success)'
    },
    {
      icon: <User size={24} />,
      title: 'Complete Your Profile',
      description: 'Add your personal information to customize your estate planning experience.',
      color: 'var(--color-accent)'
    },
    {
      icon: <Plus size={24} />,
      title: 'Create Your First Plan',
      description: 'Use our wizard to build your inheritance plan step by step.',
      color: 'var(--color-chart-blue)'
    },
    {
      icon: <Wallet size={24} />,
      title: 'Link Your Wallets',
      description: 'Connect your crypto wallets to track and manage digital assets.',
      color: 'var(--color-chart-green)'
    },
    {
      icon: <FileText size={24} />,
      title: 'Generate Contracts',
      description: 'Create smart contracts that automatically execute your inheritance wishes.',
      color: 'var(--color-chart-orange)'
    },
    {
      icon: <Sparkles size={24} />,
      title: 'Write Your Memoir',
      description: 'Record memories and messages for your beneficiaries.',
      color: 'var(--color-chart-pink)'
    },
    {
      icon: <CheckCircle size={24} />,
      title: 'Weekly Check-ins',
      description: 'Stay active to protect your assets with our dead man\'s switch.',
      color: 'var(--color-status-green)'
    }
  ];

  return (
    <>
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--color-shadow-strong)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: 'linear-gradient(180deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%)',
          borderRadius: '24px',
          border: '1px solid var(--color-border)',
          maxWidth: '800px',
          width: '90%',
          maxHeight: '90vh',
          overflow: 'auto',
          boxShadow: theme === 'dark' ? '0 20px 50px rgba(0,0,0,0.5)' : '0 20px 50px rgba(0,0,0,0.15)'
        }}
      >
        <div style={{
          padding: '2rem',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h2 style={{
              fontSize: '1.8rem',
              marginBottom: '0.5rem',
              background: 'linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-strong) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              Getting Started with HEIR
            </h2>
            <p style={{ opacity: 0.7, margin: 0 }}>
              Follow these steps to secure your digital legacy
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text-subtle)',
              cursor: 'pointer',
              padding: '0.5rem',
              borderRadius: '50%',
              transition: 'background 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-surface)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <X size={24} />
          </button>
        </div>

        <div style={{ padding: '2rem' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1.5rem',
            marginBottom: '2rem'
          }}>
            {steps.map((step, index) => (
              <div
                key={index}
                style={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-surface-strong)',
                  borderRadius: '16px',
                  padding: '1.5rem',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                <div style={{
                  position: 'absolute',
                  top: '0.5rem',
                  right: '0.5rem',
                  background: step.color,
                  color: theme === 'dark' ? '#000' : '#fff',
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  fontSize: '0.9rem'
                }}>
                  {index + 1}
                </div>
                <div style={{
                  color: step.color,
                  marginBottom: '1rem'
                }}>
                  {step.icon}
                </div>
                <h3 style={{
                  fontSize: '1.1rem',
                  marginBottom: '0.5rem',
                  color: 'var(--color-text)'
                }}>
                  {step.title}
                </h3>
                <p style={{
                  fontSize: '0.9rem',
                  opacity: 0.7,
                  lineHeight: '1.5',
                  margin: 0
                }}>
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <div style={{
            background: theme === 'dark' ? 'rgba(207, 181, 59, 0.1)' : 'rgba(154, 124, 21, 0.1)',
            border: `1px solid ${theme === 'dark' ? 'rgba(207, 181, 59, 0.3)' : 'rgba(154, 124, 21, 0.3)'}`,
            borderRadius: '12px',
            padding: '1.5rem',
            marginBottom: '2rem'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              marginBottom: '1rem'
            }}>
              <HelpCircle size={20} color="var(--color-accent)" />
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Need Help?</h3>
            </div>
            <p style={{
              margin: '0 0 1rem 0',
              opacity: 0.8,
              lineHeight: '1.5'
            }}>
              Our interactive tour will guide you through each section of the dashboard. 
              You can restart the tour anytime by clicking the Tutorial button in the Quick Actions bar.
            </p>
            <div style={{
              display: 'flex',
              gap: '1rem',
              flexWrap: 'wrap'
            }}>
              <button
                onClick={() => {
                  onClose();
                  // Use the new Avatar Tour instead of the old dashboard tour
                  setShowAvatarTour(true);
                }}
                style={{
                  background: 'var(--color-accent)',
                  color: theme === 'dark' ? '#000' : '#fff',
                  border: 'none',
                  padding: '0.7rem 1.2rem',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '0.9rem'
                }}
              >
                Start Interactive Tour
              </button>
              <button
                onClick={onClose}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--color-border-strong)',
                  color: 'var(--color-text)',
                  padding: '0.7rem 1.2rem',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '0.9rem'
                }}
              >
                Close Tutorial
              </button>
            </div>
          </div>

          <div style={{
            textAlign: 'center',
            opacity: 0.6,
            fontSize: '0.85rem'
          }}>
            <p>Ready to secure your digital legacy? Start with Step 1 above.</p>
          </div>
        </div>
      </div>
    </div>

    {/* Avatar Tour Component */}
    <AvatarTour 
      isOpen={showAvatarTour}
      onClose={() => setShowAvatarTour(false)}
    />
  </>
  );
}