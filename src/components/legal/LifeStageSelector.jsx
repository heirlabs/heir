import React, { useState, useCallback, useRef, useEffect } from 'react';
import { ChevronDown, ChevronUp, Users, Calendar, Heart, TrendingUp, Sunset, Home } from 'lucide-react';
import { LIFE_STAGES, getRecommendedCategories } from '../../data/lifeStageDocuments';

const STAGE_ICONS = {
  'young-adult': Users,
  'establishing-career': TrendingUp,
  'family-building': Heart,
  'peak-earning': TrendingUp,
  'pre-retirement': Sunset,
  'retirement': Home
};

function LifeStageSelector({ selectedStage, onStageSelect, className = '', showDescription = true }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hoveredStage, setHoveredStage] = useState(null);
  const dropdownRef = useRef(null);

  const handleStageSelect = useCallback((stageKey) => {
    if (onStageSelect) onStageSelect(stageKey);
    setIsExpanded(false);
  }, [onStageSelect]);

  const toggleExpanded = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsExpanded(false);
      }
    };

    if (isExpanded) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isExpanded]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback((event) => {
    if (event.key === 'Escape') {
      setIsExpanded(false);
    }
  }, []);

  const selectedStageData = LIFE_STAGES[selectedStage];
  const SelectedIcon = STAGE_ICONS[selectedStage] || Users;

  return (
    <div className={`life-stage-selector ${className}`} ref={dropdownRef}>
      {/* Current Selection */}
      <div
        onClick={toggleExpanded}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-expanded={isExpanded}
        aria-haspopup="listbox"
        tabIndex={0}
        style={{
          background: 'var(--color-surface)',
          border: `1px solid ${selectedStageData?.color || '#cfb53b'}40`,
          borderRadius: '12px',
          padding: '1rem',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          transition: 'all 0.2s',
          boxShadow: isExpanded ? `0 0 20px ${selectedStageData?.color || '#cfb53b'}20` : 'none'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            background: `${selectedStageData?.color || '#cfb53b'}20`,
            padding: '0.5rem',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <SelectedIcon size={20} color={selectedStageData?.color || '#cfb53b'} />
          </div>
          <div>
            <div style={{ 
              fontWeight: 'bold', 
              color: 'var(--color-text)',
              fontSize: '1rem' 
            }}>
              {selectedStageData?.label || 'Select Life Stage'}
            </div>
            {showDescription && selectedStageData && (
              <div style={{ 
                fontSize: '0.85rem', 
                opacity: 0.7,
                color: 'var(--color-text)',
                marginTop: '0.25rem'
              }}>
                {selectedStageData.description}
              </div>
            )}
          </div>
        </div>
        
        <div style={{ color: 'var(--color-text-muted)' }}>
          {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </div>
      </div>

      {/* Expanded Options */}
      {isExpanded && (
        <div 
          role="listbox"
          aria-label="Life stage options"
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            marginTop: '0.5rem',
            background: 'var(--color-bg)',
            border: '1px solid var(--color-border)',
            borderRadius: '12px',
            padding: '0.5rem',
            zIndex: 100,
            boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
            maxHeight: '400px',
            overflowY: 'auto'
          }}
        >
          {Object.entries(LIFE_STAGES).map(([stageKey, stage]) => {
            const StageIcon = STAGE_ICONS[stageKey] || Users;
            const isSelected = selectedStage === stageKey;
            
            return (
              <div
                key={stageKey}
                role="option"
                aria-selected={isSelected}
                onClick={() => handleStageSelect(stageKey)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleStageSelect(stageKey);
                  }
                }}
                tabIndex={0}
                style={{
                  padding: '0.875rem',
                  margin: '0.25rem 0',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  backgroundColor: isSelected
                    ? `${stage.color}15`
                    : (hoveredStage === stageKey ? 'rgba(255,255,255,0.05)' : 'transparent'),
                  border: isSelected ? `1px solid ${stage.color}40` : '1px solid transparent',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}
                onMouseEnter={() => {
                  if (!isSelected) setHoveredStage(stageKey);
                }}
                onMouseLeave={() => {
                  if (!isSelected) setHoveredStage(null);
                }}
                onFocus={() => {
                  if (!isSelected) setHoveredStage(stageKey);
                }}
                onBlur={() => {
                  if (!isSelected) setHoveredStage(null);
                }}
              >
                <div style={{
                  background: `${stage.color}20`,
                  padding: '0.5rem',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <StageIcon size={18} color={stage.color} />
                </div>
                
                <div style={{ flex: 1 }}>
                  <div style={{ 
                    fontWeight: '600', 
                    color: 'var(--color-text)',
                    fontSize: '0.95rem',
                    marginBottom: '0.25rem'
                  }}>
                    {stage.label}
                  </div>
                  <div style={{ 
                    fontSize: '0.8rem', 
                    opacity: 0.6,
                    color: 'var(--color-text)',
                    lineHeight: '1.3'
                  }}>
                    {stage.subtitle}
                  </div>
                  
                  {/* Priority Categories */}
                  <div style={{ 
                    marginTop: '0.5rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.25rem'
                  }}>
                    {getRecommendedCategories(stageKey).slice(0, 2).map(category => (
                      <span
                        key={category}
                        style={{
                          fontSize: '0.7rem',
                          padding: '0.15rem 0.4rem',
                          background: `${stage.color}25`,
                          color: stage.color,
                          borderRadius: '4px',
                          fontWeight: '500'
                        }}
                      >
                        {category.replace('-', ' ')}
                      </span>
                    ))}
                    {getRecommendedCategories(stageKey).length > 2 && (
                      <span style={{
                        fontSize: '0.7rem',
                        color: 'var(--color-text-subtle)',
                        fontWeight: '500'
                      }}>
                        +{getRecommendedCategories(stageKey).length - 2} more
                      </span>
                    )}
                  </div>
                </div>
                
                {isSelected && (
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: stage.color,
                    flexShrink: 0
                  }} />
                )}
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        .life-stage-selector {
          position: relative;
        }
        
        .life-stage-selector:hover {
          transform: translateY(-1px);
        }
      `}</style>
    </div>
  );
}

export default LifeStageSelector;