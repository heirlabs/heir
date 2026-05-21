import React from 'react';
import { useAppKit, useAppKitAccount } from '@reown/appkit/react';

export default function CustomConnectButton({ label = "Login", style = {}, className = "" }) {
  const { open } = useAppKit();
  const { isConnected, address } = useAppKitAccount();

  const handleClick = () => {
    if (isConnected) {
      open({ view: 'Account' });
    } else {
      open({ view: 'Connect' });
    }
  };

  return (
    <button
      onClick={handleClick}
      className={`custom-connect-btn ${className}`}
      style={{
        background: 'var(--color-accent)',
        color: '#000',
        border: 'none',
        padding: '0.75rem 1.5rem',
        borderRadius: '20px',
        fontWeight: '600',
        fontSize: '1rem',
        cursor: 'pointer',
        transition: 'transform 0.2s',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        ...style
      }}
      onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
      onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
    >
      {isConnected 
        ? `${address.slice(0, 6)}...${address.slice(-4)}`
        : label
      }
    </button>
  );
}

