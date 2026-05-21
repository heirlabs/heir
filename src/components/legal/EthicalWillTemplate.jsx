import React, { useState, useEffect, useRef } from 'react';
import { User, Heart, BookOpen, Plus, Trash2, ChevronDown, ChevronUp, Star, Quote } from 'lucide-react';
import EstateSelector from './EstateSelector';

const INITIAL_FORM_DATA = {
  author: { firstName: '', lastName: '' },
  recipients: [],
  values: [],
  lifeStory: '',
  lifeLessons: [],
  hopes: '',
  forgiveness: '',
  gratitude: '',
  traditions: '',
  spiritualBeliefs: '',
  familyHistory: '',
  personalQuotes: [],
  additionalThoughts: '',
  effectiveDate: '',
  linkedEstate: null,
  name: ''
};

function EthicalWillTemplate({ initialData = null, profile = null, onDataChange, readOnly = false }) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [expandedSections, setExpandedSections] = useState({
    author: true, story: true, values: false, lessons: false,
    hopes: false, gratitude: false, traditions: false, quotes: false
  });
  const isInitialized = useRef(false);

  useEffect(() => {
    if (isInitialized.current) return;
    if (initialData && Object.keys(initialData).length > 0) {
      setFormData({ ...INITIAL_FORM_DATA, ...initialData });
      isInitialized.current = true;
    } else if (profile && (profile.firstName || profile.lastName)) {
      setFormData(prev => ({ ...prev, author: { firstName: profile.firstName || '', lastName: profile.lastName || '' } }));
      isInitialized.current = true;
    }
  }, []);

  const update = (d) => { setFormData(d); onDataChange?.(d); };
  const toggleSection = (s) => setExpandedSections(prev => ({ ...prev, [s]: !prev[s] }));

  const inputStyle = {
    width: '100%', background: 'var(--color-bg)', border: '1px solid var(--color-border)',
    borderRadius: '10px', padding: '0.7rem 1rem', color: 'var(--color-text)', fontSize: '0.95rem',
    outline: 'none', boxSizing: 'border-box'
  };
  const sectionStyle = { background: 'var(--color-surface)', borderRadius: '12px', marginBottom: '1rem', overflow: 'hidden' };
  const headerStyle = (expanded) => ({ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: expanded ? 'rgba(207, 181, 59, 0.05)' : 'transparent' });

  const renderTextarea = (sectionKey, field, label, placeholder, rows = 5) => (
    <div style={sectionStyle}>
      <div style={headerStyle(expandedSections[sectionKey])} onClick={() => toggleSection(sectionKey)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Heart size={18} color="#cfb53b" />
          <span style={{ fontWeight: '600' }}>{label}</span>
        </div>
        {expandedSections[sectionKey] ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </div>
      {expandedSections[sectionKey] && (
        <div style={{ padding: '0 1.25rem 1.25rem' }}>
          <textarea
            value={formData[field]}
            onChange={(e) => { if (readOnly) return; update({ ...formData, [field]: e.target.value }); }}
            placeholder={placeholder}
            rows={rows}
            style={{ ...inputStyle, resize: 'vertical', lineHeight: '1.6' }}
            readOnly={readOnly}
          />
        </div>
      )}
    </div>
  );

  return (
    <div>
      <div style={{ background: 'rgba(139, 195, 74, 0.1)', border: '1px solid rgba(139, 195, 74, 0.3)', borderRadius: '12px', padding: '1rem 1.25rem', marginBottom: '1.25rem', fontSize: '0.9rem', color: 'var(--color-text)' }}>
        An ethical will is a personal, non-legal document. It&apos;s your opportunity to pass on your values, life lessons, and love to those who matter most. There are no wrong answers &mdash; write from the heart.
      </div>

      {/* Author */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.author)} onClick={() => toggleSection('author')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><User size={18} color="#cfb53b" /><span style={{ fontWeight: '600' }}>Author</span></div>
          {expandedSections.author ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.author && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>First Name</label><input type="text" value={formData.author.firstName} onChange={(e) => { if (readOnly) return; update({ ...formData, author: { ...formData.author, firstName: e.target.value } }); }} placeholder="John" style={inputStyle} readOnly={readOnly} /></div>
              <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Last Name</label><input type="text" value={formData.author.lastName} onChange={(e) => { if (readOnly) return; update({ ...formData, author: { ...formData.author, lastName: e.target.value } }); }} placeholder="Doe" style={inputStyle} readOnly={readOnly} /></div>
            </div>
            <div style={{ marginTop: '0.75rem' }}><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Date</label><input type="date" value={formData.effectiveDate} onChange={(e) => { if (readOnly) return; update({ ...formData, effectiveDate: e.target.value }); }} style={inputStyle} readOnly={readOnly} /></div>
            <div style={{ marginTop: '0.75rem' }}><EstateSelector selectedEstate={formData.linkedEstate} onEstateChange={(id) => update({ ...formData, linkedEstate: id })} label="Link to Estate" compact /></div>
          </div>
        )}
      </div>

      {/* Life Story */}
      {renderTextarea('story', 'lifeStory', 'My Story', 'Share your life story, the moments that defined you, the experiences that shaped who you are...', 8)}

      {/* Values */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.values)} onClick={() => toggleSection('values')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Star size={18} color="#cfb53b" /><span style={{ fontWeight: '600' }}>My Values ({formData.values.length})</span></div>
          {expandedSections.values ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.values && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            {formData.values.map((v, i) => (
              <div key={i} style={{ background: 'var(--color-bg)', borderRadius: '10px', padding: '0.75rem', marginBottom: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Value {i + 1}</span>
                  {!readOnly && <button onClick={() => update({ ...formData, values: formData.values.filter((_, j) => j !== i) })} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b' }}><Trash2 size={14} /></button>}
                </div>
                <input type="text" value={v.name} onChange={(e) => { if (readOnly) return; const vals = [...formData.values]; vals[i] = { ...vals[i], name: e.target.value }; update({ ...formData, values: vals }); }} placeholder="Value name (e.g., Integrity, Compassion)" style={{ ...inputStyle, marginBottom: '0.4rem' }} readOnly={readOnly} />
                <textarea value={v.description} onChange={(e) => { if (readOnly) return; const vals = [...formData.values]; vals[i] = { ...vals[i], description: e.target.value }; update({ ...formData, values: vals }); }} placeholder="Why this value matters to you..." rows={2} style={{ ...inputStyle, resize: 'vertical', marginBottom: '0.4rem' }} readOnly={readOnly} />
                <textarea value={v.story || ''} onChange={(e) => { if (readOnly) return; const vals = [...formData.values]; vals[i] = { ...vals[i], story: e.target.value }; update({ ...formData, values: vals }); }} placeholder="A story that illustrates this value (optional)" rows={2} style={{ ...inputStyle, resize: 'vertical' }} readOnly={readOnly} />
              </div>
            ))}
            {!readOnly && <button onClick={() => update({ ...formData, values: [...formData.values, { name: '', description: '', story: '' }] })} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '10px', padding: '0.6rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.9rem' }}><Plus size={14} /> Add Value</button>}
          </div>
        )}
      </div>

      {/* Life Lessons */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.lessons)} onClick={() => toggleSection('lessons')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><BookOpen size={18} color="#cfb53b" /><span style={{ fontWeight: '600' }}>Life Lessons ({formData.lifeLessons.length})</span></div>
          {expandedSections.lessons ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.lessons && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            {formData.lifeLessons.map((l, i) => (
              <div key={i} style={{ background: 'var(--color-bg)', borderRadius: '10px', padding: '0.75rem', marginBottom: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Lesson {i + 1}</span>
                  {!readOnly && <button onClick={() => update({ ...formData, lifeLessons: formData.lifeLessons.filter((_, j) => j !== i) })} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b' }}><Trash2 size={14} /></button>}
                </div>
                <input type="text" value={l.title} onChange={(e) => { if (readOnly) return; const ls = [...formData.lifeLessons]; ls[i] = { ...ls[i], title: e.target.value }; update({ ...formData, lifeLessons: ls }); }} placeholder="Lesson title" style={{ ...inputStyle, marginBottom: '0.4rem' }} readOnly={readOnly} />
                <textarea value={l.description} onChange={(e) => { if (readOnly) return; const ls = [...formData.lifeLessons]; ls[i] = { ...ls[i], description: e.target.value }; update({ ...formData, lifeLessons: ls }); }} placeholder="What you learned and why it matters..." rows={3} style={{ ...inputStyle, resize: 'vertical' }} readOnly={readOnly} />
              </div>
            ))}
            {!readOnly && <button onClick={() => update({ ...formData, lifeLessons: [...formData.lifeLessons, { title: '', description: '' }] })} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '10px', padding: '0.6rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.9rem' }}><Plus size={14} /> Add Lesson</button>}
          </div>
        )}
      </div>

      {renderTextarea('hopes', 'hopes', 'My Hopes For You', 'What do you hope for your loved ones? What do you wish for their future?', 5)}
      {renderTextarea('gratitude', 'gratitude', 'Gratitude', 'What and who are you grateful for? Express your thanks...', 5)}

      {/* Quotes */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.quotes)} onClick={() => toggleSection('quotes')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Quote size={18} color="#cfb53b" /><span style={{ fontWeight: '600' }}>Inspiring Quotes ({formData.personalQuotes.length})</span></div>
          {expandedSections.quotes ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.quotes && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            {formData.personalQuotes.map((q, i) => (
              <div key={i} style={{ background: 'var(--color-bg)', borderRadius: '10px', padding: '0.75rem', marginBottom: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>#{i + 1}</span>
                  {!readOnly && <button onClick={() => update({ ...formData, personalQuotes: formData.personalQuotes.filter((_, j) => j !== i) })} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b' }}><Trash2 size={14} /></button>}
                </div>
                <input type="text" value={q.quote} onChange={(e) => { if (readOnly) return; const qs = [...formData.personalQuotes]; qs[i] = { ...qs[i], quote: e.target.value }; update({ ...formData, personalQuotes: qs }); }} placeholder="The quote..." style={{ ...inputStyle, marginBottom: '0.4rem' }} readOnly={readOnly} />
                <input type="text" value={q.attribution || ''} onChange={(e) => { if (readOnly) return; const qs = [...formData.personalQuotes]; qs[i] = { ...qs[i], attribution: e.target.value }; update({ ...formData, personalQuotes: qs }); }} placeholder="Attribution (optional)" style={inputStyle} readOnly={readOnly} />
              </div>
            ))}
            {!readOnly && <button onClick={() => update({ ...formData, personalQuotes: [...formData.personalQuotes, { quote: '', attribution: '' }] })} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '10px', padding: '0.6rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.9rem' }}><Plus size={14} /> Add Quote</button>}
          </div>
        )}
      </div>

      {renderTextarea('traditions', 'traditions', 'Family Traditions', 'Describe family traditions you hope will be carried on...', 4)}

      {/* Additional Thoughts */}
      <div style={sectionStyle}>
        <div style={{ padding: '1rem 1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '0.4rem' }}>Final Thoughts</label>
          <textarea value={formData.additionalThoughts} onChange={(e) => { if (readOnly) return; update({ ...formData, additionalThoughts: e.target.value }); }} placeholder="Any final words you'd like to share..." rows={5} style={{ ...inputStyle, resize: 'vertical', lineHeight: '1.6' }} readOnly={readOnly} />
        </div>
      </div>
    </div>
  );
}

export default EthicalWillTemplate;
