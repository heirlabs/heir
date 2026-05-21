/**
 * Toast Notification Component
 * Provides consistent toast notifications throughout the app
 */
import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const Toast = ({ notification, onClose }) => {
  useEffect(() => {
    if (notification && notification.duration && notification.duration > 0) {
      const timer = setTimeout(() => {
        onClose();
      }, notification.duration);
      return () => clearTimeout(timer);
    }
  }, [notification, onClose]);

  if (!notification) return null;

  const getIcon = () => {
    switch (notification.type) {
      case 'success':
        return <CheckCircle size={20} />;
      case 'error':
        return <AlertCircle size={20} />;
      case 'warning':
        return <AlertTriangle size={20} />;
      case 'info':
      default:
        return <Info size={20} />;
    }
  };

  const getColors = () => {
    switch (notification.type) {
      case 'success':
        return {
          bg: '#16a34a',
          border: '#86efac',
          icon: '#ffffff'
        };
      case 'error':
        return {
          bg: '#dc2626',
          border: '#fca5a5',
          icon: '#ffffff'
        };
      case 'warning':
        return {
          bg: '#f59e0b',
          border: '#fcd34d',
          icon: '#ffffff'
        };
      case 'info':
      default:
        return {
          bg: '#3b82f6',
          border: '#93c5fd',
          icon: '#ffffff'
        };
    }
  };

  const colors = getColors();

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -50, scale: 0.9 }}
        transition={{ type: 'spring', damping: 20 }}
        style={{
          position: 'fixed',
          top: '2rem',
          left: '50%',
          transform: 'translateX(-50%)',
          padding: '1rem 1.5rem',
          background: colors.bg,
          borderRadius: '12px',
          color: 'white',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          border: `2px solid ${colors.border}`,
          fontWeight: '500',
          fontSize: '0.95rem',
          maxWidth: '90vw',
          minWidth: '300px'
        }}
      >
        <div style={{ color: colors.icon }}>
          {getIcon()}
        </div>
        <span style={{ flex: 1 }}>{notification.message}</span>
        <button
          onClick={onClose}
          style={{
            background: 'rgba(255,255,255,0.2)',
            border: 'none',
            color: 'white',
            cursor: 'pointer',
            fontSize: '1.2rem',
            borderRadius: '50%',
            width: '24px',
            height: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 0,
            marginLeft: '0.5rem'
          }}
          aria-label="Close notification"
        >
          <X size={16} />
        </button>
      </motion.div>
    </AnimatePresence>
  );
};

export default Toast;

