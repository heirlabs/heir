import React, { useState } from 'react';
import { User, ChevronDown, LogIn } from 'lucide-react';
import { VaultService } from '../services/vault';

// Only show in development or with ?devmode=heir query param
const isDevelopment = import.meta.env.DEV || 
  (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('devmode') === 'heir');

const testAccounts = [
  {
    email: 'basic@testlocal.com',
    label: 'Basic User',
    tier: 'basic',
    color: '#6b7280'
  },
  {
    email: 'standard@testlocal.com',
    label: 'Standard User',
    tier: 'standard',
    color: '#3b82f6'
  },
  {
    email: 'premium@testlocal.com',
    label: 'Premium User',
    tier: 'premium',
    color: '#8b5cf6'
  },
  {
    email: 'family@testlocal.com',
    label: 'Family Office',
    tier: 'family_office',
    color: '#f59e0b'
  },
  {
    email: 'god@testlocal.com',
    label: 'GOD Admin',
    tier: 'god',
    color: '#ef4444'
  }
];

export default function LocalTestMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLogging, setIsLogging] = useState(false);

  if (!isDevelopment) return null;

  const handleTestLogin = async (account) => {
    if (isLogging) return;
    
    setIsLogging(true);
    try {
      // Request magic link - for test accounts, server returns devLink
      const result = await VaultService.requestMagicLink(account.email);
      
      if (result.devLink) {
        // Auto-navigate to verification link for test accounts
        console.log('Test account detected, auto-verifying...');
        window.location.href = result.devLink;
      } else {
        // Regular flow - email was sent
        alert(`Magic link sent to ${account.email}. Check your email to complete login.`);
      }
      
    } catch (error) {
      console.error('Test login failed:', error);
      alert('Test login failed: ' + error.message);
    } finally {
      setIsLogging(false);
      setIsOpen(false);
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          background: 'rgba(255, 165, 0, 0.1)',
          border: '1px solid rgba(255, 165, 0, 0.3)',
          color: '#ffa500',
          padding: '0.5rem 0.8rem',
          borderRadius: '8px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.85rem',
          fontWeight: '500'
        }}
        title="Local Test Accounts (Dev Only)"
      >
        <User size={16} />
        Local Test
        <ChevronDown size={14} style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
      </button>

      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '100%',
          right: 0,
          marginTop: '0.5rem',
          background: 'var(--color-bg)',
          border: '1px solid rgba(255, 165, 0, 0.3)',
          borderRadius: '8px',
          padding: '0.5rem',
          minWidth: '200px',
          zIndex: 1000,
          backdropFilter: 'blur(10px)'
        }}>
          <div style={{
            fontSize: '0.75rem',
            color: '#ffa500',
            padding: '0.5rem',
            textAlign: 'center',
            borderBottom: '1px solid rgba(255, 165, 0, 0.2)',
            marginBottom: '0.5rem'
          }}>
            Quick Login (PIN: 1234)
          </div>
          
          {testAccounts.map((account) => (
            <button
              key={account.email}
              onClick={() => handleTestLogin(account)}
              disabled={isLogging}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
              color: 'var(--color-text)',
              padding: '0.6rem 0.8rem',
              borderRadius: '4px',
                cursor: isLogging ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.85rem',
                opacity: isLogging ? 0.5 : 1,
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => {
                if (!isLogging) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: account.color
              }}></div>
              <LogIn size={14} />
              <span>{account.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Click outside to close */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 999
          }}
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}