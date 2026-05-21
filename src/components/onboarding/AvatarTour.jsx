import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { X, Volume2, VolumeX, Play, Pause, ChevronRight, Mic, User } from 'lucide-react';
import { useTheme } from '../../providers/ThemeProvider';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

// Rotating HEIR Cube Component
function HeirCube() {
  const meshRef = useRef();
  const { theme } = useTheme();
  
  useEffect(() => {
    if (meshRef.current) {
      meshRef.current.rotation.x = 0.5;
      meshRef.current.rotation.y = 0.5;
    }
  }, []);
  
  // Animate rotation
  useEffect(() => {
    const interval = setInterval(() => {
      if (meshRef.current) {
        meshRef.current.rotation.x += 0.01;
        meshRef.current.rotation.y += 0.01;
      }
    }, 16); // ~60fps
    
    return () => clearInterval(interval);
  }, []);
  
  const cubeColor = theme === 'dark' ? '#cfb53b' : '#9a7c15';
  const edgeColor = theme === 'dark' ? '#ffffff' : '#000000';
  
  return (
    <mesh ref={meshRef}>
      <boxGeometry args={[2, 2, 2]} />
      <meshStandardMaterial color={cubeColor} metalness={0.8} roughness={0.2} />
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(2, 2, 2)]} />
        <lineBasicMaterial color={edgeColor} linewidth={2} />
      </lineSegments>
    </mesh>
  );
}

const TOUR_SCRIPTS = [
  {
    id: 'welcome',
    text: "Welcome to your digital legacy command center! I'm your AI assistant, and I'll guide you through securing your inheritance for your beneficiaries.",
    duration: 8000,
    target: '.dashboard-header',
    action: 'highlight'
  },
  {
    id: 'overview',
    text: 'These cards show your estate overview. You can see your total estate value, active smart contracts, draft plans, and your overall legacy completion progress.',
    duration: 9000,
    target: '.dashboard-overview-stats',
    action: 'highlight'
  },
  {
    id: 'quick-actions',
    text: 'The Quick Actions bar gives you one-click access to the most common tasks. Create new plans, view drafts, write your memoir, and perform weekly check-ins.',
    duration: 9000,
    target: '.dashboard-quick-actions',
    action: 'highlight'
  },
  {
    id: 'new-plan',
    text: "Ready to create your first inheritance plan? Click the 'New Plan' button to start our guided wizard. I'll walk you through every step.",
    duration: 8000,
    target: '.dashboard-new-plan-button',
    action: 'pulse'
  },
  {
    id: 'wallet',
    text: 'Connect and link your crypto wallets here. This allows us to track your digital assets and ensure they are properly included in your inheritance planning.',
    duration: 9000,
    target: '.dashboard-wallet-section',
    action: 'highlight'
  },
  {
    id: 'contracts',
    text: 'View and manage your deployed smart contracts here. These are your active inheritance plans on the blockchain, automatically executing according to your wishes.',
    duration: 9000,
    target: '.dashboard-contracts-section',
    action: 'highlight'
  },
  {
    id: 'drafts',
    text: 'Access your saved estate plan drafts here. You can continue working on unfinished plans or review your progress at any time.',
    duration: 8000,
    target: '.dashboard-drafts-section',
    action: 'highlight'
  },
  {
    id: 'conclusion',
    text: "That's the overview! When you're ready, click 'New Plan' to start securing your digital legacy. I'll be here to help every step of the way.",
    duration: 9000,
    target: '.dashboard-new-plan-button',
    action: 'pulse'
  }
];

export default function AvatarTour({ isOpen, onClose }) {
  const { theme } = useTheme();
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [audioElement, setAudioElement] = useState(null);
  const [error, setError] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  
  const audioRef = useRef(null);
  const timerRef = useRef(null);
  const avatarVideoRef = useRef(null);

  // Check for mobile on mount
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Initialize HeyGen avatar
  const initializeAvatar = useCallback(async () => {
    try {
      const heygenApiKey = import.meta.env.VITE_HEYGEN_API_KEY;
      const avatarId = import.meta.env.VITE_HEYGEN_AVATAR_ID || 'default_avatar';
      
      if (!heygenApiKey) {
        console.warn('HeyGen API key not configured, using fallback mode');
        setError('avatar-unavailable');
        setIsLoading(false);
        return;
      }

      // Initialize HeyGen streaming avatar
      // Note: This is a simplified implementation. Full HeyGen integration requires their SDK
      const response = await fetch('https://api.heygen.com/v2/avatars/stream', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${heygenApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          avatar_id: avatarId,
          voice_id: 'en-US-JennyNeural' // Default voice
        })
      });

      if (!response.ok) {
        throw new Error('Failed to initialize avatar');
      }

      const data = await response.json();
      setAvatarUrl(data.stream_url);
      setIsLoading(false);
    } catch (error) {
      console.error('Failed to initialize HeyGen avatar:', error);
      setError('avatar-unavailable');
      setIsLoading(false);
    }
  }, []);

  // Generate voice with ElevenLabs
  const generateVoice = useCallback(async (text) => {
    try {
      const elevenLabsApiKey = import.meta.env.VITE_ELEVENLABS_API_KEY;
      const voiceId = import.meta.env.VITE_ELEVENLABS_VOICE_ID || 'rachel';
      
      if (!elevenLabsApiKey) {
        console.warn('ElevenLabs API key not configured, using browser TTS');
        // Fallback to browser text-to-speech
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.rate = 0.95;
          utterance.pitch = 1.0;
          utterance.volume = isMuted ? 0 : 1;
          speechSynthesis.speak(utterance);
        }
        return;
      }

      // Generate speech with ElevenLabs
      const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`, {
        method: 'POST',
        headers: {
          'xi-api-key': elevenLabsApiKey,
          'Content-Type': 'application/json',
          'Accept': 'audio/mpeg'
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_turbo_v2',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.5,
            use_speaker_boost: true
          }
        })
      });

      if (!response.ok) {
        throw new Error('Failed to generate speech');
      }

      // Create audio element from stream
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.volume = isMuted ? 0 : 1;
        if (isPlaying) {
          await audioRef.current.play();
        }
      }
    } catch (error) {
      console.error('Failed to generate voice:', error);
      // Fallback to browser TTS
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.95;
        speechSynthesis.speak(utterance);
      }
    }
  }, [isMuted, isPlaying]);

  // Initialize tour
  useEffect(() => {
    if (isOpen && !isLoading) {
      setCurrentStep(0);
      setIsPlaying(true);
      if (!isMobile) {
        initializeAvatar();
      }
    }
  }, [isOpen, isLoading, isMobile, initializeAvatar]);

  // Handle step progression
  useEffect(() => {
    if (isOpen && isPlaying && currentStep < TOUR_SCRIPTS.length) {
      const script = TOUR_SCRIPTS[currentStep];
      
      // Highlight target element
      const targetElement = document.querySelector(script.target);
      if (targetElement) {
        targetElement.classList.add('tour-highlight');
        if (script.action === 'pulse') {
          targetElement.classList.add('tour-pulse');
        }
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      // Generate voice
      generateVoice(script.text);

      // Auto-advance to next step
      timerRef.current = setTimeout(() => {
        if (targetElement) {
          targetElement.classList.remove('tour-highlight', 'tour-pulse');
        }
        
        if (currentStep < TOUR_SCRIPTS.length - 1) {
          setCurrentStep(currentStep + 1);
        } else {
          handleComplete();
        }
      }, script.duration);

      return () => {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
        }
        if (targetElement) {
          targetElement.classList.remove('tour-highlight', 'tour-pulse');
        }
      };
    }
  }, [currentStep, isPlaying, isOpen, generateVoice]);

  const handleComplete = () => {
    setIsPlaying(false);
    // Clean up any highlights
    document.querySelectorAll('.tour-highlight, .tour-pulse').forEach(el => {
      el.classList.remove('tour-highlight', 'tour-pulse');
    });
    
    // Optional: Mark tour as completed
    localStorage.setItem('heir_tour_completed', 'true');
    
    // Close after a delay
    setTimeout(() => {
      onClose();
    }, 2000);
  };

  const handleSkip = () => {
    setIsPlaying(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    speechSynthesis.cancel();
    handleComplete();
  };

  const handleNext = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    if (currentStep < TOUR_SCRIPTS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying);
    if (!isPlaying && audioRef.current) {
      audioRef.current.play();
    } else if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 1 : 0;
    }
  };

  if (!isOpen) return null;

  const currentScript = TOUR_SCRIPTS[currentStep];

  return (
    <>
      {/* Tour Styles */}
      <style>{`
        .tour-highlight {
          position: relative;
          z-index: 9998 !important;
          box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.75) !important;
          border-radius: 8px;
          transition: all 0.3s ease;
        }
        
        .tour-pulse {
          animation: tour-pulse-animation 2s infinite;
        }
        
        @keyframes tour-pulse-animation {
          0% { transform: scale(1); }
          50% { transform: scale(1.02); }
          100% { transform: scale(1); }
        }

        .avatar-container {
          animation: avatar-float 3s ease-in-out infinite;
        }

        @keyframes avatar-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        
        @keyframes soundWave {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(1.5); }
        }
      `}</style>

      {/* Avatar Container - Desktop Only */}
      {!isMobile && (
        <div
          className="avatar-container"
          style={{
            position: 'fixed',
            bottom: '2rem',
            right: '2rem',
            width: '280px',
            height: '280px',
            zIndex: 10001,
            background: 'linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%)',
            borderRadius: '24px',
            border: '2px solid var(--color-accent)',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {/* 3D Rotating Cube */}
          <div style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.1) 0%, rgba(207, 181, 59, 0.2) 100%)'
          }}>
            <Canvas
              camera={{ position: [0, 0, 5], fov: 50 }}
              style={{ width: '100%', height: '100%' }}
            >
              <Suspense fallback={null}>
                <ambientLight intensity={0.5} />
                <pointLight position={[10, 10, 10]} intensity={1} />
                <pointLight position={[-10, -10, -10]} intensity={0.5} />
                <HeirCube />
                {/* Optional orbit controls for user interaction */}
                <OrbitControls 
                  enableZoom={false}
                  enablePan={false}
                  autoRotate
                  autoRotateSpeed={2}
                />
              </Suspense>
            </Canvas>
            
            {/* Speaking indicator */}
            {isPlaying && (
              <div style={{
                position: 'absolute',
                bottom: '10px',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: '4px'
              }}>
                <div style={{
                  width: '4px',
                  height: '12px',
                  background: 'var(--color-accent)',
                  borderRadius: '2px',
                  animation: 'soundWave 0.5s ease-in-out infinite'
                }} />
                <div style={{
                  width: '4px',
                  height: '12px',
                  background: 'var(--color-accent)',
                  borderRadius: '2px',
                  animation: 'soundWave 0.5s ease-in-out infinite 0.1s'
                }} />
                <div style={{
                  width: '4px',
                  height: '12px',
                  background: 'var(--color-accent)',
                  borderRadius: '2px',
                  animation: 'soundWave 0.5s ease-in-out infinite 0.2s'
                }} />
              </div>
            )}
          </div>

          {/* Controls */}
          <div style={{
            padding: '1rem',
            background: 'var(--color-bg)',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <button
              onClick={togglePlayPause}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--color-text)',
                cursor: 'pointer',
                padding: '0.5rem'
              }}
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} />}
            </button>
            
            <span style={{
              fontSize: '0.8rem',
              color: 'var(--color-text-subtle)'
            }}>
              {currentStep + 1} / {TOUR_SCRIPTS.length}
            </span>

            <button
              onClick={toggleMute}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--color-text)',
                cursor: 'pointer',
                padding: '0.5rem'
              }}
            >
              {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
          </div>
        </div>
      )}

      {/* Text Display and Navigation */}
      <div style={{
        position: 'fixed',
        bottom: isMobile ? '2rem' : '320px',
        right: '2rem',
        maxWidth: isMobile ? 'calc(100% - 4rem)' : '400px',
        background: 'var(--color-bg)',
        border: '1px solid var(--color-border)',
        borderRadius: '16px',
        padding: '1.5rem',
        zIndex: 10000,
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
      }}>
        <div style={{
          marginBottom: '1rem',
          fontSize: '0.9rem',
          color: 'var(--color-accent)',
          fontWeight: '600'
        }}>
          Step {currentStep + 1} of {TOUR_SCRIPTS.length}
        </div>
        
        <p style={{
          fontSize: '1rem',
          lineHeight: '1.6',
          color: 'var(--color-text)',
          marginBottom: '1.5rem'
        }}>
          {currentScript.text}
        </p>

        <div style={{
          display: 'flex',
          gap: '0.5rem',
          justifyContent: 'space-between'
        }}>
          <button
            onClick={handleSkip}
            style={{
              background: 'transparent',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text-subtle)',
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '0.9rem'
            }}
          >
            Skip Tour
          </button>
          
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {currentStep > 0 && (
              <button
                onClick={handlePrevious}
                style={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text)',
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                Back
              </button>
            )}
            
            {currentStep < TOUR_SCRIPTS.length - 1 ? (
              <button
                onClick={handleNext}
                style={{
                  background: 'var(--color-accent)',
                  border: 'none',
                  color: theme === 'dark' ? '#000' : '#fff',
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                Next <ChevronRight size={16} />
              </button>
            ) : (
              <button
                onClick={handleComplete}
                style={{
                  background: 'var(--color-success)',
                  border: 'none',
                  color: theme === 'dark' ? '#000' : '#fff',
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                Finish Tour
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hidden audio element for voice playback */}
      <audio ref={audioRef} style={{ display: 'none' }} />
    </>
  );
}