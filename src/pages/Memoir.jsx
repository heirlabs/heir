import React, { useEffect, useState, useCallback } from 'react';
import { Sparkles, Shield, Activity, Edit3, Mic, Image, Users, BookOpen, Brain, Wand2, Book } from 'lucide-react';
import { API } from '../config';
import { CsrfService } from '../services/csrf';
import DailyPrompt from '../components/memoir/DailyPrompt';
import JournalEntry from '../components/memoir/JournalEntry';
import QuestionnaireWizard from '../components/memoir/QuestionnaireWizard';
import MemoirChat from '../components/memoir/MemoirChat';
import PersonalityInsights from '../components/memoir/PersonalityInsights';
import NameAgentModal from '../components/memoir/NameAgentModal';
import MediaUpload from '../components/memoir/MediaUpload';
import MemoirCredits from '../components/memoir/MemoirCredits';
import FamilyTreeBuilder from '../components/memoir/FamilyTreeBuilder';
import FamilyTreeView from '../components/memoir/FamilyTreeView';
import RecipeCollector from '../components/memoir/RecipeCollector';
import RecipeGallery from '../components/memoir/RecipeGallery';
import InviteFamily from '../components/memoir/InviteFamily';
import OnboardingWizard from '../components/memoir/OnboardingWizard';
import TimeCapsule from '../components/memoir/TimeCapsule';
import BookTab from '../components/memoir/BookTab';
import BackToDashboard from '../components/common/BackToDashboard';
import { useNavigate } from 'react-router-dom';

const Memoir = ({ onBackToDashboard }) => {
  const navigate = useNavigate();
  const [agent, setAgent] = useState(null);
  const [status, setStatus] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [showNameModal, setShowNameModal] = useState(false);
  const [agentName, setAgentName] = useState(null);
  const [mediaItems, setMediaItems] = useState([]);
  const [voiceStatus, setVoiceStatus] = useState(null);
  const [familyCount, setFamilyCount] = useState(0);
  const [activeTab, setActiveTab] = useState('memories');

  const tabs = [
    { id: 'memories', label: 'Memories', icon: <Wand2 size={16} /> },
    { id: 'family', label: 'Family Tree', icon: <Users size={16} /> },
    { id: 'recipes', label: 'Recipes', icon: <BookOpen size={16} /> },
    { id: 'voice', label: 'Voice & AI', icon: <Mic size={16} /> },
    { id: 'insights', label: 'Insights', icon: <Brain size={16} /> },
    { id: 'book', label: 'My Book', icon: <Book size={16} /> },
  ];

  const loadAgent = useCallback(async () => {
    try {
      const response = await fetch(`${API.URL}/api/memoir/agent`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (response.ok) {
        setAgent(data);
        // Check if setup is needed
        if (data.needsSetup) {
          setShowNameModal(true);
        } else if (data.character?.name) {
          setAgentName(data.character.name);
        }
      }
    } catch (error) {
      console.error('Failed to load Memoir agent:', error);
    }
  }, []);

  const loadStatus = useCallback(async () => {
    try {
      const response = await fetch(`${API.URL}/api/memoir/agent/status`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (response.ok) {
        setStatus(data);
      }
    } catch (error) {
      console.error('Failed to load Memoir status:', error);
    }
  }, []);

  const loadMedia = useCallback(async () => {
    try {
      const response = await fetch(`${API.URL}/api/memoir/media`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (response.ok) {
        setMediaItems(data.media || []);
      }
    } catch (error) {
      console.error('Failed to load Memoir media:', error);
    }
  }, []);

  const loadVoiceStatus = useCallback(async () => {
    try {
      const response = await fetch(`${API.URL}/api/memoir/voice/status`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (response.ok) {
        setVoiceStatus(data.status);
      }
    } catch (error) {
      console.error('Failed to load Memoir voice status:', error);
    }
  }, []);

  const loadFamilyTreeCount = useCallback(async () => {
    try {
      const response = await fetch(`${API.URL}/api/memoir/family-tree`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (response.ok) {
        setFamilyCount(data.members?.length || 0);
      }
    } catch (error) {
      console.error('Failed to load family tree:', error);
    }
  }, []);

  useEffect(() => {
    // Initialize CSRF token first, then load data
    const init = async () => {
      try {
        await CsrfService.initialize();
      } catch (err) {
        console.error('CSRF initialization failed:', err);
      }
      loadAgent();
      loadStatus();
      loadMedia();
      loadVoiceStatus();
      loadFamilyTreeCount();
    };
    init();
  }, [loadAgent, loadStatus, loadMedia, loadVoiceStatus, loadFamilyTreeCount]);

  const handleNameComplete = (name) => {
    setAgentName(name);
    setShowNameModal(false);
    // Reload agent to get full character data
    loadAgent();
  };

  const handleEditName = () => {
    setShowNameModal(true);
  };

  return (
    <div style={styles.page}>
      {showNameModal && (
        <NameAgentModal
          onComplete={handleNameComplete}
          onClose={() => agentName && setShowNameModal(false)}
        />
      )}

      <BackToDashboard 
        onBackToDashboard={onBackToDashboard} 
        fallbackNavigate={navigate}
        section="memoir"
        style={{ margin: '1rem 0' }}
      />

      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <Sparkles size={28} />
          <div>
            <h1 style={styles.title}>Memoir</h1>
            <p style={styles.subtitle}>
              Build a living legacy through daily reflections and guided conversations.
            </p>
          </div>
        </div>
        {agentName && (
          <div style={styles.agentCard}>
            <div style={styles.agentNameRow}>
              <p style={styles.agentName}>{agentName}</p>
              <button
                type="button"
                onClick={handleEditName}
                style={styles.editButton}
                title="Edit name"
              >
                <Edit3 size={14} />
              </button>
            </div>
            <span style={styles.agentTag}>
              {agent?.mode === 'demo' ? 'Demo Mode' : 'Active'}
            </span>
          </div>
        )}
      </header>

      <OnboardingWizard
        agentName={agentName}
        status={status}
        voiceStatus={voiceStatus}
        familyCount={familyCount}
      />

      <nav style={styles.tabBar}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            style={{
              ...styles.tabButton,
              ...(activeTab === tab.id ? styles.tabButtonActive : {}),
            }}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>

      <section style={styles.statusRow}>
        <div style={styles.statusCard}>
          <Shield size={18} />
          <div>
            <p style={styles.statusLabel}>Journal Entries</p>
            <h3 style={styles.statusValue}>{status?.journalCount ?? '--'}</h3>
          </div>
        </div>
        <div style={styles.statusCard}>
          <Activity size={18} />
          <div>
            <p style={styles.statusLabel}>Questionnaire Progress</p>
            <h3 style={styles.statusValue}>{status?.questionnaireCompletion ?? '--'}%</h3>
          </div>
        </div>
      </section>

      {activeTab === 'memories' && (
        <section style={styles.grid}>
          <div style={styles.column}>
            <DailyPrompt onPromptChange={setPrompt} />
            <JournalEntry prompt={prompt} onSaved={loadStatus} />
            <QuestionnaireWizard />
          </div>
          <div style={styles.column}>
            <MediaUpload
              onUploaded={(item) => setMediaItems((prev) => [item, ...prev])}
            />
            <div style={styles.mediaCard}>
              <div style={styles.mediaHeader}>
                <Image size={16} />
                <div>
                  <p style={styles.mediaTitle}>Memories</p>
                  <p style={styles.mediaSubtitle}>
                    {mediaItems.length} uploaded
                  </p>
                </div>
              </div>
              <div style={styles.mediaList}>
                {mediaItems.slice(0, 4).map((item) => (
                  <div key={item._id} style={styles.mediaRow}>
                    <span>{item.originalFilename || item.mediaType}</span>
                    <span style={styles.mediaRowHint}>
                      {item.inference?.description || 'Uploaded'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'family' && (
        <section style={styles.grid}>
          <div style={styles.column}>
            <FamilyTreeBuilder onSaved={loadStatus} />
            <InviteFamily />
          </div>
          <div style={styles.column}>
            <FamilyTreeView />
          </div>
        </section>
      )}

      {activeTab === 'recipes' && (
        <section style={styles.grid}>
          <div style={styles.column}>
            <RecipeCollector />
          </div>
          <div style={styles.column}>
            <RecipeGallery />
          </div>
        </section>
      )}

      {activeTab === 'voice' && (
        <section style={styles.grid}>
          <div style={styles.column}>
            <MemoirChat agentName={agentName} />
            <MemoirCredits />
            <TimeCapsule />
          </div>
          <div style={styles.column}>
            <div style={styles.mediaCard}>
              <div style={styles.mediaHeader}>
                <Mic size={16} />
                <div>
                  <p style={styles.mediaTitle}>Voice Clone</p>
                  <p style={styles.mediaSubtitle}>
                    {voiceStatus?.hasVoice
                      ? `${voiceStatus.samplesCount} samples · ${Math.round(
                          voiceStatus.totalDuration
                        )}s`
                      : 'No voice profile yet'}
                  </p>
                </div>
              </div>
              <span style={styles.mediaBadge}>
                {voiceStatus?.isReady ? 'Ready' : 'Collecting'}
              </span>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'insights' && (
        <section style={styles.grid}>
          <div style={styles.column}>
            <PersonalityInsights />
          </div>
          <div style={styles.column}>
            <div style={styles.mediaCard}>
              <div style={styles.mediaHeader}>
                <Sparkles size={16} />
                <div>
                  <p style={styles.mediaTitle}>Legacy Progress</p>
                  <p style={styles.mediaSubtitle}>Keep building your story</p>
                </div>
              </div>
              <div style={styles.progressRow}>
                <span>Journal entries</span>
                <span>{status?.journalCount ?? 0}</span>
              </div>
              <div style={styles.progressRow}>
                <span>Questionnaire completion</span>
                <span>{status?.questionnaireCompletion ?? 0}%</span>
              </div>
              <div style={styles.progressRow}>
                <span>Media memories</span>
                <span>{mediaItems.length}</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'book' && <BookTab />}
    </div>
  );
};

const styles = {
  page: {
    padding: '2rem',
    background: 'var(--color-bg)',
    minHeight: '100vh',
    color: 'var(--color-text)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1.5rem',
    flexWrap: 'wrap',
    marginBottom: '2rem',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  title: {
    margin: 0,
  },
  subtitle: {
    margin: 0,
    opacity: 0.75,
  },
  agentCard: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '0.8rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
  },
  agentNameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  agentName: {
    margin: 0,
    fontWeight: 600,
  },
  editButton: {
    background: 'transparent',
    border: 'none',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    padding: '0.2rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '4px',
    transition: 'color 0.2s',
  },
  agentTag: {
    fontSize: '0.75rem',
    color: '#cfb53b',
  },
  statusRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1rem',
    marginBottom: '2rem',
  },
  statusCard: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '1rem',
    display: 'flex',
    gap: '0.75rem',
    alignItems: 'center',
  },
  statusLabel: {
    margin: 0,
    fontSize: '0.85rem',
    opacity: 0.75,
  },
  statusValue: {
    margin: 0,
    fontSize: '1.4rem',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '1.5rem',
  },
  tabBar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.75rem',
    marginBottom: '1.5rem',
  },
  tabButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.6rem 1rem',
    borderRadius: '999px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    fontSize: '0.85rem',
    transition: 'all 0.2s ease',
  },
  tabButtonActive: {
    background: 'rgba(207,181,59,0.15)',
    borderColor: 'rgba(207,181,59,0.35)',
    color: '#cfb53b',
  },
  column: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  mediaCard: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  mediaHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    justifyContent: 'space-between',
  },
  mediaTitle: {
    margin: 0,
    fontWeight: 600,
  },
  mediaSubtitle: {
    margin: 0,
    fontSize: '0.8rem',
    opacity: 0.7,
  },
  mediaBadge: {
    alignSelf: 'flex-start',
    padding: '0.2rem 0.6rem',
    borderRadius: '999px',
    background: 'rgba(207,181,59,0.15)',
    color: '#cfb53b',
    fontSize: '0.75rem',
  },
  mediaList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  mediaRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.15rem',
    fontSize: '0.85rem',
  },
  mediaRowHint: {
    fontSize: '0.75rem',
    opacity: 0.6,
  },
  progressRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.85rem',
    opacity: 0.8,
  },
};

export default Memoir;
