/**
 * VipHome Page
 * 
 * Main VIP Professional certification dashboard showing progress,
 * training status, and access to VIP features.
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  ClipboardCheck,
  FileText,
  MessageSquare,
  Shield,
  ChevronRight,
  Check,
  Lock,
  Loader2,
  AlertCircle,
  Calendar,
  BarChart2
} from 'lucide-react';
import { API } from '../../config';
import InviteClient from '../../components/memoir/InviteClient';

const GOLD = '#cfb53b';

export default function VipHome() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [vipData, setVipData] = useState(null);

  useEffect(() => {
    loadVipStatus();
  }, []);

  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const loadVipStatus = async () => {
    try {
      const response = await fetch(`${API.VIP}/me`, {
        credentials: 'include',
        headers: getHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to load VIP status');
      }

      const data = await response.json();
      setVipData(data);
    } catch (err) {
      console.error('Failed to load VIP data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.loadingCenter}>
          <Loader2 size={32} style={styles.spinner} />
          <p style={styles.loadingText}>Loading VIP Dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.page}>
        <div style={styles.errorCard}>
          <AlertCircle size={32} color="#ef4444" />
          <p style={styles.errorText}>{error}</p>
          <button onClick={loadVipStatus} style={styles.retryButton}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const cert = vipData?.certification;
  const isActive = cert?.isActive;
  const trainingProgress = cert?.trainingProgress || 0;
  const examPassed = cert?.examPassed || false;
  const termsAccepted = cert?.termsAccepted || false;

  // Calculate overall progress
  const getOverallProgress = () => {
    let steps = 0;
    if (trainingProgress === 100) steps++;
    if (examPassed) steps++;
    if (termsAccepted) steps++;
    if (isActive) steps++;
    return Math.round((steps / 4) * 100);
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Header */}
        <header style={styles.header}>
          <div style={styles.headerContent}>
            <div style={styles.headerIcon}>
              <Award size={28} color={GOLD} />
            </div>
            <div>
              <h1 style={styles.title}>VIP Professional Program</h1>
              <p style={styles.subtitle}>
                Become a Verified Inheritance Professional
              </p>
            </div>
          </div>
          {isActive && (
            <div style={styles.activeBadge}>
              <Shield size={16} />
              <span>Active VIP</span>
            </div>
          )}
        </header>

        {/* Status Banner */}
        {!isActive && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            style={styles.statusBanner}
          >
            <div style={styles.progressInfo}>
              <span style={styles.progressLabel}>Certification Progress</span>
              <span style={styles.progressValue}>{getOverallProgress()}%</span>
            </div>
            <div style={styles.progressBar}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${getOverallProgress()}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                style={styles.progressFill}
              />
            </div>
          </motion.div>
        )}

        {/* Active VIP Stats */}
        {isActive && cert?.stats && (
          <div style={styles.statsGrid}>
            <StatCard
              icon={<MessageSquare size={20} />}
              label="Copilot Sessions"
              value={cert.stats.copilotSessionCount || 0}
            />
            <StatCard
              icon={<Calendar size={20} />}
              label="Expires"
              value={cert.expiresAt ? new Date(cert.expiresAt).toLocaleDateString() : 'N/A'}
            />
            <StatCard
              icon={<Award size={20} />}
              label="Certificate ID"
              value={cert.certificateId ? `...${cert.certificateId.slice(-8)}` : 'N/A'}
            />
          </div>
        )}

        {/* Steps Grid */}
        <div style={styles.stepsGrid}>
          {/* Step 1: Training */}
          <StepCard
            number={1}
            title="Complete Training"
            description="Learn how to effectively use the VIP Copilot and understand your responsibilities."
            icon={<BookOpen size={24} />}
            completed={trainingProgress === 100}
            progress={trainingProgress}
            action={() => navigate('/vip/training')}
            actionLabel={trainingProgress === 100 ? 'Review Training' : 'Start Training'}
            unlocked={true}
          />

          {/* Step 2: Exam */}
          <StepCard
            number={2}
            title="Pass Certification Exam"
            description="Demonstrate your understanding of VIP responsibilities and compliance requirements."
            icon={<ClipboardCheck size={24} />}
            completed={examPassed}
            action={() => navigate('/vip/exam')}
            actionLabel={examPassed ? 'View Results' : 'Take Exam'}
            unlocked={trainingProgress === 100}
            info={cert?.remainingExamAttempts !== undefined ? `${cert.remainingExamAttempts} attempts remaining` : null}
          />

          {/* Step 3: Terms */}
          <StepCard
            number={3}
            title="Accept VIP Terms"
            description="Review and accept the VIP Professional terms and conditions."
            icon={<FileText size={24} />}
            completed={termsAccepted}
            action={() => navigate('/vip/terms')}
            actionLabel={termsAccepted ? 'View Terms' : 'Review Terms'}
            unlocked={examPassed}
          />

          {/* Step 4: Certified */}
          <StepCard
            number={4}
            title="VIP Certification"
            description="Your VIP badge will be displayed on your profile and you'll gain access to the Copilot."
            icon={<Award size={24} />}
            completed={isActive}
            isFinal={true}
            unlocked={termsAccepted && examPassed}
          />
        </div>

        {/* Copilot Access */}
        {isActive && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            style={styles.copilotCard}
          >
            <div style={styles.copilotHeader}>
              <MessageSquare size={28} color={GOLD} />
              <div>
                <h3 style={styles.copilotTitle}>VIP Copilot</h3>
                <p style={styles.copilotSubtitle}>AI-powered decision support for client work</p>
              </div>
            </div>
            <p style={styles.copilotDescription}>
              Access the VIP Copilot to help with document drafting, research, and client workflow automation.
              All outputs require your professional review before client delivery.
            </p>
            <button
              onClick={() => navigate('/vip/copilot')}
              style={styles.copilotButton}
            >
              Launch Copilot
              <ChevronRight size={18} />
            </button>
          </motion.div>
        )}

        {isActive && (
          <div style={{ marginBottom: '2rem' }}>
            <InviteClient />
          </div>
        )}

        {/* Help Section */}
        <div style={styles.helpSection}>
          <h3 style={styles.helpTitle}>What is a VIP Professional?</h3>
          <p style={styles.helpText}>
            Verified Inheritance Professionals (VIPs) are licensed professionals who have completed our 
            certification program. VIPs gain access to AI-powered tools to efficiently serve clients 
            while maintaining full professional responsibility for all advice and documents.
          </p>
          <div style={styles.helpFeatures}>
            <div style={styles.helpFeature}>
              <Check size={16} color="#22c55e" />
              <span>AI-powered document drafting</span>
            </div>
            <div style={styles.helpFeature}>
              <Check size={16} color="#22c55e" />
              <span>Research and analysis assistance</span>
            </div>
            <div style={styles.helpFeature}>
              <Check size={16} color="#22c55e" />
              <span>VIP badge on your profile</span>
            </div>
            <div style={styles.helpFeature}>
              <Check size={16} color="#22c55e" />
              <span>Priority support</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <div style={styles.statCard}>
      <div style={styles.statIcon}>{icon}</div>
      <div style={styles.statLabel}>{label}</div>
      <div style={styles.statValue}>{value}</div>
    </div>
  );
}

function StepCard({ number, title, description, icon, completed, progress, action, actionLabel, unlocked, isFinal, info }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: number * 0.1 }}
      style={{
        ...styles.stepCard,
        opacity: unlocked ? 1 : 0.5,
        borderColor: completed ? 'rgba(34, 197, 94, 0.3)' : 'var(--color-border)',
        background: completed ? 'rgba(34, 197, 94, 0.05)' : 'var(--color-surface)',
      }}
    >
      <div style={styles.stepHeader}>
        <div style={{
          ...styles.stepNumber,
          background: completed ? 'rgba(34, 197, 94, 0.15)' : 'rgba(207, 181, 59, 0.1)',
          color: completed ? '#22c55e' : GOLD,
        }}>
          {completed ? <Check size={16} /> : number}
        </div>
        <div style={{
          ...styles.stepIconWrapper,
          color: completed ? '#22c55e' : GOLD,
        }}>
          {icon}
        </div>
      </div>
      <h3 style={styles.stepTitle}>{title}</h3>
      <p style={styles.stepDescription}>{description}</p>
      
      {progress !== undefined && !completed && (
        <div style={styles.stepProgress}>
          <div style={styles.stepProgressBar}>
            <div style={{ ...styles.stepProgressFill, width: `${progress}%` }} />
          </div>
          <span style={styles.stepProgressText}>{progress}%</span>
        </div>
      )}
      
      {info && (
        <p style={styles.stepInfo}>{info}</p>
      )}
      
      {action && unlocked && !isFinal && (
        <button onClick={action} style={styles.stepButton}>
          {!unlocked && <Lock size={14} style={{ marginRight: 6 }} />}
          {actionLabel}
          <ChevronRight size={16} />
        </button>
      )}
      
      {!unlocked && !completed && (
        <div style={styles.lockedMessage}>
          <Lock size={14} />
          <span>Complete previous steps first</span>
        </div>
      )}
    </motion.div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    color: 'var(--color-text)',
    padding: 'clamp(1rem, 4vw, 2rem)',
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
  },
  container: {
    maxWidth: '900px',
    margin: '0 auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2rem',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  headerContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  headerIcon: {
    width: '56px',
    height: '56px',
    borderRadius: '16px',
    background: 'rgba(207, 181, 59, 0.12)',
    border: '1px solid rgba(207, 181, 59, 0.25)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    margin: 0,
    fontSize: 'clamp(1.4rem, 4vw, 1.8rem)',
    fontWeight: 700,
  },
  subtitle: {
    margin: '4px 0 0',
    opacity: 0.7,
    fontSize: '0.95rem',
  },
  activeBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 16px',
    borderRadius: '999px',
    background: 'rgba(34, 197, 94, 0.12)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    color: '#22c55e',
    fontSize: '0.9rem',
    fontWeight: 600,
  },
  statusBanner: {
    background: 'rgba(207, 181, 59, 0.08)',
    border: '1px solid rgba(207, 181, 59, 0.2)',
    borderRadius: '16px',
    padding: '20px',
    marginBottom: '2rem',
  },
  progressInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '10px',
  },
  progressLabel: {
    opacity: 0.8,
    fontSize: '0.9rem',
  },
  progressValue: {
    color: GOLD,
    fontWeight: 600,
  },
  progressBar: {
    height: '8px',
    background: 'var(--color-surface)',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    background: `linear-gradient(90deg, ${GOLD}, #e0c84a)`,
    borderRadius: '4px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '12px',
    marginBottom: '2rem',
  },
  statCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '14px',
    padding: '16px',
    textAlign: 'center',
  },
  statIcon: {
    color: GOLD,
    marginBottom: '8px',
    display: 'flex',
    justifyContent: 'center',
  },
  statLabel: {
    fontSize: '0.8rem',
    opacity: 0.7,
    marginBottom: '4px',
  },
  statValue: {
    fontSize: '1.1rem',
    fontWeight: 600,
  },
  stepsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '16px',
    marginBottom: '2rem',
  },
  stepCard: {
    border: '1px solid var(--color-border)',
    borderRadius: '18px',
    padding: '20px',
    transition: 'all 0.2s ease',
  },
  stepHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  stepNumber: {
    width: '28px',
    height: '28px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.85rem',
    fontWeight: 700,
  },
  stepIconWrapper: {
    opacity: 0.8,
  },
  stepTitle: {
    margin: '0 0 8px',
    fontSize: '1.05rem',
    fontWeight: 600,
  },
  stepDescription: {
    margin: '0 0 12px',
    fontSize: '0.9rem',
    opacity: 0.75,
    lineHeight: 1.5,
  },
  stepProgress: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '12px',
  },
  stepProgressBar: {
    flex: 1,
    height: '4px',
    background: 'var(--color-surface)',
    borderRadius: '2px',
  },
  stepProgressFill: {
    height: '100%',
    background: GOLD,
    borderRadius: '2px',
    transition: 'width 0.3s ease',
  },
  stepProgressText: {
    fontSize: '0.8rem',
    opacity: 0.7,
    minWidth: '35px',
  },
  stepInfo: {
    margin: '0 0 12px',
    fontSize: '0.8rem',
    opacity: 0.6,
  },
  stepButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    width: '100%',
    padding: '12px',
    borderRadius: '12px',
    background: 'rgba(207, 181, 59, 0.12)',
    border: '1px solid rgba(207, 181, 59, 0.25)',
    color: GOLD,
    fontSize: '0.9rem',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  lockedMessage: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    opacity: 0.5,
    fontSize: '0.85rem',
    marginTop: '8px',
  },
  copilotCard: {
    background: 'rgba(207, 181, 59, 0.06)',
    border: '1px solid rgba(207, 181, 59, 0.2)',
    borderRadius: '20px',
    padding: '24px',
    marginBottom: '2rem',
  },
  copilotHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    marginBottom: '12px',
  },
  copilotTitle: {
    margin: 0,
    fontSize: '1.2rem',
    fontWeight: 600,
  },
  copilotSubtitle: {
    margin: '4px 0 0',
    fontSize: '0.9rem',
    opacity: 0.7,
  },
  copilotDescription: {
    margin: '0 0 16px',
    opacity: 0.8,
    lineHeight: 1.6,
  },
  copilotButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '14px 24px',
    borderRadius: '14px',
    background: `linear-gradient(135deg, ${GOLD}, #e0c84a)`,
    border: 'none',
    color: '#0a0a0a',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'transform 0.2s ease',
  },
  helpSection: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '18px',
    padding: '24px',
  },
  helpTitle: {
    margin: '0 0 12px',
    fontSize: '1.1rem',
    fontWeight: 600,
  },
  helpText: {
    margin: '0 0 16px',
    opacity: 0.75,
    lineHeight: 1.6,
  },
  helpFeatures: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '10px',
  },
  helpFeature: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '0.9rem',
    opacity: 0.85,
  },
  loadingCenter: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
  },
  spinner: {
    color: GOLD,
    animation: 'spin 1s linear infinite',
    marginBottom: '16px',
  },
  loadingText: {
    opacity: 0.7,
  },
  errorCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
    gap: '16px',
  },
  errorText: {
    color: '#ef4444',
  },
  retryButton: {
    padding: '12px 24px',
    borderRadius: '12px',
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#ef4444',
    cursor: 'pointer',
  },
};
