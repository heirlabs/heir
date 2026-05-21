import React, { useState, useRef } from 'react';
import { BookOpen, Camera, Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { API } from '../../../config';
import { CsrfService } from '../../../services/csrf';
import EstateImportPanel from '../EstateImportPanel';

// ── Shared Styles ─────────────────────────────────────────────────
const s = {
  title: { fontSize: '1.6rem', fontWeight: 700, margin: '0 0 0.5rem', lineHeight: 1.3 },
  subtitle: { fontSize: '0.95rem', color: 'rgba(235,235,245,0.60)', margin: '0 0 2rem', lineHeight: 1.5 },
  card: {
    background: 'rgba(120,120,128,0.15)',
    borderRadius: 14,
    padding: '1.25rem',
    border: '1px solid rgba(84,84,88,0.35)'
  },
  input: {
    width: '100%',
    background: 'rgba(120,120,128,0.15)',
    border: '1px solid rgba(84,84,88,0.5)',
    borderRadius: 10,
    padding: '0.75rem 1rem',
    color: '#fff',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box'
  },
  textarea: {
    width: '100%',
    background: 'rgba(120,120,128,0.15)',
    border: '1px solid rgba(84,84,88,0.5)',
    borderRadius: 10,
    padding: '0.75rem 1rem',
    color: '#fff',
    fontSize: '0.95rem',
    outline: 'none',
    resize: 'vertical',
    minHeight: 120,
    lineHeight: 1.6,
    fontFamily: 'inherit',
    boxSizing: 'border-box'
  },
  label: { display: 'block', fontSize: '0.85rem', color: 'rgba(235,235,245,0.60)', marginBottom: '0.4rem' },
  fieldGroup: { display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' },
  goldButton: {
    background: 'linear-gradient(135deg, #b29345, #cfb53b)',
    border: 'none',
    color: '#000',
    padding: '0.75rem 2rem',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: 600,
    width: '100%',
    marginTop: '1rem'
  },
  secondaryButton: {
    background: 'rgba(120,120,128,0.20)',
    border: '1px solid rgba(84,84,88,0.5)',
    color: '#fff',
    padding: '0.6rem 1rem',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem'
  },
  hint: { fontSize: '0.8rem', color: 'rgba(235,235,245,0.35)', marginTop: '0.4rem' },
  divider: { height: 1, background: 'rgba(84,84,88,0.35)', margin: '1.5rem 0' },
  toggleBtn: {
    background: 'rgba(120,120,128,0.18)', border: '1px solid rgba(84,84,88,0.4)',
    color: 'rgba(235,235,245,0.7)', padding: '0.55rem 0.85rem', borderRadius: 10,
    cursor: 'pointer', fontSize: '0.85rem', flex: 1
  },
  toggleBtnActive: {
    background: 'rgba(207,181,59,0.18)', border: '1px solid rgba(207,181,59,0.45)', color: '#cfb53b'
  },
  aiNotice: {
    fontSize: '0.85rem', color: '#fcd34d', background: 'rgba(252,211,77,0.08)',
    border: '1px solid rgba(252,211,77,0.25)', padding: '0.6rem 0.75rem', borderRadius: 8,
    margin: '0 0 0.75rem'
  },
  coverFrame: {
    width: '100%', aspectRatio: '8.5 / 11', maxHeight: 420,
    background: '#1a1a1a', borderRadius: 12, overflow: 'hidden',
    border: '1px solid rgba(84,84,88,0.35)', marginBottom: '1rem'
  },
  adjustBox: {
    marginTop: '1rem', padding: '1rem', background: 'rgba(120,120,128,0.08)',
    borderRadius: 12, border: '1px solid rgba(84,84,88,0.25)'
  },
  removeBtn: {
    background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.35)',
    color: '#fecaca', padding: '0.55rem 0.9rem', borderRadius: 10, cursor: 'pointer', fontSize: '0.85rem'
  }
};

// ── WELCOME STEP ──────────────────────────────────────────────────
export const WelcomeStep = ({ step, goNext }) => (
  <div style={{ textAlign: 'center' }}>
    <div style={{ fontSize: 64, marginBottom: '1.5rem' }}>
      <BookOpen size={64} color="#cfb53b" />
    </div>
    <h1 style={{ ...s.title, fontSize: '2rem' }}>{step.title}</h1>
    <p style={{ ...s.subtitle, maxWidth: 480, margin: '0 auto 2.5rem' }}>{step.subtitle}</p>
    <button type="button" onClick={goNext} style={s.goldButton}>
      Tell Your Story
    </button>
    <p style={{ ...s.hint, marginTop: '1.5rem' }}>
      Takes about 30-45 minutes. You can save and come back anytime.
    </p>
  </div>
);

// ── PERSONAL INFO STEP ────────────────────────────────────────────
export const PersonalInfoStep = ({ step, session, updateNestedSession }) => {
  const info = session?.personalInfo || {};

  return (
    <div>
      <h2 style={s.title}>{step.title}</h2>
      <p style={s.subtitle}>{step.subtitle}</p>
      <div style={s.fieldGroup}>
        {step.fields?.map(field => (
          <div key={field.key}>
            <label style={s.label}>{field.label}{field.required && ' *'}</label>
            <input
              type={field.type === 'date' ? 'date' : 'text'}
              style={s.input}
              value={info[field.key] || ''}
              onChange={e => updateNestedSession(`personalInfo.${field.key}`, e.target.value)}
              placeholder={field.label}
            />
          </div>
        ))}
      </div>

      {/* Relationship branching */}
      <div style={s.divider} />
      <p style={s.label}>A few quick questions to personalize your book:</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.75rem' }}>
        {[
          { key: 'hasPartner', label: 'Do you have a spouse or partner?' },
          { key: 'hasChildren', label: 'Do you have children?' },
          { key: 'hasGrandchildren', label: 'Do you have grandchildren?' }
        ].map(q => (
          <div key={q.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', ...s.card }}>
            <span style={{ fontSize: '0.9rem' }}>{q.label}</span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {[true, false].map(val => (
                <button
                  key={String(val)}
                  type="button"
                  onClick={() => updateNestedSession(q.key, val)}
                  style={{
                    padding: '0.35rem 0.9rem',
                    borderRadius: 6,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    background: session?.[q.key] === val ? 'rgba(207,181,59,0.25)' : 'rgba(120,120,128,0.2)',
                    color: session?.[q.key] === val ? '#cfb53b' : 'rgba(235,235,245,0.60)'
                  }}
                >
                  {val ? 'Yes' : 'No'}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ── COVER MEDIA STEP (upload or AI generated) ──────────────────────
export const CoverMediaStep = ({ step, session, updateSession, updateNestedSession }) => {
  const fileInputRef = useRef(null);
  const [mode, setMode] = useState('upload');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [aiPrompt, setAiPrompt] = useState(session?.personalInfo?.coverPhotoAiPrompt || '');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState(null);
  const coverPhotoUrl = session?.personalInfo?.coverPhotoUrl;
  const focalX = session?.personalInfo?.coverPhotoFocalX ?? 0.5;
  const focalY = session?.personalInfo?.coverPhotoFocalY ?? 0.5;
  const fitMode = session?.personalInfo?.coverPhotoFitMode || 'cover';
  const aiOptIn = session?.privacyAck?.aiImageryOptIn;

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Photo must be under 10MB. Please choose a smaller file.');
      return;
    }
    setUploading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append('photo', file);
    formData.append('target', 'coverPhoto');
    const headers = await CsrfService.getHeaders().catch(() => ({}));
    delete headers['Content-Type'];

    const response = await fetch(`${API.MEMOIR_BOOK_SESSION}/${session.sessionId}/photo`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: formData
    }).catch(() => null);

    if (response?.ok) {
      const data = await response.json();
      updateSession({
        personalInfo: {
          ...session.personalInfo,
          coverPhotoUrl: data.photo.url,
          coverPhotoIpfsHash: data.photo.ipfsHash,
          coverPhotoSource: 'upload',
          coverPhotoFocalX: 0.5,
          coverPhotoFocalY: 0.5,
          coverPhotoFitMode: 'cover'
        }
      });
    } else {
      const err = response ? await response.json().catch(() => ({})) : {};
      setUploadError(err.error || 'Photo upload failed. Please try again.');
    }
    setUploading(false);
  };

  const handleGenerateAI = async () => {
    if (!aiOptIn) {
      setAiError('Turn on AI imagery in the privacy notice first.');
      return;
    }
    if (!aiPrompt.trim()) {
      setAiError('Describe what you want on your cover.');
      return;
    }
    setAiBusy(true);
    setAiError(null);
    const headers = await CsrfService.getHeaders().catch(() => ({}));
    const response = await fetch(`${API.URL}/api/memoir-book/session/${session.sessionId}/cover/generate-ai`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ prompt: aiPrompt.trim() })
    }).catch(() => null);

    if (response?.ok) {
      const data = await response.json();
      updateSession({
        personalInfo: {
          ...session.personalInfo,
          coverPhotoUrl: data.photo.url,
          coverPhotoIpfsHash: data.photo.ipfsHash,
          coverPhotoSource: 'ai_generated',
          coverPhotoAiPrompt: aiPrompt.trim(),
          coverPhotoFitMode: 'cover'
        }
      });
    } else {
      const err = response ? await response.json().catch(() => ({})) : {};
      setAiError(err.error || 'Could not generate an AI cover right now.');
    }
    setAiBusy(false);
  };

  const handleRemove = () => {
    updateSession({
      personalInfo: {
        ...session.personalInfo,
        coverPhotoUrl: '',
        coverPhotoIpfsHash: '',
        coverPhotoSource: '',
        coverPhotoAiPrompt: ''
      }
    });
  };

  return (
    <div>
      <h2 style={s.title}>{step.title}</h2>
      <p style={s.subtitle}>{step.subtitle}</p>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <button type="button" onClick={() => setMode('upload')}
          style={{ ...s.toggleBtn, ...(mode === 'upload' ? s.toggleBtnActive : {}) }}>
          Upload photo
        </button>
        <button type="button" onClick={() => setMode('ai')}
          style={{ ...s.toggleBtn, ...(mode === 'ai' ? s.toggleBtnActive : {}) }}>
          Generate with AI
        </button>
      </div>

      {coverPhotoUrl && (
        <div style={s.coverFrame}>
          <img
            src={coverPhotoUrl}
            alt="Cover preview"
            style={{
              width: '100%',
              height: '100%',
              objectFit: fitMode,
              objectPosition: `${focalX * 100}% ${focalY * 100}%`,
              borderRadius: 8
            }}
          />
        </div>
      )}

      {mode === 'upload' && (
        <>
          <div
            style={{
              ...s.card,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 200,
              cursor: 'pointer',
              position: 'relative',
              overflow: 'hidden'
            }}
            onClick={() => fileInputRef.current?.click()}
          >
            {!coverPhotoUrl && (
              <>
                <Camera size={32} color="rgba(235,235,245,0.35)" />
                <p style={{ ...s.hint, marginTop: '0.75rem' }}>
                  {uploading ? 'Uploading…' : 'Click to upload (JPEG/PNG, up to 10MB)'}
                </p>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUpload}
              style={{ display: 'none' }}
            />
          </div>
          {uploadError && <p style={{ ...s.hint, color: '#f87171' }}>{uploadError}</p>}
        </>
      )}

      {mode === 'ai' && (
        <div style={{ marginBottom: '1rem' }}>
          {!aiOptIn && (
            <p style={s.aiNotice}>
              AI cover generation is opt-in. Open the privacy notice (shield icon) and enable AI imagery first.
            </p>
          )}
          <label style={s.label}>Describe your cover</label>
          <textarea
            value={aiPrompt}
            onChange={e => setAiPrompt(e.target.value)}
            placeholder="A warm sunset over the family farm, watercolor style, soft golden light"
            rows={4}
            style={{ ...s.textarea, minHeight: 100 }}
          />
          <button
            type="button"
            onClick={handleGenerateAI}
            disabled={aiBusy || !aiOptIn}
            style={{ ...s.goldButton, opacity: (aiBusy || !aiOptIn) ? 0.6 : 1 }}
          >
            {aiBusy ? 'Generating…' : 'Generate cover with AI'}
          </button>
          {aiError && <p style={{ ...s.hint, color: '#f87171' }}>{aiError}</p>}
        </div>
      )}

      {coverPhotoUrl && (
        <div style={s.adjustBox}>
          <label style={s.label}>Fit</label>
          <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.75rem' }}>
            {['cover', 'contain', 'fill'].map(fit => (
              <button key={fit} type="button"
                onClick={() => updateNestedSession('personalInfo.coverPhotoFitMode', fit)}
                style={{ ...s.toggleBtn, ...(fitMode === fit ? s.toggleBtnActive : {}) }}>
                {fit === 'cover' ? 'Crop to fill' : fit === 'contain' ? 'Show all' : 'Stretch'}
              </button>
            ))}
          </div>
          <label style={s.label}>Focal point (horizontal)</label>
          <input type="range" min="0" max="1" step="0.05" value={focalX}
            onChange={e => updateNestedSession('personalInfo.coverPhotoFocalX', parseFloat(e.target.value))}
            style={{ width: '100%', accentColor: '#cfb53b', marginBottom: '0.5rem' }} />
          <label style={s.label}>Focal point (vertical)</label>
          <input type="range" min="0" max="1" step="0.05" value={focalY}
            onChange={e => updateNestedSession('personalInfo.coverPhotoFocalY', parseFloat(e.target.value))}
            style={{ width: '100%', accentColor: '#cfb53b', marginBottom: '0.75rem' }} />
          <button type="button" onClick={handleRemove} style={s.removeBtn}>
            Remove cover image
          </button>
        </div>
      )}
    </div>
  );
};

// Back-compat alias
export const PhotoUploadStep = CoverMediaStep;

// ── DEDICATION / TEXT STEP ────────────────────────────────────────
export const DedicationStep = ({ step, session, updateNestedSession }) => {
  const value = session?.personalInfo?.dedicationText || '';

  return (
    <div>
      <h2 style={s.title}>{step.title}</h2>
      <p style={s.subtitle}>{step.subtitle}</p>
      <textarea
        style={s.textarea}
        value={value}
        onChange={e => updateNestedSession('personalInfo.dedicationText', e.target.value)}
        placeholder={step.placeholder || 'Write your dedication...'}
        rows={6}
      />
      <p style={s.hint}>This will appear at the beginning of your book, before your story begins.</p>
    </div>
  );
};

// ── INTERLUDE STEP ────────────────────────────────────────────────
export const InterludeStep = ({ step, goNext }) => (
  <div style={{ textAlign: 'center', padding: '2rem 0' }}>
    <div style={{
      width: 60, height: 3,
      background: 'linear-gradient(90deg, transparent, #cfb53b, transparent)',
      margin: '0 auto 2rem'
    }} />
    <h2 style={{ ...s.title, color: '#cfb53b' }}>{step.title}</h2>
    <p style={{ ...s.subtitle, maxWidth: 400, margin: '0 auto' }}>{step.message || step.subtitle}</p>
    <button type="button" onClick={goNext} style={{ ...s.goldButton, maxWidth: 200, margin: '2rem auto 0' }}>
      Continue
    </button>
  </div>
);

// ── TIMELINE STEP ─────────────────────────────────────────────────
export const TimelineStep = ({ step, session, updateNestedSession }) => {
  const timeline = session?.personalInfo?.timeline || [];
  const [year, setYear] = useState('');
  const [event, setEvent] = useState('');

  const addEntry = () => {
    if (!year || !event) return;
    const yearNum = parseInt(year);
    if (isNaN(yearNum) || yearNum < 1900 || yearNum > 2100) return;
    const entry = { year: yearNum, event, category: 'milestone' };
    updateNestedSession('personalInfo.timeline', [...timeline, entry]);
    setYear('');
    setEvent('');
  };

  const removeEntry = (idx) => {
    const updated = timeline.filter((_, i) => i !== idx);
    updateNestedSession('personalInfo.timeline', updated);
  };

  return (
    <div>
      <h2 style={s.title}>{step.title}</h2>
      <p style={s.subtitle}>{step.subtitle}</p>

      {/* Existing entries */}
      {timeline.map((entry, i) => (
        <div key={i} style={{ ...s.card, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <div>
            <span style={{ color: '#cfb53b', fontWeight: 600, marginRight: '0.75rem' }}>{entry.year}</span>
            <span>{entry.event}</span>
          </div>
          <button type="button" onClick={() => removeEntry(i)} style={{ background: 'none', border: 'none', color: 'rgba(235,235,245,0.35)', cursor: 'pointer' }}>
            <Trash2 size={16} />
          </button>
        </div>
      ))}

      {/* Add new */}
      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
        <input
          type="number"
          style={{ ...s.input, width: 100, flex: '0 0 100px' }}
          value={year}
          onChange={e => setYear(e.target.value)}
          placeholder="Year"
          min={1900}
          max={2100}
        />
        <input
          style={{ ...s.input, flex: 1 }}
          value={event}
          onChange={e => setEvent(e.target.value)}
          placeholder={step.placeholder || 'What happened?'}
          onKeyDown={e => e.key === 'Enter' && addEntry()}
        />
        <button type="button" onClick={addEntry} style={s.secondaryButton}>
          <Plus size={16} /> Add
        </button>
      </div>
      <p style={s.hint}>Add the major milestones of your life — births, graduations, marriages, career changes, moves.</p>
    </div>
  );
};

// ── STORY STEP (reusable for each category) ───────────────────────
export const StoryStep = ({ step, session, updateNestedSession }) => {
  const category = step.category;
  const storyData = session?.stories?.[category] || {};
  const [showSecondary, setShowSecondary] = useState(false);
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const [photoError, setPhotoError] = useState(null);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setPhotoError('Photo must be under 10MB.');
      return;
    }

    setUploading(true);
    setPhotoError(null);

    try {
      const formData = new FormData();
      formData.append('photo', file);
      formData.append('category', category);
      formData.append('position', String((storyData.photos || []).length));

      const headers = await CsrfService.getHeaders().catch(() => ({}));
      delete headers['Content-Type'];

      const response = await fetch(`${API.MEMOIR_BOOK_SESSION}/${session.sessionId}/photo`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        const currentPhotos = storyData.photos || [];
        updateNestedSession(`stories.${category}.photos`, [...currentPhotos, data.photo]);
      } else {
        const err = await response.json().catch(() => ({}));
        setPhotoError(err.error || 'Photo upload failed. Please try again.');
      }
    } catch {
      setPhotoError('Network error uploading photo. Please try again.');
    }
    setUploading(false);
  };

  return (
    <div>
      <h2 style={s.title}>{step.title}</h2>
      <p style={s.subtitle}>{step.subtitle}</p>

      {/* Primary prompt */}
      <p style={{ fontSize: '0.9rem', color: 'rgba(235,235,245,0.75)', marginBottom: '0.75rem', lineHeight: 1.5 }}>
        {step.primary}
      </p>
      <textarea
        style={{ ...s.textarea, minHeight: 160 }}
        value={storyData.primaryText || ''}
        onChange={e => updateNestedSession(`stories.${category}.primaryText`, e.target.value)}
        placeholder="Write as much or as little as you'd like. Most people write 2-3 paragraphs."
      />

      {/* Secondary prompts (expandable) */}
      {step.secondary?.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setShowSecondary(!showSecondary)}
            style={{ ...s.secondaryButton, marginTop: '1rem' }}
          >
            {showSecondary ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            {showSecondary ? 'Hide' : 'Show'} additional prompts ({step.secondary.length})
          </button>

          {showSecondary && (
            <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {step.secondary.map((prompt, i) => {
                const spData = storyData.secondaryPrompts || [];
                const existing = spData.find(sp => sp.prompt === prompt.prompt);
                return (
                  <div key={i}>
                    <label style={s.label}>{prompt.prompt}</label>
                    <textarea
                      style={{ ...s.textarea, minHeight: 80 }}
                      value={existing?.answer || ''}
                      onChange={e => {
                        const updated = [...spData];
                        const idx = updated.findIndex(sp => sp.prompt === prompt.prompt);
                        if (idx >= 0) {
                          updated[idx] = { ...updated[idx], answer: e.target.value };
                        } else {
                          updated.push({ prompt: prompt.prompt, answer: e.target.value });
                        }
                        updateNestedSession(`stories.${category}.secondaryPrompts`, updated);
                      }}
                      placeholder="Optional — adds more depth to your book"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Photo upload */}
      {step.photoSlots > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <p style={s.label}>Photos ({(storyData.photos || []).length}/{step.photoSlots})</p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {(storyData.photos || []).map((photo, i) => (
              <div key={i} style={{ width: 100, height: 100, borderRadius: 8, overflow: 'hidden', position: 'relative' }}>
                <img src={photo.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            ))}
            {(storyData.photos || []).length < step.photoSlots && (
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  width: 100, height: 100, borderRadius: 8,
                  border: '2px dashed rgba(84,84,88,0.5)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                {uploading ? (
                  <div style={{ width: 20, height: 20, border: '2px solid rgba(207,181,59,0.2)', borderTop: '2px solid #cfb53b', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                ) : (
                  <Camera size={24} color="rgba(235,235,245,0.35)" />
                )}
              </div>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
          {photoError && <p style={{ color: '#f87171', fontSize: '0.8rem', marginTop: '0.5rem' }}>{photoError}</p>}
        </div>
      )}
    </div>
  );
};

// ── LETTER STEP ───────────────────────────────────────────────────
export const LetterStep = ({ step, session, updateNestedSession }) => {
  const recipient = step.recipient;
  const letterData = session?.letters?.[recipient] || {};

  // Auto-set included flag when user starts typing
  const handleChange = (text) => {
    updateNestedSession(`letters.${recipient}`, {
      included: text.length > 0,
      text
    });
  };

  return (
    <div>
      <h2 style={s.title}>{step.title}</h2>
      <p style={s.subtitle}>{step.subtitle}</p>

      <p style={{ fontSize: '1.1rem', fontStyle: 'italic', color: '#cfb53b', margin: '0 0 1rem' }}>
        {step.primary}
      </p>

      <textarea
        style={{ ...s.textarea, minHeight: 200 }}
        value={letterData.text || ''}
        onChange={e => handleChange(e.target.value)}
        placeholder={step.placeholder}
      />

      <p style={s.hint}>
        Take your time with this. These words will be treasured forever.
      </p>
    </div>
  );
};

// ── BRANCH STEP (Yes/No gate) ─────────────────────────────────────
export const BranchStep = ({ step, session, updateSession, goNext }) => {
  const branchKey = step.branchKey;
  const currentValue = session?.[branchKey];

  const handleChoice = (value) => {
    updateSession({ [branchKey]: value });
    // Auto-advance after a brief delay
    setTimeout(goNext, 300);
  };

  return (
    <div style={{ textAlign: 'center', padding: '2rem 0' }}>
      <h2 style={s.title}>{step.title}</h2>
      <p style={{ ...s.subtitle, maxWidth: 480, margin: '0 auto 2rem' }}>{step.message || step.subtitle}</p>

      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <button
          type="button"
          onClick={() => handleChoice(true)}
          style={{
            ...s.card,
            cursor: 'pointer',
            padding: '1.25rem 2rem',
            border: currentValue === true ? '2px solid #cfb53b' : '1px solid rgba(84,84,88,0.35)',
            background: currentValue === true ? 'rgba(207,181,59,0.1)' : 'rgba(120,120,128,0.15)',
            textAlign: 'center',
            minWidth: 120
          }}
        >
          <span style={{ fontSize: '1.1rem', fontWeight: 600 }}>Yes, include this</span>
        </button>
        <button
          type="button"
          onClick={() => handleChoice(false)}
          style={{
            ...s.card,
            cursor: 'pointer',
            padding: '1.25rem 2rem',
            border: currentValue === false ? '2px solid rgba(235,235,245,0.4)' : '1px solid rgba(84,84,88,0.35)',
            textAlign: 'center',
            minWidth: 120
          }}
        >
          <span style={{ fontSize: '1.1rem', fontWeight: 600 }}>Skip this section</span>
        </button>
      </div>
    </div>
  );
};

// ── FINAL WISHES STEP ─────────────────────────────────────────────
export const FinalWishesStep = ({ step, session, updateNestedSession }) => {
  const wishes = session?.finalWishes || {};

  const renderField = (field) => {
    const value = wishes[field.key] || '';

    if (field.type === 'select') {
      return (
        <select
          style={s.input}
          value={value}
          onChange={e => updateNestedSession(`finalWishes.${field.key}`, e.target.value)}
        >
          <option value="">Select...</option>
          {field.options.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      );
    }

    if (field.type === 'textarea') {
      return (
        <textarea
          style={{ ...s.textarea, minHeight: 80 }}
          value={value}
          onChange={e => updateNestedSession(`finalWishes.${field.key}`, e.target.value)}
          placeholder={field.label}
        />
      );
    }

    if (field.type === 'tags') {
      const items = Array.isArray(wishes[field.key]) ? wishes[field.key] : [];
      return (
        <TagInput
          items={items}
          onChange={val => updateNestedSession(`finalWishes.${field.key}`, val)}
          placeholder={`Add ${field.label.toLowerCase()}...`}
        />
      );
    }

    return (
      <input
        type="text"
        style={s.input}
        value={value}
        onChange={e => updateNestedSession(`finalWishes.${field.key}`, e.target.value)}
        placeholder={field.label}
      />
    );
  };

  return (
    <div>
      <h2 style={s.title}>{step.title}</h2>
      <p style={s.subtitle}>{step.subtitle}</p>

      {step.sections?.map((section, si) => (
        <div key={si} style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1rem', color: '#cfb53b', margin: '0 0 1rem' }}>{section.title}</h3>
          <div style={s.fieldGroup}>
            {section.fields.map(field => (
              <div key={field.key}>
                <label style={s.label}>{field.label}</label>
                {renderField(field)}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

// ── ESTATE STEP ───────────────────────────────────────────────────
export const EstateStep = ({ step, session, updateNestedSession }) => {
  const estate = session?.estate || {};
  const [expandedSection, setExpandedSection] = useState(0);

  const renderField = (field) => {
    const value = estate[field.key];

    if (field.type === 'boolean') {
      return (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {[true, false].map(val => (
            <button
              key={String(val)}
              type="button"
              onClick={() => updateNestedSession(`estate.${field.key}`, val)}
              style={{
                padding: '0.35rem 0.9rem', borderRadius: 6, border: 'none', cursor: 'pointer',
                background: value === val ? 'rgba(207,181,59,0.25)' : 'rgba(120,120,128,0.2)',
                color: value === val ? '#cfb53b' : 'rgba(235,235,245,0.60)', fontSize: '0.85rem'
              }}
            >
              {val ? 'Yes' : 'No'}
            </button>
          ))}
        </div>
      );
    }

    if (field.type === 'textarea') {
      return (
        <textarea
          style={{ ...s.textarea, minHeight: 80 }}
          value={value || ''}
          onChange={e => updateNestedSession(`estate.${field.key}`, e.target.value)}
          placeholder={field.label}
        />
      );
    }

    if (field.type === 'array') {
      return (
        <ArrayFieldInput
          items={Array.isArray(value) ? value : []}
          itemFields={field.itemFields}
          onChange={val => updateNestedSession(`estate.${field.key}`, val)}
        />
      );
    }

    return (
      <input
        type="text"
        style={s.input}
        value={value || ''}
        onChange={e => updateNestedSession(`estate.${field.key}`, e.target.value)}
        placeholder={field.label}
      />
    );
  };

  const handleImported = (result) => {
    if (result?.session?.estate) {
      updateNestedSession('estate', result.session.estate);
    }
  };

  return (
    <div>
      <h2 style={s.title}>{step.title}</h2>
      <p style={s.subtitle}>{step.subtitle}</p>

      <EstateImportPanel session={session} onImported={handleImported} />

      {step.sections?.map((section, si) => (
        <div key={si} style={{ marginBottom: '0.75rem' }}>
          <button
            type="button"
            onClick={() => setExpandedSection(expandedSection === si ? -1 : si)}
            style={{
              ...s.card,
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              cursor: 'pointer',
              border: expandedSection === si ? '1px solid rgba(207,181,59,0.35)' : '1px solid rgba(84,84,88,0.35)'
            }}
          >
            <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{section.title}</span>
            {expandedSection === si ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {expandedSection === si && (
            <div style={{ padding: '1rem 0.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {section.fields.map(field => (
                <div key={field.key}>
                  <label style={s.label}>{field.label}</label>
                  {renderField(field)}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}

      <p style={s.hint}>
        This information helps your family find what they need. It will be printed in a private section of your book.
      </p>
    </div>
  );
};

// ── REFLECTIONS STEP ──────────────────────────────────────────────
export const ReflectionsStep = ({ step, session, updateNestedSession }) => {
  const reflections = session?.reflections || {};

  return (
    <div>
      <h2 style={s.title}>{step.title}</h2>
      <p style={s.subtitle}>{step.subtitle}</p>

      {step.sections?.map((section, i) => (
        <div key={i} style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1rem', color: '#cfb53b', margin: '0 0 0.5rem' }}>{section.title}</h3>
          <p style={{ fontSize: '0.85rem', color: 'rgba(235,235,245,0.55)', margin: '0 0 0.75rem', lineHeight: 1.5, whiteSpace: 'pre-line' }}>
            {section.prompt}
          </p>
          <textarea
            style={{ ...s.textarea, minHeight: 140 }}
            value={reflections[section.key] || ''}
            onChange={e => updateNestedSession(`reflections.${section.key}`, e.target.value)}
            placeholder={section.placeholder}
          />
        </div>
      ))}
    </div>
  );
};

// ── COVER CUSTOMIZATION STEP ──────────────────────────────────────
export const CoverCustomizationStep = ({ step, session, updateNestedSession }) => {
  const design = session?.coverDesign || {};

  return (
    <div>
      <h2 style={s.title}>{step.title}</h2>
      <p style={s.subtitle}>{step.subtitle}</p>

      {/* Color theme */}
      <label style={s.label}>Color Theme</label>
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {step.colorThemes?.map(theme => (
          <button
            key={theme.id}
            type="button"
            onClick={() => updateNestedSession('coverDesign.colorTheme', theme.id)}
            style={{
              width: 64, height: 64, borderRadius: 12, cursor: 'pointer',
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              border: design.colorTheme === theme.id ? '3px solid #fff' : '2px solid transparent',
              display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: '0.3rem'
            }}
          >
            <span style={{ fontSize: '0.65rem', color: theme.text, fontWeight: 600 }}>{theme.label}</span>
          </button>
        ))}
      </div>

      {/* Title */}
      <div style={{ marginBottom: '1rem' }}>
        <label style={s.label}>Book Title</label>
        <input
          type="text"
          style={s.input}
          value={design.titleText || ''}
          onChange={e => updateNestedSession('coverDesign.titleText', e.target.value)}
          placeholder="My Life, My Legacy"
        />
      </div>

      {/* Subtitle */}
      <div style={{ marginBottom: '1rem' }}>
        <label style={s.label}>Subtitle</label>
        <input
          type="text"
          style={s.input}
          value={design.subtitleText || ''}
          onChange={e => updateNestedSession('coverDesign.subtitleText', e.target.value)}
          placeholder="A Memoir & Estate Preparation Guide"
        />
      </div>

      {/* Author name */}
      <div style={{ marginBottom: '1.5rem' }}>
        <label style={s.label}>Author Name (as it appears on the cover)</label>
        <input
          type="text"
          style={s.input}
          value={design.authorDisplayName || ''}
          onChange={e => updateNestedSession('coverDesign.authorDisplayName', e.target.value)}
          placeholder={session?.personalInfo?.fullName || 'Your name'}
        />
      </div>

      {/* Preview */}
      <div style={{
        background: `linear-gradient(135deg, ${(step.colorThemes?.find(t => t.id === design.colorTheme) || step.colorThemes?.[0])?.primary || '#cfb53b'}, ${(step.colorThemes?.find(t => t.id === design.colorTheme) || step.colorThemes?.[0])?.secondary || '#f5e6b8'})`,
        borderRadius: 12,
        padding: '2rem',
        textAlign: 'center',
        minHeight: 200,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center'
      }}>
        <p style={{ fontSize: '0.75rem', margin: '0 0 0.5rem', opacity: 0.7, color: (step.colorThemes?.find(t => t.id === design.colorTheme))?.text || '#2c2c2c' }}>
          {design.subtitleText || 'A Memoir & Estate Preparation Guide'}
        </p>
        <h3 style={{
          fontSize: '1.6rem', fontWeight: 700, margin: '0 0 1rem',
          color: (step.colorThemes?.find(t => t.id === design.colorTheme))?.text || '#2c2c2c'
        }}>
          {design.titleText || 'My Life, My Legacy'}
        </h3>
        <p style={{
          fontSize: '0.9rem', margin: 0,
          color: (step.colorThemes?.find(t => t.id === design.colorTheme))?.text || '#2c2c2c'
        }}>
          {design.authorDisplayName || session?.personalInfo?.fullName || 'Your Name'}
        </p>
      </div>
    </div>
  );
};

// ── BOOK PREVIEW STEP ─────────────────────────────────────────────
export const BookPreviewStep = ({ step, session }) => {
  const design = session?.coverDesign || {};
  const info = session?.personalInfo || {};

  return (
    <div style={{ textAlign: 'center' }}>
      <h2 style={s.title}>{step.title}</h2>
      <p style={s.subtitle}>{step.subtitle}</p>

      {/* Simple 3D book mockup */}
      <div style={{
        perspective: 1000,
        display: 'flex',
        justifyContent: 'center',
        margin: '2rem 0'
      }}>
        <div style={{
          width: 220, height: 300,
          transformStyle: 'preserve-3d',
          transform: 'rotateY(-15deg)',
          position: 'relative'
        }}>
          {/* Front cover */}
          <div style={{
            width: '100%', height: '100%',
            background: `linear-gradient(135deg, ${getThemeColor(design.colorTheme, 'primary')}, ${getThemeColor(design.colorTheme, 'secondary')})`,
            borderRadius: '2px 12px 12px 2px',
            boxShadow: '8px 8px 20px rgba(0,0,0,0.4)',
            display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
            padding: '1.5rem', textAlign: 'center', position: 'relative', overflow: 'hidden'
          }}>
            {info.coverPhotoUrl && (
              <img src={info.coverPhotoUrl} alt="" style={{
                position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
                objectFit: 'cover', opacity: 0.15
              }} />
            )}
            <p style={{ fontSize: '0.55rem', margin: '0 0 0.3rem', opacity: 0.7, position: 'relative', color: getThemeColor(design.colorTheme, 'text') }}>
              {design.subtitleText || 'A Memoir & Estate Preparation Guide'}
            </p>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 0.5rem', position: 'relative', color: getThemeColor(design.colorTheme, 'text') }}>
              {design.titleText || 'My Life, My Legacy'}
            </h3>
            <p style={{ fontSize: '0.7rem', margin: 0, position: 'relative', color: getThemeColor(design.colorTheme, 'text') }}>
              {design.authorDisplayName || info.fullName || ''}
            </p>
          </div>
          {/* Spine */}
          <div style={{
            position: 'absolute', top: 0, left: -14,
            width: 14, height: '100%',
            background: getThemeColor(design.colorTheme, 'primary'),
            transformOrigin: 'right center',
            transform: 'rotateY(-90deg)',
            borderRadius: '12px 0 0 12px'
          }} />
        </div>
      </div>

      <p style={{ fontSize: '0.85rem', color: 'rgba(235,235,245,0.5)' }}>
        Your personalized book will be printed in full color on premium paper.
      </p>
    </div>
  );
};

// ── CHECKOUT STEP ─────────────────────────────────────────────────
export const CheckoutStep = ({ step, session, updateSession, updateNestedSession }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const options = session?.productOptions || {};
  const address = session?.shippingAddress || {};
  const copies = Array.isArray(options.copies) && options.copies.length > 0
    ? options.copies
    : (() => {
        const arr = [];
        const softQ = options.softcoverQuantity || (options.bookType === 'softcover' ? (options.quantity || 1) : 0);
        const hardQ = options.hardcoverQuantity || (options.bookType === 'hardcover' ? (options.quantity || 1) : 0);
        for (let i = 0; i < softQ; i++) arr.push({ bookType: 'softcover', personalization: {} });
        for (let i = 0; i < hardQ; i++) arr.push({ bookType: 'hardcover', personalization: {} });
        if (arr.length === 0) arr.push({ bookType: options.bookType || 'softcover', personalization: {} });
        return arr;
      })();

  const softCount = copies.filter(c => c.bookType === 'softcover').length;
  const hardCount = copies.filter(c => c.bookType === 'hardcover').length;
  const total = copies.length;
  const softUnit = total > 1 ? 2999 : 3999;
  const hardUnit = total > 1 ? 4499 : 5999;
  const shipping = { MAIL: 599, PRIORITY_MAIL: 899, GROUND: 899, EXPEDITED: 1499, EXPRESS: 2499 };
  const shippingCost = shipping[options.shippingLevel || 'MAIL'] || 599;
  const subtotal = (softCount * softUnit) + (hardCount * hardUnit);

  const writeCopies = (next) => {
    updateNestedSession('productOptions.copies', next);
    updateNestedSession('productOptions.softcoverQuantity', next.filter(c => c.bookType === 'softcover').length);
    updateNestedSession('productOptions.hardcoverQuantity', next.filter(c => c.bookType === 'hardcover').length);
    updateNestedSession('productOptions.quantity', next.length);
  };

  const setBookTypeForCopy = (idx, bookType) => {
    const next = copies.map((c, i) => i === idx ? { ...c, bookType } : c);
    writeCopies(next);
  };
  const setPersonalization = (idx, field, value) => {
    const next = copies.map((c, i) => i === idx ? { ...c, personalization: { ...(c.personalization || {}), [field]: value } } : c);
    writeCopies(next);
  };
  const addCopy = (bookType = 'softcover') => {
    if (copies.length >= 25) return;
    writeCopies([...copies, { bookType, personalization: {} }]);
  };
  const removeCopy = (idx) => {
    if (copies.length <= 1) return;
    writeCopies(copies.filter((_, i) => i !== idx));
  };

  const handleCheckout = async () => {
    const validationErrors = [];
    if (!session?.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(session.email)) {
      validationErrors.push('Valid email required');
    }
    if (!address.name) validationErrors.push('Recipient name required');
    if (!address.street1) validationErrors.push('Street address required');
    if (!address.city) validationErrors.push('City required');
    if (!address.stateProvince) validationErrors.push('State/province required');
    if (!address.postalCode) validationErrors.push('Postal code required');
    if (!address.countryCode) validationErrors.push('Country required');
    if (copies.length === 0) validationErrors.push('At least one book copy required');

    if (validationErrors.length > 0) {
      setError(validationErrors.join('. ') + '.');
      return;
    }

    setLoading(true);
    setError(null);

    const headers = await CsrfService.getHeaders().catch(() => ({}));
    const response = await fetch(`${API.MEMOIR_BOOK_CHECKOUT}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({
        sessionId: session.sessionId,
        email: session.email,
        copies,
        shippingLevel: options.shippingLevel || 'MAIL',
        shippingAddress: address
      })
    });

    if (response.ok) {
      const data = await response.json();
      window.location.href = data.checkoutUrl;
    } else {
      const err = await response.json().catch(() => ({}));
      setError(err.error || 'Failed to create checkout session.');
      setLoading(false);
    }
  };

  const formatMoney = (cents) => `$${(cents / 100).toFixed(2)}`;

  return (
    <div>
      <h2 style={s.title}>{step.title}</h2>
      <p style={s.subtitle}>{step.subtitle}</p>

      <div style={{ marginBottom: '1.5rem' }}>
        <label style={s.label}>Email address</label>
        <input
          type="email"
          style={s.input}
          value={session?.email || ''}
          onChange={e => updateSession({ email: e.target.value })}
          placeholder="you@email.com"
        />
      </div>

      <label style={s.label}>Your order ({total} {total === 1 ? 'copy' : 'copies'})</label>
      <p style={s.hint}>You can mix softcover and hardcover, and personalize each copy individually (great for gifts).</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
        {copies.map((copy, idx) => (
          <div key={idx} style={{ ...s.card, padding: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <strong style={{ fontSize: '0.9rem' }}>Copy #{idx + 1}</strong>
              {copies.length > 1 && (
                <button type="button" onClick={() => removeCopy(idx)} style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '0.8rem' }}>Remove</button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
              {['softcover', 'hardcover'].map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setBookTypeForCopy(idx, t)}
                  style={{
                    flex: 1, padding: '0.45rem 0.6rem', borderRadius: 8, fontSize: '0.85rem',
                    background: copy.bookType === t ? 'rgba(207,181,59,0.2)' : 'transparent',
                    border: copy.bookType === t ? '1px solid #cfb53b' : '1px solid rgba(84,84,88,0.35)',
                    color: 'inherit', cursor: 'pointer'
                  }}
                >
                  {t === 'softcover' ? `Softcover · ${formatMoney(softUnit)}` : `Hardcover · ${formatMoney(hardUnit)}`}
                </button>
              ))}
            </div>
            <input
              style={{ ...s.input, marginBottom: '0.4rem' }}
              value={copy.personalization?.recipientName || ''}
              onChange={e => setPersonalization(idx, 'recipientName', e.target.value)}
              placeholder="Recipient name (optional, e.g. For Mom)"
              maxLength={80}
            />
            <textarea
              style={{ ...s.input, minHeight: '3.5rem' }}
              value={copy.personalization?.dedicationText || ''}
              onChange={e => setPersonalization(idx, 'dedicationText', e.target.value)}
              placeholder="Custom dedication for this copy (optional)"
              maxLength={600}
            />
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
        <button type="button" onClick={() => addCopy('softcover')} style={{ ...s.secondaryButton, flex: 1 }}>+ Softcover copy</button>
        <button type="button" onClick={() => addCopy('hardcover')} style={{ ...s.secondaryButton, flex: 1 }}>+ Hardcover copy</button>
      </div>

      {/* Shipping address */}
      <label style={s.label}>Shipping address</label>
      <div style={s.fieldGroup}>
        <input style={s.input} value={address.name || ''} onChange={e => updateNestedSession('shippingAddress.name', e.target.value)} placeholder="Full name" />
        <input style={s.input} value={address.street1 || ''} onChange={e => updateNestedSession('shippingAddress.street1', e.target.value)} placeholder="Street address" />
        <input style={s.input} value={address.street2 || ''} onChange={e => updateNestedSession('shippingAddress.street2', e.target.value)} placeholder="Apt, suite, etc. (optional)" />
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <input style={{ ...s.input, flex: 1 }} value={address.city || ''} onChange={e => updateNestedSession('shippingAddress.city', e.target.value)} placeholder="City" />
          <input style={{ ...s.input, width: 100 }} value={address.stateProvince || ''} onChange={e => updateNestedSession('shippingAddress.stateProvince', e.target.value)} placeholder="State" />
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <input style={{ ...s.input, flex: 1 }} value={address.postalCode || ''} onChange={e => updateNestedSession('shippingAddress.postalCode', e.target.value)} placeholder="ZIP code" />
          <input style={{ ...s.input, flex: 1 }} value={address.countryCode || 'US'} onChange={e => updateNestedSession('shippingAddress.countryCode', e.target.value)} placeholder="Country code" />
        </div>
        <input style={s.input} value={address.phone || ''} onChange={e => updateNestedSession('shippingAddress.phone', e.target.value)} placeholder="Phone number (for shipping)" />
      </div>

      {/* Shipping level */}
      <label style={s.label}>Shipping speed</label>
      <select
        style={{ ...s.input, marginBottom: '1.5rem' }}
        value={options.shippingLevel || 'MAIL'}
        onChange={e => updateNestedSession('productOptions.shippingLevel', e.target.value)}
      >
        {step.shippingLevels?.map(level => (
          <option key={level.id} value={level.id}>{level.label} — {level.description}</option>
        ))}
      </select>

      <div style={{ ...s.card, marginBottom: '1.5rem' }}>
        {softCount > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.9rem' }}>
            <span>Softcover ({softCount}x)</span>
            <span>{formatMoney(softCount * softUnit)}</span>
          </div>
        )}
        {hardCount > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.9rem' }}>
            <span>Hardcover ({hardCount}x)</span>
            <span>{formatMoney(hardCount * hardUnit)}</span>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.9rem', color: 'rgba(235,235,245,0.60)' }}>
          <span>Shipping</span>
          <span>{formatMoney(shippingCost)}</span>
        </div>
        <div style={{ ...s.divider, margin: '0.5rem 0' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.1rem' }}>
          <span>Total</span>
          <span style={{ color: '#cfb53b' }}>{formatMoney(subtotal + shippingCost)}</span>
        </div>
      </div>

      {error && (
        <p style={{ color: '#f87171', fontSize: '0.85rem', marginBottom: '1rem' }}>{error}</p>
      )}

      <button
        type="button"
        onClick={handleCheckout}
        disabled={loading}
        style={{ ...s.goldButton, opacity: loading ? 0.6 : 1 }}
      >
        {loading ? 'Redirecting to checkout...' : 'Proceed to Payment'}
      </button>

      <p style={{ ...s.hint, textAlign: 'center', marginTop: '0.75rem' }}>
        Secure checkout powered by Stripe. Your book will be printed and shipped within 7-14 business days.
      </p>
    </div>
  );
};

// ── Helper Components ─────────────────────────────────────────────

const TagInput = ({ items, onChange, placeholder }) => {
  const [input, setInput] = useState('');

  const add = () => {
    if (!input.trim()) return;
    onChange([...items, input.trim()]);
    setInput('');
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.5rem' }}>
        {items.map((item, i) => (
          <span key={i} style={{
            background: 'rgba(207,181,59,0.15)',
            color: '#cfb53b',
            padding: '0.25rem 0.6rem',
            borderRadius: 6,
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem'
          }}>
            {item}
            <button
              type="button"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              style={{ background: 'none', border: 'none', color: '#cfb53b', cursor: 'pointer', padding: 0 }}
            >
              x
            </button>
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <input
          style={{ ...s.input, flex: 1 }}
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={placeholder}
          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), add())}
        />
        <button type="button" onClick={add} style={s.secondaryButton}>Add</button>
      </div>
    </div>
  );
};

const ArrayFieldInput = ({ items, itemFields, onChange }) => {
  const addItem = () => {
    const empty = {};
    itemFields.forEach(f => { empty[f.key] = ''; });
    onChange([...items, empty]);
  };

  const updateItem = (idx, key, value) => {
    const updated = items.map((item, i) => i === idx ? { ...item, [key]: value } : item);
    onChange(updated);
  };

  const removeItem = (idx) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  return (
    <div>
      {items.map((item, i) => (
        <div key={i} style={{ ...s.card, marginBottom: '0.5rem', display: 'flex', gap: '0.5rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          {itemFields.map(field => (
            <input
              key={field.key}
              style={{ ...s.input, flex: 1, minWidth: 120 }}
              value={item[field.key] || ''}
              onChange={e => updateItem(i, field.key, e.target.value)}
              placeholder={field.label}
            />
          ))}
          <button type="button" onClick={() => removeItem(i)} style={{ background: 'none', border: 'none', color: 'rgba(235,235,245,0.35)', cursor: 'pointer', padding: '0.75rem 0.25rem' }}>
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button type="button" onClick={addItem} style={{ ...s.secondaryButton, marginTop: '0.5rem' }}>
        <Plus size={16} /> Add entry
      </button>
    </div>
  );
};

// ── Color Theme Helper ────────────────────────────────────────────
function getThemeColor(themeId, property) {
  const themes = {
    gold: { primary: '#cfb53b', secondary: '#f5e6b8', text: '#2c2c2c' },
    navy: { primary: '#1b3a5c', secondary: '#c8d8e8', text: '#ffffff' },
    forest: { primary: '#2d5a3d', secondary: '#c8ddd0', text: '#ffffff' },
    burgundy: { primary: '#722f37', secondary: '#e8c8cc', text: '#ffffff' },
    slate: { primary: '#4a5568', secondary: '#cbd5e0', text: '#ffffff' }
  };
  return (themes[themeId] || themes.gold)[property];
}
