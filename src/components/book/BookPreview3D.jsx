import React from 'react';

/**
 * CSS 3D book mockup showing the user's cover design.
 * No WebGL — pure CSS transforms with perspective.
 */
const BookPreview3D = ({ coverDesign, personalInfo, size = 'medium' }) => {
  const design = coverDesign || {};
  const info = personalInfo || {};

  const themes = {
    gold: { primary: '#cfb53b', secondary: '#f5e6b8', text: '#2c2c2c' },
    navy: { primary: '#1b3a5c', secondary: '#c8d8e8', text: '#ffffff' },
    forest: { primary: '#2d5a3d', secondary: '#c8ddd0', text: '#ffffff' },
    burgundy: { primary: '#722f37', secondary: '#e8c8cc', text: '#ffffff' },
    slate: { primary: '#4a5568', secondary: '#cbd5e0', text: '#ffffff' }
  };

  const theme = themes[design.colorTheme] || themes.gold;

  const sizes = {
    small: { width: 140, height: 190, spine: 9, titleSize: '0.65rem', subtitleSize: '0.4rem', authorSize: '0.5rem' },
    medium: { width: 220, height: 300, spine: 14, titleSize: '1rem', subtitleSize: '0.55rem', authorSize: '0.7rem' },
    large: { width: 300, height: 410, spine: 18, titleSize: '1.4rem', subtitleSize: '0.7rem', authorSize: '0.9rem' }
  };

  const dim = sizes[size] || sizes.medium;

  return (
    <div style={{
      perspective: 1200,
      display: 'inline-flex',
      justifyContent: 'center'
    }}>
      <div style={{
        width: dim.width,
        height: dim.height,
        transformStyle: 'preserve-3d',
        transform: 'rotateY(-15deg) rotateX(2deg)',
        position: 'relative'
      }}>
        {/* Front cover */}
        <div style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
          borderRadius: `2px ${dim.spine}px ${dim.spine}px 2px`,
          boxShadow: `${dim.spine / 2}px ${dim.spine / 2}px 20px rgba(0,0,0,0.4)`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: `${dim.spine}px`,
          textAlign: 'center',
          overflow: 'hidden',
          backfaceVisibility: 'hidden'
        }}>
          {/* Background photo overlay */}
          {info.coverPhotoUrl && (
            <img
              src={info.coverPhotoUrl}
              alt=""
              style={{
                position: 'absolute',
                top: 0, left: 0,
                width: '100%', height: '100%',
                objectFit: 'cover',
                opacity: 0.12
              }}
            />
          )}

          {/* Decorative line */}
          <div style={{
            width: '40%', height: 1,
            background: `${theme.text}33`,
            marginBottom: dim.spine
          }} />

          <p style={{
            fontSize: dim.subtitleSize,
            margin: `0 0 ${dim.spine / 3}px`,
            opacity: 0.65,
            position: 'relative',
            color: theme.text,
            letterSpacing: '0.05em',
            textTransform: 'uppercase'
          }}>
            {design.subtitleText || 'A Memoir & Estate Preparation Guide'}
          </p>

          <h3 style={{
            fontSize: dim.titleSize,
            fontWeight: 700,
            margin: `0 0 ${dim.spine / 2}px`,
            position: 'relative',
            color: theme.text,
            lineHeight: 1.3
          }}>
            {design.titleText || 'My Life, My Legacy'}
          </h3>

          {/* Diamond divider */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            margin: `${dim.spine / 3}px 0`
          }}>
            <div style={{ width: 30, height: 1, background: `${theme.text}44` }} />
            <div style={{
              width: 6, height: 6,
              background: theme.text,
              transform: 'rotate(45deg)',
              opacity: 0.5
            }} />
            <div style={{ width: 30, height: 1, background: `${theme.text}44` }} />
          </div>

          <p style={{
            fontSize: dim.authorSize,
            margin: 0,
            position: 'relative',
            color: theme.text,
            opacity: 0.8
          }}>
            {design.authorDisplayName || info.fullName || ''}
          </p>
        </div>

        {/* Spine */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: -dim.spine,
          width: dim.spine,
          height: '100%',
          background: theme.primary,
          transformOrigin: 'right center',
          transform: 'rotateY(-90deg)',
          borderRadius: `${dim.spine}px 0 0 ${dim.spine}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <span style={{
            writingMode: 'vertical-rl',
            transform: 'rotate(180deg)',
            fontSize: dim.subtitleSize,
            color: theme.text,
            opacity: 0.7,
            letterSpacing: '0.05em'
          }}>
            {(design.titleText || 'My Life, My Legacy').substring(0, 20)}
          </span>
        </div>

        {/* Pages edge (right side) */}
        <div style={{
          position: 'absolute',
          top: 4,
          right: -3,
          width: 3,
          height: dim.height - 8,
          background: 'linear-gradient(to right, #e8e0c8, #f5edd4)',
          borderRadius: '0 1px 1px 0'
        }} />

        {/* Bottom shadow */}
        <div style={{
          position: 'absolute',
          bottom: -8,
          left: 10,
          right: -4,
          height: 8,
          background: 'radial-gradient(ellipse, rgba(0,0,0,0.3) 0%, transparent 70%)',
          filter: 'blur(4px)'
        }} />
      </div>
    </div>
  );
};

export default BookPreview3D;
