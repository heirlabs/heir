import React from 'react';
import { motion } from 'framer-motion';

const ContactSection = () => {
    return (
        <section className="contact-section" style={{ height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
            <motion.div
                className="cta-container"
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                viewport={{ once: true }}
                style={{
                    textAlign: 'center',
                    maxWidth: '600px',
                    padding: '3rem'
                }}
            >
                <h2 style={{
                    fontSize: '3rem',
                    marginBottom: '1rem',
                    fontFamily: 'var(--font-serif)'
                }}>
                    Ready to Secure Your Legacy?
                </h2>
                <p style={{
                    fontSize: '1.2rem',
                    marginBottom: '3rem',
                    opacity: 0.8,
                    lineHeight: '1.6'
                }}>
                    Start your digital inheritance journey with our blockchain-powered platform.
                </p>
                <motion.a
                    href="https://t.me/inheritanced"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="get-started-btn"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    style={{
                        display: 'inline-block',
                        background: 'linear-gradient(135deg, var(--color-accent), #f4d03f)',
                        color: '#000',
                        padding: '1.2rem 3rem',
                        fontSize: '1.1rem',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: '2px',
                        textDecoration: 'none',
                        borderRadius: '50px',
                        boxShadow: '0 10px 40px rgba(212, 175, 55, 0.4)',
                        transition: 'all 0.3s ease',
                        border: '2px solid var(--color-accent)'
                    }}
                >
                    Login
                </motion.a>
            </motion.div>
        </section>
    );
};

export default ContactSection;
