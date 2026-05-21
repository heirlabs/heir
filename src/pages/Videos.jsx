import React, { useState, useRef } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, ArrowLeft, Lock, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const PASSWORD = import.meta.env.VITE_VIDEOS_PASSWORD || '';

export default function Videos() {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (password === PASSWORD) {
      setIsAuthenticated(true);
      setError('');
    } else {
      setError('Incorrect password');
      setPassword('');
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        videoRef.current.requestFullscreen();
      }
    }
  };

  // Password gate
  if (!isAuthenticated) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--color-bg)',
        color: 'var(--color-text)',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Ambient background effects */}
        <div style={{
          position: 'absolute',
          top: '20%',
          left: '-10%',
          width: '500px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(207, 181, 59, 0.08) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />
        <div style={{
          position: 'absolute',
          bottom: '10%',
          right: '-5%',
          width: '400px',
          height: '400px',
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.06) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: 'var(--color-surface)',
            borderRadius: '24px',
            border: '1px solid var(--color-border)',
            padding: '3rem',
            maxWidth: '420px',
            width: '90%',
            textAlign: 'center'
          }}
        >
          <div style={{
            width: '70px',
            height: '70px',
            borderRadius: '20px',
            background: 'rgba(207, 181, 59, 0.15)',
            border: '1px solid rgba(207, 181, 59, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem',
            color: '#cfb53b'
          }}>
            <Lock size={32} />
          </div>

          <h1 style={{
            fontSize: '1.75rem',
            marginBottom: '0.5rem',
            background: 'linear-gradient(135deg, var(--color-text) 0%, #cfb53b 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Private Content
          </h1>
          <p style={{
            color: 'var(--color-text-muted)',
            marginBottom: '2rem',
            fontSize: '0.95rem'
          }}>
            Enter password to access this video
          </p>

          <form onSubmit={handlePasswordSubmit}>
            <div style={{ position: 'relative', marginBottom: '1rem' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                style={{
                  width: '100%',
                  padding: '1rem 3rem 1rem 1rem',
                  background: 'var(--color-surface)',
                  border: error ? '1px solid #ef4444' : '1px solid var(--color-border)',
                  borderRadius: '12px',
                  color: 'var(--color-text)',
                  fontSize: '1rem',
                  outline: 'none',
                  transition: 'border-color 0.2s',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => {
                  if (!error) e.target.style.borderColor = 'rgba(207, 181, 59, 0.5)';
                }}
                onBlur={(e) => {
                  if (!error) e.target.style.borderColor = 'var(--color-border)';
                }}
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-text-muted)',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            {error && (
              <motion.p
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  color: '#ef4444',
                  fontSize: '0.85rem',
                  marginBottom: '1rem'
                }}
              >
                {error}
              </motion.p>
            )}

            <button
              type="submit"
              style={{
                width: '100%',
                padding: '1rem',
                background: 'linear-gradient(135deg, #cfb53b 0%, #b8a234 100%)',
                color: '#000',
                border: 'none',
                borderRadius: '12px',
                fontSize: '1rem',
                fontWeight: 'bold',
                cursor: 'pointer',
                transition: 'transform 0.2s, box-shadow 0.2s'
              }}
              onMouseOver={(e) => {
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 10px 30px rgba(207, 181, 59, 0.3)';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = 'none';
              }}
            >
              Unlock Video
            </button>
          </form>

          <button
            onClick={() => navigate('/')}
            style={{
              marginTop: '1.5rem',
              background: 'none',
              border: 'none',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              margin: '1.5rem auto 0'
            }}
          >
            <ArrowLeft size={16} />
            Back to Home
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Ambient background effects */}
      <div style={{
        position: 'absolute',
        top: '20%',
        left: '-10%',
        width: '500px',
        height: '500px',
        background: 'radial-gradient(circle, rgba(207, 181, 59, 0.08) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '10%',
        right: '-5%',
        width: '400px',
        height: '400px',
        background: 'radial-gradient(circle, rgba(139, 92, 246, 0.06) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />

      {/* Navigation */}
      <nav style={{
        padding: '1.5rem 2rem',
        backdropFilter: 'blur(10px)',
        background: 'var(--color-surface)',
        borderBottom: '1px solid var(--color-border)',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div 
            onClick={() => navigate('/')}
            style={{ 
              fontSize: '1.5rem', 
              fontWeight: 'bold', 
              color: '#cfb53b',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <img src="/assets/logo-geometric.png" alt="Heir" style={{ height: '32px' }} />
            HEIR
          </div>
          <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
            <span 
              onClick={() => navigate('/product')}
              style={{ cursor: 'pointer', fontWeight: '500', opacity: 0.8 }}
            >
              Product
            </span>
            <span 
              onClick={() => navigate('/pricing')}
              style={{ cursor: 'pointer', fontWeight: '500', opacity: 0.8 }}
            >
              Pricing
            </span>
            <span 
              style={{ cursor: 'pointer', color: '#cfb53b', fontWeight: '500' }}
            >
              Videos
            </span>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section style={{ padding: '3rem 2rem 2rem', textAlign: 'center' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <button
            onClick={() => navigate(-1)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              padding: '0.5rem 1rem',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              marginBottom: '2rem',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = 'var(--color-surface-hover)';
              e.currentTarget.style.color = 'var(--color-text)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = 'var(--color-surface)';
              e.currentTarget.style.color = 'var(--color-text-muted)';
            }}
          >
            <ArrowLeft size={18} />
            Back
          </button>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            background: 'rgba(207, 181, 59, 0.15)',
            borderRadius: '20px',
            marginBottom: '1.5rem',
            color: '#cfb53b',
            fontSize: '0.9rem',
            fontWeight: '600',
            border: '1px solid rgba(207, 181, 59, 0.3)'
          }}>
            <Play size={14} fill="#cfb53b" />
            Featured Video
          </div>
          
          <h1 style={{
            fontSize: 'clamp(2rem, 4vw, 3rem)',
            marginBottom: '1rem',
            lineHeight: 1.2,
            background: 'linear-gradient(135deg, var(--color-text) 0%, #cfb53b 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            The Revolution in Estate Planning
          </h1>
          <p style={{ 
            fontSize: '1.1rem', 
            color: 'var(--color-text-muted)',
            maxWidth: '600px',
            margin: '0 auto'
          }}>
            Discover how HEIR is transforming inheritance with blockchain technology
          </p>
        </motion.div>
      </section>

      {/* Video Player Section */}
      <section style={{ padding: '2rem', maxWidth: '1100px', margin: '0 auto' }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          style={{
            position: 'relative',
            borderRadius: '24px',
            overflow: 'hidden',
            background: '#000',
            boxShadow: '0 30px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(207, 181, 59, 0.2)',
            aspectRatio: '16/9'
          }}
          onMouseEnter={() => setShowControls(true)}
          onMouseLeave={() => isPlaying && setShowControls(false)}
        >
          {/* Video Element */}
          <video
            ref={videoRef}
            src="/assets/video-revolution.mp4"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block'
            }}
            onClick={togglePlay}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />

          {/* Play overlay (shown when paused) */}
          {!isPlaying && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(0,0,0,0.4)',
                cursor: 'pointer'
              }}
              onClick={togglePlay}
            >
              <motion.div
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                style={{
                  width: '100px',
                  height: '100px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #cfb53b 0%, #b8a234 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 10px 40px rgba(207, 181, 59, 0.4)'
                }}
              >
                <Play size={40} fill="#000" color="#000" style={{ marginLeft: '6px' }} />
              </motion.div>
            </motion.div>
          )}

          {/* Custom Controls */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: showControls ? 1 : 0, y: showControls ? 0 : 10 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              padding: '1.5rem',
              background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem'
            }}
          >
            <button
              onClick={togglePlay}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'rgba(207, 181, 59, 0.2)',
                border: '1px solid rgba(207, 181, 59, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#cfb53b',
                transition: 'all 0.2s'
              }}
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} />}
            </button>

            <div style={{ flex: 1 }} />

            <button
              onClick={toggleMute}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#fff',
                transition: 'all 0.2s'
              }}
            >
              {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>

            <button
              onClick={toggleFullscreen}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#fff',
                transition: 'all 0.2s'
              }}
            >
              <Maximize size={20} />
            </button>
          </motion.div>
        </motion.div>

        {/* Video Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          style={{
            marginTop: '2rem',
            padding: '2rem',
            background: 'var(--color-surface)',
            borderRadius: '20px',
            border: '1px solid var(--color-border)'
          }}
        >
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>
            About This Video
          </h2>
          <p style={{ 
            color: 'var(--color-text-muted)', 
            lineHeight: 1.8,
            fontSize: '1.05rem'
          }}>
            HEIR is revolutionizing how we think about inheritance and estate planning. 
            Using blockchain technology and smart contracts, we've created a trustless, 
            transparent, and automated system for passing on digital and traditional assets 
            to future generations. Watch to learn how our platform combines AI-powered legal 
            document generation with secure smart contract deployment across multiple blockchains.
          </p>

          <div style={{
            marginTop: '1.5rem',
            display: 'flex',
            gap: '1rem',
            flexWrap: 'wrap'
          }}>
            <span style={{
              padding: '0.5rem 1rem',
              background: 'rgba(207, 181, 59, 0.1)',
              border: '1px solid rgba(207, 181, 59, 0.2)',
              borderRadius: '20px',
              color: '#cfb53b',
              fontSize: '0.85rem',
              fontWeight: '500'
            }}>
              Estate Planning
            </span>
            <span style={{
              padding: '0.5rem 1rem',
              background: 'rgba(139, 92, 246, 0.1)',
              border: '1px solid rgba(139, 92, 246, 0.2)',
              borderRadius: '20px',
              color: '#a78bfa',
              fontSize: '0.85rem',
              fontWeight: '500'
            }}>
              Blockchain
            </span>
            <span style={{
              padding: '0.5rem 1rem',
              background: 'rgba(34, 197, 94, 0.1)',
              border: '1px solid rgba(34, 197, 94, 0.2)',
              borderRadius: '20px',
              color: '#22c55e',
              fontSize: '0.85rem',
              fontWeight: '500'
            }}>
              Smart Contracts
            </span>
          </div>
        </motion.div>
      </section>

      {/* CTA Section */}
      <section style={{
        padding: '4rem 2rem',
        textAlign: 'center'
      }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h3 style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>
            Ready to Secure Your Legacy?
          </h3>
          <p style={{ 
            color: 'var(--color-text-muted)', 
            marginBottom: '2rem',
            maxWidth: '500px',
            margin: '0 auto 2rem'
          }}>
            Join thousands of users who trust HEIR for their estate planning needs.
          </p>
          <button
            onClick={() => navigate('/')}
            style={{
              padding: '1rem 2.5rem',
              background: 'linear-gradient(135deg, #cfb53b 0%, #b8a234 100%)',
              color: '#000',
              border: 'none',
              borderRadius: '12px',
              fontSize: '1.1rem',
              fontWeight: 'bold',
              cursor: 'pointer',
              boxShadow: '0 10px 40px rgba(207, 181, 59, 0.2)'
            }}
          >
            Get Started Free
          </button>
        </motion.div>
      </section>

      {/* Footer */}
      <footer style={{
        padding: '2rem',
        borderTop: '1px solid var(--color-border)',
        textAlign: 'center',
        color: 'var(--color-text-muted)'
      }}>
        <p>&copy; 2026 HEIR Platform. All rights reserved.</p>
      </footer>
    </div>
  );
}
