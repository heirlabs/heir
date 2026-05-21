import React, { useState, useEffect, useMemo } from 'react';
import { geoAlbersUsa, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import { motion } from 'framer-motion';

const USAMap = ({ onSelectState, onBack }) => {
  const [geography, setGeography] = useState([]);
  const [hoveredState, setHoveredState] = useState(null);

  useEffect(() => {
    fetch('https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json')
      .then(response => response.json())
      .then(topojsonData => {
        const states = feature(topojsonData, topojsonData.objects.states).features;
        setGeography(states);
      })
      .catch(err => console.error("Failed to load US Atlas", err));
  }, []);

  const projection = useMemo(() => {
    return geoAlbersUsa()
      .scale(1000)
      .translate([400, 300]); // Width 800, Height 600
  }, []);

  const pathGenerator = useMemo(() => {
    return geoPath().projection(projection);
  }, [projection]);

  const territories = [
    "Puerto Rico",
    "Guam",
    "US Virgin Islands",
    "American Samoa",
    "Northern Mariana Islands",
    "District of Columbia" 
  ];

  return (
    <div style={{ 
      width: '100%', 
      height: '100%', 
      display: 'flex', 
      flexDirection: 'column',
      justifyContent: 'center', 
      alignItems: 'center', 
      position: 'relative',
      background: 'var(--color-bg)'
    }}>
      <button 
        onClick={onBack}
        style={{
          position: 'absolute',
          top: '40px',
          left: '40px',
          background: 'none',
          border: '1px solid var(--color-border)',
          color: 'var(--color-text)',
          padding: '0.5rem 1rem',
          cursor: 'pointer',
          zIndex: 10,
          borderRadius: '4px'
        }}
      >
        ← Back to Globe
      </button>

      <div style={{ position: 'relative', width: '800px', height: '500px' }}>
        <h2 style={{ 
          textAlign: 'center', 
          color: '#cfb53b', 
          marginBottom: '1rem',
          fontSize: '2rem' 
        }}>Select Your State</h2>
        
        <svg width="800" height="500" viewBox="0 0 800 500">
          <g>
            {geography.map((geo) => {
              const isHovered = hoveredState === geo.properties.name;
              return (
                <motion.path
                  key={geo.id}
                  d={pathGenerator(geo)}
                  fill={isHovered ? '#cfb53b' : '#333'}
                  stroke="#000"
                  strokeWidth={0.5}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onSelectState(geo.properties.name)}
                  onMouseEnter={() => setHoveredState(geo.properties.name)}
                  onMouseLeave={() => setHoveredState(null)}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5 }}
                />
              );
            })}
          </g>
        </svg>

        {hoveredState && (
          <div style={{
            position: 'absolute',
            top: '50px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(0,0,0,0.8)',
            color: '#cfb53b',
            padding: '0.5rem 1rem',
            borderRadius: '4px',
            pointerEvents: 'none'
          }}>
            {hoveredState}
          </div>
        )}
      </div>

      {/* Territories Bar */}
      <div style={{
        marginTop: '1rem',
        display: 'flex',
        gap: '0.5rem',
        flexWrap: 'wrap',
        justifyContent: 'center',
        maxWidth: '800px'
      }}>
        {territories.map(t => (
          <button
            key={t}
            onClick={() => onSelectState(t)}
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text)',
              padding: '0.5rem 1rem',
              borderRadius: '20px',
              cursor: 'pointer',
              fontSize: '0.9rem',
              transition: 'background 0.3s'
            }}
            onMouseEnter={(e) => e.target.style.background = 'rgba(207, 181, 59, 0.3)'}
            onMouseLeave={(e) => e.target.style.background = 'var(--color-surface)'}
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
};

export default USAMap;
