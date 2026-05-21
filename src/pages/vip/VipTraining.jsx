/**
 * VipTraining Page
 * 
 * Training module viewer for VIP certification program.
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Check,
  Clock,
  Loader2,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { API } from '../../config';

const GOLD = '#cfb53b';

export default function VipTraining() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modules, setModules] = useState([]);
  const [selectedModule, setSelectedModule] = useState(null);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    loadModules();
  }, []);

  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const loadModules = async () => {
    try {
      const response = await fetch(`${API.VIP}/training/modules`, {
        credentials: 'include',
        headers: getHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to load training modules');
      }

      const data = await response.json();
      setModules(data.modules || []);
    } catch (err) {
      console.error('Failed to load modules:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadModuleContent = async (moduleId) => {
    try {
      const response = await fetch(`${API.VIP}/training/modules/${moduleId}`, {
        credentials: 'include',
        headers: getHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to load module content');
      }

      const data = await response.json();
      setSelectedModule(data);
    } catch (err) {
      console.error('Failed to load module:', err);
      setError(err.message);
    }
  };

  const completeModule = async () => {
    if (!selectedModule || completing) return;

    setCompleting(true);
    try {
      const response = await fetch(`${API.VIP}/training/complete`, {
        method: 'POST',
        credentials: 'include',
        headers: getHeaders(),
        body: JSON.stringify({ moduleId: selectedModule.id })
      });

      if (!response.ok) {
        throw new Error('Failed to mark module complete');
      }

      const data = await response.json();
      
      // Update local state
      setModules(prev => prev.map(m => 
        m.id === selectedModule.id 
          ? { ...m, completed: true, completedAt: new Date().toISOString() }
          : m
      ));
      setSelectedModule(prev => ({ ...prev, completed: true }));

      // Check if training complete
      if (data.trainingComplete) {
        setTimeout(() => {
          navigate('/vip', { state: { message: 'Training complete! You can now take the exam.' } });
        }, 1500);
      }
    } catch (err) {
      console.error('Failed to complete module:', err);
      setError(err.message);
    } finally {
      setCompleting(false);
    }
  };

  const completedCount = modules.filter(m => m.completed).length;
  const progress = modules.length > 0 ? Math.round((completedCount / modules.length) * 100) : 0;

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.loadingCenter}>
          <Loader2 size={32} style={styles.spinner} />
          <p style={styles.loadingText}>Loading training modules...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Header */}
        <header style={styles.header}>
          <button onClick={() => navigate('/vip')} style={styles.backButton}>
            <ChevronLeft size={20} />
            Back to VIP
          </button>
          <div style={styles.headerContent}>
            <BookOpen size={28} color={GOLD} />
            <div>
              <h1 style={styles.title}>VIP Training</h1>
              <p style={styles.subtitle}>
                {completedCount} of {modules.length} modules completed ({progress}%)
              </p>
            </div>
          </div>
        </header>

        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} />
            <span>{error}</span>
            <button onClick={() => setError(null)} style={styles.dismissButton}>×</button>
          </div>
        )}

        {/* Progress Bar */}
        <div style={styles.progressSection}>
          <div style={styles.progressBar}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5 }}
              style={styles.progressFill}
            />
          </div>
        </div>

        <div style={styles.layout}>
          {/* Module List */}
          <aside style={styles.sidebar}>
            <h3 style={styles.sidebarTitle}>Modules</h3>
            <div style={styles.moduleList}>
              {modules.map((module, index) => (
                <button
                  key={module.id}
                  onClick={() => loadModuleContent(module.id)}
                  style={{
                    ...styles.moduleItem,
                    background: selectedModule?.id === module.id 
                      ? 'rgba(207, 181, 59, 0.12)' 
                      : 'transparent',
                    borderColor: selectedModule?.id === module.id 
                      ? 'rgba(207, 181, 59, 0.3)' 
                      : 'transparent',
                  }}
                >
                  <div style={styles.moduleItemNumber}>
                    {module.completed ? (
                      <Check size={14} color="#22c55e" />
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </div>
                  <div style={styles.moduleItemContent}>
                    <div style={styles.moduleItemTitle}>{module.title}</div>
                    <div style={styles.moduleItemMeta}>
                      <Clock size={12} />
                      <span>{module.estimatedMinutes} min</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </aside>

          {/* Module Content */}
          <main style={styles.main}>
            <AnimatePresence mode="wait">
              {selectedModule ? (
                <motion.div
                  key={selectedModule.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  style={styles.moduleContent}
                >
                  <div style={styles.moduleHeader}>
                    <h2 style={styles.moduleTitle}>{selectedModule.title}</h2>
                    {selectedModule.completed && (
                      <div style={styles.completedBadge}>
                        <CheckCircle size={16} />
                        <span>Completed</span>
                      </div>
                    )}
                  </div>
                  <p style={styles.moduleDescription}>{selectedModule.description}</p>

                  {selectedModule.content?.sections?.map((section, idx) => (
                    <div key={idx} style={styles.section}>
                      <h3 style={styles.sectionTitle}>{section.title}</h3>
                      <div style={styles.sectionBody}>
                        {section.body.split('\n').map((para, pIdx) => (
                          para.trim() && <p key={pIdx} style={styles.paragraph}>{para}</p>
                        ))}
                      </div>
                    </div>
                  ))}

                  {!selectedModule.completed && (
                    <button
                      onClick={completeModule}
                      disabled={completing}
                      style={styles.completeButton}
                    >
                      {completing ? (
                        <>
                          <Loader2 size={18} style={styles.buttonSpinner} />
                          Marking complete...
                        </>
                      ) : (
                        <>
                          <Check size={18} />
                          Mark as Complete
                        </>
                      )}
                    </button>
                  )}

                  {/* Navigation */}
                  <div style={styles.navigation}>
                    {modules.findIndex(m => m.id === selectedModule.id) > 0 && (
                      <button
                        onClick={() => {
                          const idx = modules.findIndex(m => m.id === selectedModule.id);
                          loadModuleContent(modules[idx - 1].id);
                        }}
                        style={styles.navButton}
                      >
                        <ChevronLeft size={18} />
                        Previous
                      </button>
                    )}
                    {modules.findIndex(m => m.id === selectedModule.id) < modules.length - 1 && (
                      <button
                        onClick={() => {
                          const idx = modules.findIndex(m => m.id === selectedModule.id);
                          loadModuleContent(modules[idx + 1].id);
                        }}
                        style={{ ...styles.navButton, marginLeft: 'auto' }}
                      >
                        Next
                        <ChevronRight size={18} />
                      </button>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={styles.emptyState}
                >
                  <BookOpen size={48} color="var(--color-text-subtle)" />
                  <h3 style={styles.emptyTitle}>Select a Module</h3>
                  <p style={styles.emptyText}>
                    Choose a training module from the sidebar to begin learning.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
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
    maxWidth: '1100px',
    margin: '0 auto',
  },
  header: {
    marginBottom: '1.5rem',
  },
  backButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    background: 'transparent',
    border: 'none',
    color: 'var(--color-text-muted)',
    fontSize: '0.9rem',
    cursor: 'pointer',
    marginBottom: '12px',
    padding: '8px 0',
  },
  headerContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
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
  progressSection: {
    marginBottom: '1.5rem',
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
  layout: {
    display: 'grid',
    gridTemplateColumns: '280px 1fr',
    gap: '24px',
  },
  sidebar: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    padding: '16px',
    height: 'fit-content',
    position: 'sticky',
    top: '20px',
  },
  sidebarTitle: {
    margin: '0 0 12px',
    fontSize: '0.9rem',
    fontWeight: 600,
    opacity: 0.7,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  moduleList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  moduleItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    padding: '12px',
    borderRadius: '10px',
    border: '1px solid transparent',
    background: 'transparent',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    width: '100%',
  },
  moduleItemNumber: {
    width: '24px',
    height: '24px',
    borderRadius: '6px',
    background: 'var(--color-surface)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.8rem',
    fontWeight: 600,
    flexShrink: 0,
    color: 'var(--color-text-muted)',
  },
  moduleItemContent: {
    flex: 1,
    minWidth: 0,
  },
  moduleItemTitle: {
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--color-text)',
    marginBottom: '4px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  moduleItemMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.75rem',
    opacity: 0.6,
    color: 'var(--color-text)',
  },
  main: {
    minHeight: '500px',
  },
  moduleContent: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    padding: '24px',
  },
  moduleHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '16px',
    flexWrap: 'wrap',
    gap: '12px',
  },
  moduleTitle: {
    margin: 0,
    fontSize: '1.4rem',
    fontWeight: 600,
  },
  completedBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 12px',
    borderRadius: '999px',
    background: 'rgba(34, 197, 94, 0.12)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    color: '#22c55e',
    fontSize: '0.85rem',
    fontWeight: 500,
  },
  moduleDescription: {
    margin: '0 0 24px',
    opacity: 0.75,
    lineHeight: 1.6,
  },
  section: {
    marginBottom: '24px',
    paddingBottom: '24px',
    borderBottom: '1px solid var(--color-border)',
  },
  sectionTitle: {
    margin: '0 0 12px',
    fontSize: '1.1rem',
    fontWeight: 600,
    color: GOLD,
  },
  sectionBody: {},
  paragraph: {
    margin: '0 0 12px',
    opacity: 0.85,
    lineHeight: 1.7,
  },
  completeButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    width: '100%',
    padding: '14px',
    borderRadius: '12px',
    background: `linear-gradient(135deg, ${GOLD}, #e0c84a)`,
    border: 'none',
    color: '#0a0a0a',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: '24px',
  },
  buttonSpinner: {
    animation: 'spin 1s linear infinite',
  },
  navigation: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: '24px',
    paddingTop: '24px',
    borderTop: '1px solid var(--color-border)',
  },
  navButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 16px',
    borderRadius: '10px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '400px',
    textAlign: 'center',
    padding: '40px',
  },
  emptyTitle: {
    margin: '16px 0 8px',
    fontSize: '1.2rem',
    fontWeight: 600,
  },
  emptyText: {
    margin: 0,
    opacity: 0.6,
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    background: 'rgba(239, 68, 68, 0.12)',
    border: '1px solid rgba(239, 68, 68, 0.25)',
    borderRadius: '12px',
    marginBottom: '16px',
    color: '#ef4444',
  },
  dismissButton: {
    marginLeft: 'auto',
    background: 'none',
    border: 'none',
    color: '#ef4444',
    fontSize: '1.2rem',
    cursor: 'pointer',
    padding: '0 4px',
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
};

// Add media query for mobile
const mediaStyles = `
  @media (max-width: 768px) {
    .vip-training-layout {
      grid-template-columns: 1fr !important;
    }
  }
`;

// Inject media styles
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.textContent = mediaStyles;
  document.head.appendChild(styleSheet);
}
