import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { ALL_COUNTRIES } from '../data/countries';

// Dynamically group countries by region
const REGIONS = ALL_COUNTRIES.reduce((acc, country) => {
  const { region } = country;
  if (!acc[region]) {
    // Assign region emojis
    let emoji = '🌍';
    if (region === 'North America' || region === 'South America') emoji = '🌎';
    if (region === 'Asia' || region === 'Oceania') emoji = '🌏';
    if (region === 'Middle East') emoji = '🕌';

    acc[region] = {
      emoji,
      countries: []
    };
  }
  acc[region].countries.push(country);
  return acc;
}, {});

// Tooltip component for desktop
const Tooltip = ({ children, content, visible }) => {
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      {children}
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, y: 5, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            style={{
              position: 'absolute',
              bottom: '100%',
              left: '50%',
              transform: 'translateX(-50%)',
              marginBottom: '8px',
              padding: '12px 16px',
              background: 'linear-gradient(135deg, rgba(20, 20, 25, 0.98) 0%, rgba(30, 30, 40, 0.98) 100%)',
              border: '1px solid rgba(207, 181, 59, 0.4)',
              borderRadius: '8px',
              color: '#ffffff',
              fontSize: '0.8rem',
              lineHeight: '1.5',
              width: '280px',
              zIndex: 1000,
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5), 0 0 20px rgba(207, 181, 59, 0.1)',
              pointerEvents: 'none',
              whiteSpace: 'normal',
            }}
          >
            <div style={{
              position: 'absolute',
              bottom: '-6px',
              left: '50%',
              transform: 'translateX(-50%) rotate(45deg)',
              width: '12px',
              height: '12px',
              background: 'rgba(25, 25, 30, 0.98)',
              borderRight: '1px solid rgba(207, 181, 59, 0.4)',
              borderBottom: '1px solid rgba(207, 181, 59, 0.4)',
            }} />
            <div style={{
              color: '#cfb53b',
              fontWeight: 600,
              marginBottom: '6px',
              fontSize: '0.75rem',
              textTransform: 'uppercase',
              letterSpacing: '1px'
            }}>
              Trust Benefits
            </div>
            {content}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Individual country item
const CountryItem = ({ country, onSelect, isMobile }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [showMobileInfo, setShowMobileInfo] = useState(false);

  const handleClick = (e) => {
    if (isMobile && !showMobileInfo) {
      e.stopPropagation();
      setShowMobileInfo(true);
      return;
    }
    onSelect(country.id);
  };

  return (
    <div style={{ marginBottom: isMobile ? '4px' : '2px' }}>
      <Tooltip content={country.benefits} visible={!isMobile && isHovered}>
        <motion.button
          onClick={handleClick}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          whileHover={{ x: 4, backgroundColor: 'rgba(207, 181, 59, 0.1)' }}
          whileTap={{ scale: 0.98 }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            width: '100%',
            padding: isMobile ? '12px 14px' : '8px 12px',
            background: showMobileInfo ? 'rgba(207, 181, 59, 0.08)' : 'transparent',
            border: 'none',
            borderRadius: '6px',
            color: '#ffffff',
            fontSize: isMobile ? '0.95rem' : '0.85rem',
            cursor: 'pointer',
            textAlign: 'left',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            transition: 'all 0.2s ease',
          }}
        >
          <span style={{
            color: '#cfb53b',
            fontSize: isMobile ? '1rem' : '0.9rem',
          }}>→</span>
          <span style={{ fontSize: '1.2rem', marginRight: '4px' }}>{country.emoji}</span>
          <span>{country.name}</span>
          {isMobile && (
            <span style={{
              marginLeft: 'auto',
              fontSize: '0.7rem',
              color: 'rgba(207, 181, 59, 0.7)',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}>
              {showMobileInfo ? 'Tap to select' : 'Info'}
            </span>
          )}
        </motion.button>
      </Tooltip>

      {/* Mobile benefits description */}
      <AnimatePresence>
        {isMobile && showMobileInfo && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{
              padding: '10px 14px 14px 32px',
              fontSize: '0.8rem',
              lineHeight: '1.5',
              color: '#ffffff',
              borderLeft: '2px solid rgba(207, 181, 59, 0.3)',
              marginLeft: '14px',
              marginTop: '4px',
            }}>
              <div style={{
                color: '#cfb53b',
                fontWeight: 600,
                fontSize: '0.7rem',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                marginBottom: '6px',
              }}>
                Trust Benefits
              </div>
              {country.benefits}
              <motion.button
                onClick={() => onSelect(country.id)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: '12px',
                  padding: '10px 16px',
                  background: 'linear-gradient(135deg, #cfb53b 0%, #a08930 100%)',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#0a0a0a',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                }}
              >
                Select {country.name}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Region accordion section
const RegionSection = ({ region, data, isOpen, onToggle, onSelectCountry, isMobile }) => {
  const contentRef = useRef(null);

  return (
    <div style={{
      borderBottom: '1px solid rgba(255, 255, 255, 0.15)',
    }}>
      <motion.button
        onClick={onToggle}
        whileHover={{ backgroundColor: 'rgba(207, 181, 59, 0.05)' }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          padding: isMobile ? '16px 14px' : '14px 16px',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          color: '#ffffff',
          fontFamily: "'Cormorant Garamond', Georgia, serif",
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: isMobile ? '1.2rem' : '1.1rem' }}>{data.emoji}</span>
          <span style={{
            fontSize: isMobile ? '1.1rem' : '1rem',
            fontWeight: 600,
            letterSpacing: '0.5px',
          }}>
            {region}
          </span>
          <span style={{
            fontSize: '0.75rem',
            color: 'rgba(207, 181, 59, 0.7)',
            background: 'rgba(207, 181, 59, 0.1)',
            padding: '2px 8px',
            borderRadius: '10px',
          }}>
            {data.countries.length}
          </span>
        </div>
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          style={{
            color: '#cfb53b',
            fontSize: '0.9rem',
          }}
        >
          ▼
        </motion.span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={contentRef}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{
              padding: isMobile ? '8px 10px 16px' : '4px 12px 12px',
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)',
              gap: isMobile ? '2px' : '4px',
            }}>
              {data.countries.map((country) => (
                <CountryItem
                  key={country.id}
                  country={country}
                  onSelect={onSelectCountry}
                  isMobile={isMobile}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Search bar component
const SearchBar = ({ value, onChange, isMobile }) => (
  <div style={{
    position: 'relative',
    padding: isMobile ? '12px 14px' : '10px 16px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
  }}>
    <input
      type="text"
      placeholder="Search countries..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        width: '100%',
        padding: isMobile ? '12px 16px 12px 40px' : '10px 14px 10px 36px',
        background: 'rgba(255, 255, 255, 0.1)',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        borderRadius: '8px',
        color: 'var(--color-text)',
        fontSize: isMobile ? '1rem' : '0.9rem',
        outline: 'none',
        fontFamily: "'Cormorant Garamond', Georgia, serif",
        transition: 'all 0.2s ease',
      }}
      onFocus={(e) => {
        e.target.style.borderColor = 'rgba(207, 181, 59, 0.5)';
        e.target.style.background = 'rgba(207, 181, 59, 0.05)';
      }}
      onBlur={(e) => {
        e.target.style.borderColor = 'rgba(255, 255, 255, 0.2)';
        e.target.style.background = 'rgba(255, 255, 255, 0.1)';
      }}
    />
    <span style={{
      position: 'absolute',
      left: isMobile ? '28px' : '30px',
      top: '50%',
      transform: 'translateY(-50%)',
      color: 'rgba(255, 255, 255, 0.6)',
      fontSize: '0.9rem',
      pointerEvents: 'none',
    }}>
      🔍
    </span>
  </div>
);

// Main accordion component
export default function CountryAccordion({ onSelectCountry, isExpanded, onToggleExpand }) {
  const [openRegion, setOpenRegion] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Filter countries based on search
  const filteredRegions = searchQuery.trim()
    ? Object.entries(REGIONS).reduce((acc, [region, data]) => {
      const filtered = data.countries.filter(c =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      if (filtered.length > 0) {
        acc[region] = { ...data, countries: filtered };
      }
      return acc;
    }, {})
    : REGIONS;

  const handleRegionToggle = (region) => {
    setOpenRegion(openRegion === region ? null : region);
  };

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.5, duration: 0.4 }}
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        pointerEvents: 'auto',
      }}
    >
      {/* Toggle Button */}
      <motion.button
        onClick={onToggleExpand}
        whileHover={{ backgroundColor: 'rgba(207, 181, 59, 0.15)' }}
        whileTap={{ scale: 0.98 }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          width: '100%',
          padding: isMobile ? '14px' : '12px',
          background: 'linear-gradient(180deg, rgba(10, 10, 15, 0.95) 0%, rgba(15, 15, 20, 0.98) 100%)',
          backdropFilter: 'blur(20px)',
          border: 'none',
          borderTop: '1px solid rgba(207, 181, 59, 0.3)',
          cursor: 'pointer',
          color: '#cfb53b',
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: isMobile ? '0.95rem' : '0.9rem',
          fontWeight: 600,
          letterSpacing: '1px',
          textTransform: 'uppercase',
        }}
      >
        <motion.span
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          ▲
        </motion.span>
        {isExpanded ? 'Hide Country List' : "Can't find your country? Browse by name"}
        <motion.span
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          ▲
        </motion.span>
      </motion.button>

      {/* Expandable Content */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: isMobile ? '60vh' : '50vh' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            style={{
              overflow: 'hidden',
              background: 'linear-gradient(180deg, rgba(15, 15, 20, 0.98) 0%, rgba(10, 10, 15, 0.99) 100%)',
              backdropFilter: 'blur(20px)',
              borderTop: '1px solid rgba(255, 255, 255, 0.2)',
            }}
          >
            <div style={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
            }}>
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                isMobile={isMobile}
              />

              <div style={{
                flex: 1,
                overflowY: 'auto',
                overflowX: 'hidden',
              }}>
                {Object.keys(filteredRegions).length > 0 ? (
                  Object.entries(filteredRegions).map(([region, data]) => (
                    <RegionSection
                      key={region}
                      region={region}
                      data={data}
                      isOpen={openRegion === region || searchQuery.trim() !== ''}
                      onToggle={() => handleRegionToggle(region)}
                      onSelectCountry={onSelectCountry}
                      isMobile={isMobile}
                    />
                  ))
                ) : (
                  <div style={{
                    padding: '40px 20px',
                    textAlign: 'center',
                    color: 'rgba(255, 255, 255, 0.6)',
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '10px' }}>🌍</div>
                    <div style={{ fontSize: '0.9rem' }}>
                      No countries found for "{searchQuery}"
                    </div>
                    <div style={{
                      fontSize: '0.8rem',
                      marginTop: '8px',
                      color: 'rgba(207, 181, 59, 0.6)'
                    }}>
                      Try a different search or select from the globe
                    </div>
                  </div>
                )}
              </div>

              {/* Footer hint */}
              <div style={{
                padding: '10px 16px',
                borderTop: '1px solid rgba(255, 255, 255, 0.15)',
                fontSize: '0.75rem',
                color: 'rgba(255, 255, 255, 0.6)',
                textAlign: 'center',
              }}>
                {isMobile
                  ? 'Tap a country for details, tap again to select'
                  : 'Hover for trust benefits • Click to select jurisdiction'}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

