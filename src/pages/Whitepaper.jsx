import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Points, PointMaterial, Float } from '@react-three/drei';
import * as random from 'maath/random/dist/maath-random.esm';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import whitepaperContent from '../../docs/dataroom/overview.md?raw';

// --- 3D Background Component ---
function Stars(props) {
    const ref = useRef();
    const [sphere] = useState(() => random.inSphere(new Float32Array(5000), { radius: 1.5 }));

    useFrame((state, delta) => {
        ref.current.rotation.x -= delta / 10;
        ref.current.rotation.y -= delta / 15;
    });

    return (
        <group rotation={[0, 0, Math.PI / 4]}>
            <Points ref={ref} positions={sphere} stride={3} frustumCulled={false} {...props}>
                <PointMaterial
                    transparent
                    color="#d4af37"
                    size={0.002}
                    sizeAttenuation={true}
                    depthWrite={false}
                />
            </Points>
        </group>
    );
}

function Background() {
    return (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0, background: '#050505' }}>
            <Canvas camera={{ position: [0, 0, 1] }}>
                <Stars />
            </Canvas>
        </div>
    );
}

// --- Main Component ---
export default function Whitepaper() {
    return (
        <div style={{ position: 'relative', minHeight: '100vh', color: '#e5e5e5' }}>
            <Background />

            <div style={{
                position: 'relative',
                zIndex: 1,
                maxWidth: '800px',
                margin: '0 auto',
                padding: 'clamp(20px, 5vw, 60px) clamp(20px, 5vw, 40px)',
            }}>
                <header style={{
                    marginBottom: '60px',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '20px'
                }}>
                    <Link to="/" style={{
                        color: '#d4af37',
                        textDecoration: 'none',
                        fontSize: '14px',
                        textTransform: 'uppercase',
                        letterSpacing: '2px',
                        border: '1px solid rgba(212, 175, 55, 0.3)',
                        padding: '8px 16px',
                        borderRadius: '20px',
                        background: 'rgba(0,0,0,0.5)',
                        backdropFilter: 'blur(4px)'
                    }}>
                        ← Return Home
                    </Link>
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        style={{
                            fontSize: 'clamp(32px, 8vw, 64px)',
                            fontFamily: "'Playfair Display', serif",
                            margin: 0,
                            background: 'linear-gradient(135deg, #fff 0%, #d4af37 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                        }}
                    >
                        Whitepaper
                    </motion.h1>
                </header>

                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                    style={{
                        background: 'rgba(10, 10, 10, 0.7)',
                        backdropFilter: 'blur(10px)',
                        borderRadius: '20px',
                        padding: 'clamp(20px, 5vw, 60px)',
                        border: '1px solid rgba(212, 175, 55, 0.1)',
                        boxShadow: '0 20px 50px rgba(0,0,0,0.5)'
                    }}
                >
                    <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                            h1: ({ node, ...props }) => <h1 style={styles.h1} {...props} />,
                            h2: ({ node, ...props }) => <h2 style={styles.h2} {...props} />,
                            h3: ({ node, ...props }) => <h3 style={styles.h3} {...props} />,
                            p: ({ node, ...props }) => <p style={styles.p} {...props} />,
                            ul: ({ node, ...props }) => <ul style={styles.ul} {...props} />,
                            ol: ({ node, ...props }) => <ol style={styles.ol} {...props} />,
                            li: ({ node, ...props }) => <li style={styles.li} {...props} />,
                            blockquote: ({ node, ...props }) => <blockquote style={styles.blockquote} {...props} />,
                            code: ({ node, inline, ...props }) => inline
                                ? <code style={styles.inlineCode} {...props} />
                                : <code style={styles.codeBlock} {...props} />,
                            a: ({ node, ...props }) => <a style={styles.link} {...props} />,
                            hr: ({ node, ...props }) => <hr style={styles.hr} {...props} />,
                            table: ({ node, ...props }) => <div style={{ overflowX: 'auto' }}><table style={styles.table} {...props} /></div>,
                            th: ({ node, ...props }) => <th style={styles.th} {...props} />,
                            td: ({ node, ...props }) => <td style={styles.td} {...props} />,
                        }}
                    >
                        {whitepaperContent}
                    </ReactMarkdown>
                </motion.div>

                <footer style={{ marginTop: '60px', textAlign: 'center', color: '#666', fontSize: '14px' }}>
                    <p>© {new Date().getFullYear()} HEIR Protocol. All rights reserved.</p>
                </footer>
            </div>
        </div>
    );
}

const styles = {
    h1: {
        fontSize: 'clamp(24px, 5vw, 42px)',
        color: 'var(--color-text)',
        fontFamily: "'Playfair Display', serif",
        marginTop: '40px',
        marginBottom: '20px',
        borderBottom: '1px solid rgba(212, 175, 55, 0.3)',
        paddingBottom: '10px'
    },
    h2: {
        fontSize: 'clamp(20px, 4vw, 32px)',
        color: '#d4af37',
        fontFamily: "'Playfair Display', serif",
        marginTop: '40px',
        marginBottom: '20px'
    },
    h3: {
        fontSize: 'clamp(18px, 3.5vw, 24px)',
        color: 'var(--color-text)',
        marginTop: '30px',
        marginBottom: '15px'
    },
    p: {
        fontSize: 'clamp(16px, 3vw, 18px)',
        lineHeight: '1.8',
        marginBottom: '20px',
        color: '#ccc'
    },
    ul: {
        paddingLeft: '20px',
        marginBottom: '20px'
    },
    ol: {
        paddingLeft: '20px',
        marginBottom: '20px'
    },
    li: {
        fontSize: 'clamp(16px, 3vw, 18px)',
        lineHeight: '1.8',
        marginBottom: '10px',
        color: '#ccc'
    },
    blockquote: {
        borderLeft: '4px solid #d4af37',
        paddingLeft: '20px',
        marginLeft: 0,
        fontStyle: 'italic',
        color: '#999',
        background: 'rgba(212, 175, 55, 0.05)',
        padding: '20px',
        borderRadius: '0 8px 8px 0'
    },
    inlineCode: {
        background: 'var(--color-surface)',
        padding: '2px 6px',
        borderRadius: '4px',
        fontSize: '0.9em',
        color: '#d4af37',
        fontFamily: 'monospace'
    },
    codeBlock: {
        display: 'block',
        background: 'var(--color-bg)',
        padding: '20px',
        borderRadius: '8px',
        overflowX: 'auto',
        fontFamily: 'monospace',
        fontSize: '14px',
        lineHeight: '1.5',
        color: '#e5e5e5',
        marginBottom: '20px',
        border: '1px solid var(--color-border)'
    },
    link: {
        color: '#d4af37',
        textDecoration: 'none',
        borderBottom: '1px solid rgba(212, 175, 55, 0.3)',
        transition: 'all 0.2s'
    },
    hr: {
        border: 'none',
        height: '1px',
        background: 'var(--color-surface)',
        margin: '40px 0'
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse',
        marginBottom: '20px',
        fontSize: '16px'
    },
    th: {
        textAlign: 'left',
        padding: '12px',
        borderBottom: '1px solid rgba(212, 175, 55, 0.3)',
        color: '#d4af37'
    },
    td: {
        padding: '12px',
        borderBottom: '1px solid var(--color-border)',
        color: '#ccc'
    }
};
