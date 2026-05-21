import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Play, SkipForward, Loader2 } from 'lucide-react';

// Debug logging only in development
const debug = import.meta.env.DEV ? console.log : () => {};

export default function VideoReveal({ jurisdiction, mode, onComplete }) {
    const [status, setStatus] = useState('initializing'); // initializing, generating, playing, completed
    const [videoUrl, setVideoUrl] = useState(null);
    const [error, setError] = useState(null);
    const videoRef = useRef(null);
    const pollInterval = useRef(null);

    useEffect(() => {
        startGeneration();
        return () => {
            if (pollInterval.current) clearInterval(pollInterval.current);
        };
    }, []);

    const startGeneration = async () => {
        try {
            setStatus('generating');
            const response = await fetch('/api/media/generate-legacy-video', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ jurisdiction, mode })
            });

            const data = await response.json();

            if (!response.ok) throw new Error(data.error || 'Failed to start generation');

            const { taskId } = data;
            pollStatus(taskId);

        } catch (err) {
            console.error('Generation failed:', err);
            setError(err.message);
            // Fallback to completion after a delay if generation fails
            setTimeout(onComplete, 3000);
        }
    };

    const pollStatus = (taskId) => {
        let pollCount = 0;
        const maxPolls = 60; // 2 minutes max (60 * 2s = 120s)

        debug('[VideoReveal] Starting to poll for task:', taskId);

        pollInterval.current = setInterval(async () => {
            pollCount++;

            if (pollCount > maxPolls) {
                debug('[VideoReveal] Timeout reached, skipping video');
                clearInterval(pollInterval.current);
                setError('Video generation is taking longer than expected');
                setTimeout(onComplete, 2000);
                return;
            }

            try {
                debug(`[VideoReveal] Polling attempt ${pollCount}/${maxPolls}`);
                const response = await fetch(`/api/media/status/${taskId}`);
                const data = await response.json();

                debug('[VideoReveal] Status response:', data);

                if (data.status === 'completed' && data.url) {
                    clearInterval(pollInterval.current);
                    debug('[VideoReveal] Video ready:', data.url);
                    setVideoUrl(data.url);
                    setStatus('playing');
                } else if (data.status === 'failed') {
                    clearInterval(pollInterval.current);
                    console.error('[VideoReveal] Generation failed:', data.error);
                    setError(data.error || 'Generation failed');
                    setTimeout(onComplete, 3000);
                } else {
                    debug('[VideoReveal] Still processing...');
                }
            } catch (err) {
                console.error('[VideoReveal] Polling error:', err);
                // Don't stop polling on network errors, just log them
            }
        }, 2000); // Poll every 2 seconds
    };

    const handleVideoEnd = () => {
        setStatus('completed');
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100vw',
                height: '100vh',
                background: '#000',
                zIndex: 200,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white'
            }}
        >
            <AnimatePresence mode="wait">
                {status === 'generating' && (
                    <motion.div
                        key="generating"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.1 }}
                        style={{ textAlign: 'center' }}
                    >
                        <div style={{ position: 'relative', width: '100px', height: '100px', margin: '0 auto 2rem' }}>
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                                style={{
                                    width: '100%',
                                    height: '100%',
                                    border: '2px solid rgba(207, 181, 59, 0.1)',
                                    borderTop: '2px solid #cfb53b',
                                    borderRadius: '50%'
                                }}
                            />
                            <Sparkles
                                style={{
                                    position: 'absolute',
                                    top: '50%',
                                    left: '50%',
                                    transform: 'translate(-50%, -50%)',
                                    color: '#cfb53b'
                                }}
                                size={32}
                            />
                        </div>
                        <h2 style={{ fontSize: '2rem', marginBottom: '1rem', color: '#cfb53b' }}>Weaving Your Legacy</h2>
                        <p style={{ opacity: 0.6, maxWidth: '400px', margin: '0 auto' }}>
                            Our AI is visualizing the future of your estate in {jurisdiction || 'Global'}...
                        </p>
                        <button
                            onClick={onComplete}
                            style={{
                                marginTop: '2rem',
                                background: 'transparent',
                                border: '1px solid rgba(255,255,255,0.2)',
                                color: 'rgba(255,255,255,0.6)',
                                padding: '0.5rem 1rem',
                                borderRadius: '20px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                margin: '2rem auto 0'
                            }}
                        >
                            <SkipForward size={16} /> Skip
                        </button>
                    </motion.div>
                )}

                {status === 'playing' && videoUrl && (
                    <motion.div
                        key="playing"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        style={{ width: '100%', height: '100%', position: 'relative' }}
                    >
                        <video
                            ref={videoRef}
                            src={videoUrl}
                            autoPlay
                            onEnded={handleVideoEnd}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <button
                            onClick={onComplete}
                            style={{
                                position: 'absolute',
                                bottom: '40px',
                                right: '40px',
                                background: 'rgba(0,0,0,0.5)',
                                border: '1px solid rgba(255,255,255,0.2)',
                                color: 'white',
                                padding: '0.8rem 1.5rem',
                                borderRadius: '30px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                backdropFilter: 'blur(10px)'
                            }}
                        >
                            Continue to Builder <SkipForward size={16} />
                        </button>
                    </motion.div>
                )}

                {status === 'completed' && (
                    <motion.div
                        key="completed"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        style={{ textAlign: 'center' }}
                    >
                        <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: '#cfb53b' }}>Your Future Awaits</h2>
                        <button
                            onClick={onComplete}
                            style={{
                                background: '#cfb53b',
                                color: '#000',
                                border: 'none',
                                padding: '1rem 2.5rem',
                                borderRadius: '30px',
                                fontSize: '1.2rem',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}
                        >
                            Start Building <Play size={20} fill="black" />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {error && (
                <div style={{
                    position: 'absolute',
                    bottom: '20px',
                    color: 'red',
                    background: 'rgba(0,0,0,0.8)',
                    padding: '0.5rem 1rem',
                    borderRadius: '4px'
                }}>
                    {error}
                </div>
            )}
        </motion.div>
    );
}
