import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, ArrowDown } from 'lucide-react';

/**
 * StatCard - Animated statistics display card
 * @param {string} label - The stat label/title
 * @param {number|string} value - The stat value
 * @param {number} change - Percentage change (positive or negative)
 * @param {string} changeLabel - Label for the change (e.g., "vs last week")
 * @param {string} format - Format type: 'number', 'percentage', 'currency', 'time'
 * @param {React.ReactNode} icon - Optional icon component
 * @param {string} color - Accent color: 'indigo', 'green', 'yellow', 'red'
 */
export default function StatCard({ 
  label, 
  value, 
  change, 
  changeLabel = 'vs last period',
  format = 'number',
  icon,
  color = 'indigo',
  loading = false 
}) {
  const MotionDiv = motion.div;
  const [displayValue, setDisplayValue] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);

  // Animate number counting up
  useEffect(() => {
    if (loading || hasAnimated) return;
    
    const numValue = typeof value === 'number' ? value : parseFloat(value) || 0;
    const duration = 1000;
    const steps = 30;
    const increment = numValue / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (current >= numValue) {
        setDisplayValue(numValue);
        setHasAnimated(true);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value, loading, hasAnimated]);

  const formatValue = (val) => {
    switch (format) {
      case 'percentage':
        return `${val.toFixed(1)}%`;
      case 'currency':
        return `$${val.toLocaleString()}`;
      case 'time':
        return `${val}ms`;
      case 'compact':
        if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
        if (val >= 1000) return `${(val / 1000).toFixed(1)}K`;
        return val.toLocaleString();
      default:
        return val.toLocaleString();
    }
  };

  const colorClasses = {
    indigo: 'from-indigo-500 to-purple-500',
    green: 'from-green-500 to-emerald-500',
    yellow: 'from-yellow-500 to-orange-500',
    red: 'from-red-500 to-pink-500',
    blue: 'from-blue-500 to-cyan-500',
  };

  if (loading) {
    return (
      <div className="dev-stat-card">
        <div className="dev-skeleton h-4 w-24 mb-2" />
        <div className="dev-skeleton h-10 w-32 mb-2" />
        <div className="dev-skeleton h-3 w-20" />
      </div>
    );
  }

  return (
    <MotionDiv 
      className="dev-stat-card group"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Gradient top bar */}
      <div 
        className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${colorClasses[color]} rounded-t-lg`}
      />
      
      <div className="flex items-start justify-between">
        <div>
          <p className="dev-stat-label flex items-center gap-2">
            {icon && <span className="opacity-60">{icon}</span>}
            {label}
          </p>
          <p className="dev-stat-value">
            {formatValue(displayValue)}
          </p>
        </div>
        
        {/* Optional large icon */}
        {icon && (
          <div className={`p-3 rounded-xl bg-gradient-to-br ${colorClasses[color]} bg-opacity-10 text-white/20 group-hover:text-white/40 transition-colors`}>
            {icon}
          </div>
        )}
      </div>
      
      {change !== undefined && (
        <div className={`dev-stat-change ${change >= 0 ? 'positive' : 'negative'}`}>
          {change >= 0 ? (
            <ArrowUp size={12} />
          ) : (
            <ArrowDown size={12} />
          )}
          <span>{Math.abs(change).toFixed(1)}%</span>
          <span style={{ color: 'var(--dev-text-muted)' }} className="ml-1">{changeLabel}</span>
        </div>
      )}
    </MotionDiv>
  );
}

