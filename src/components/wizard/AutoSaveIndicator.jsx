import React from 'react';
import { motion } from 'framer-motion';

function AutoSaveIndicator({ isSaving }) {
  if (!isSaving) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      style={{
        position: 'fixed',
        bottom: '1rem',
        right: '1rem',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        background: 'rgba(0, 0, 0, 0.85)',
        padding: '0.75rem 1.25rem',
        borderRadius: '12px',
        border: '1px solid var(--color-border)',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
        backdropFilter: 'blur(10px)'
      }}
    >
      <motion.img
        src="/assets/logo-geometric.png"
        alt="Heir Logo"
        style={{
          height: '24px',
          width: '24px',
          display: 'block'
        }}
        animate={{
          rotate: [0, 360],
          scale: [1, 1.1, 1]
        }}
        transition={{
          rotate: {
            duration: 2,
            repeat: Infinity,
            ease: 'linear'
          },
          scale: {
            duration: 1,
            repeat: Infinity,
            ease: 'easeInOut'
          }
        }}
      />
      <motion.span
        style={{
          color: 'var(--color-text)',
          fontSize: '0.875rem',
          fontWeight: '500',
          fontFamily: 'Inter, sans-serif'
        }}
        animate={{
          opacity: [0.6, 1, 0.6]
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      >
        Auto-saving...
      </motion.span>
    </motion.div>
  );
}

export default AutoSaveIndicator;

