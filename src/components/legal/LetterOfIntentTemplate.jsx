import React, { useState, useEffect, useRef } from 'react';
import { User, Heart, Gift, PawPrint, Plus, Trash2, ChevronDown, ChevronUp, MessageCircle, Flower2 } from 'lucide-react';
import EstateSelector from './EstateSelector';

const INITIAL_FORM_DATA = {
  author: { firstName: '', lastName: '' },
  recipients: [],
  funeralWishes: {
    serviceType: '', location: '', music: '', readings: '',
    flowers: '', charityInLieu: '', additionalNotes: ''
  },
  burialPreferences: {
    method: '', otherMethod: '', cemetery: '', plot: '',
    cremationWishes: '', casketPreference: ''
  },
  personalMessages: [],
  specialBequests: [],
  petCare: { hasPets: false, petNames: '', caretaker: '', veterinarian: '', specialNeeds: '', financialProvision: '' },
  digitalWishes: { instructions: '', socialMediaAction: '', emailAction: '' },
  charitableWishes: [],
  additionalInstructions: '',
  effectiveDate: '',
  linkedEstate: null,
  name: ''
};

function LetterOfIntentTemplate({ initialData = null, profile = null, onDataChange, readOnly = false }) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [expandedSections, setExpandedSections] = useState({
    author: true, funeral: true, burial: false, bequests: false,
    pets: false, digital: false, charitable: false, messages: false
  });
  const isInitialized = useRef(false);

  useEffect(() => {
    if (isInitialized.current) return;
    if (initialData && Object.keys(initialData).length > 0) {
      setFormData({ ...INITIAL_FORM_DATA, ...initialData });
      isInitialized.current = true;
    } else if (profile && (profile.firstName || profile.lastName)) {
      setFormData(prev => ({ ...prev, author: { ...prev.author, firstName: profile.firstName || '', lastName: profile.lastName || '' } }));
      isInitialized.current = true;
    }
  }, []);

  const update = (d) => { setFormData(d); onDataChange?.(d); };

  const inputStyle = {
    width: '100%', background: 'var(--color-bg)', border: '1px solid var(--color-border)',
    borderRadius: '10px', padding: '0.7rem 1rem', color: 'var(--color-text)', fontSize: '0.95rem',
    outline: 'none', boxSizing: 'border-box'
  };
  const sectionStyle = { background: 'var(--color-surface)', borderRadius: '12px', marginBottom: '1rem', overflow: 'hidden' };
  const headerStyle = (expanded) => ({ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: expanded ? 'rgba(207, 181, 59, 0.05)' : 'transparent' });
  const toggleSection = (s) => setExpandedSections(prev => ({ ...prev, [s]: !prev[s] }));

  const serviceTypes = [
    { value: 'religious', label: 'Religious/Traditional Service' },
    { value: 'celebration', label: 'Celebration of Life' },
    { value: 'memorial', label: 'Memorial Service' },
    { value: 'private', label: 'Private Family Gathering' },
    { value: 'none', label: 'No Formal Service' }
  ];

  const burialMethods = [
    { value: 'burial', label: 'Traditional Burial' },
    { value: 'cremation', label: 'Cremation' },
    { value: 'green', label: 'Green/Natural Burial' },
    { value: 'donation', label: 'Body Donation to Science' },
    { value: 'other', label: 'Other' }
  ];

  return (
    <div>
      {/* Author */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.author)} onClick={() => toggleSection('author')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><User size={18} color="#cfb53b" /><span style={{ fontWeight: '600' }}>Author Information</span></div>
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

      {/* Funeral Wishes */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.funeral)} onClick={() => toggleSection('funeral')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Flower2 size={18} color="#cfb53b" /><span style={{ fontWeight: '600' }}>Funeral & Memorial Wishes</span></div>
          {expandedSections.funeral ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.funeral && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Service Type</label>
            <select value={formData.funeralWishes.serviceType} onChange={(e) => { if (readOnly) return; update({ ...formData, funeralWishes: { ...formData.funeralWishes, serviceType: e.target.value } }); }} style={inputStyle} disabled={readOnly}>
              <option value="">Select...</option>
              {serviceTypes.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            {[
              { field: 'location', label: 'Preferred Location', placeholder: 'e.g., St. Mary\'s Church' },
              { field: 'music', label: 'Music Preferences', placeholder: 'e.g., Amazing Grace, Ave Maria' },
              { field: 'readings', label: 'Readings/Poems', placeholder: '' },
              { field: 'flowers', label: 'Flower Preferences', placeholder: '' },
              { field: 'charityInLieu', label: 'In Lieu of Flowers, Donate To', placeholder: 'Organization name' }
            ].map(f => (
              <div key={f.field} style={{ marginTop: '0.75rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>{f.label}</label>
                <input type="text" value={formData.funeralWishes[f.field] || ''} onChange={(e) => { if (readOnly) return; update({ ...formData, funeralWishes: { ...formData.funeralWishes, [f.field]: e.target.value } }); }} placeholder={f.placeholder} style={inputStyle} readOnly={readOnly} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Burial */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.burial)} onClick={() => toggleSection('burial')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Heart size={18} color="#cfb53b" /><span style={{ fontWeight: '600' }}>Burial / Remains Preferences</span></div>
          {expandedSections.burial ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.burial && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Method</label>
            <select value={formData.burialPreferences.method} onChange={(e) => { if (readOnly) return; update({ ...formData, burialPreferences: { ...formData.burialPreferences, method: e.target.value } }); }} style={inputStyle} disabled={readOnly}>
              <option value="">Select...</option>
              {burialMethods.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
            </select>
            {formData.burialPreferences.method === 'other' && (
              <div style={{ marginTop: '0.75rem' }}><input type="text" value={formData.burialPreferences.otherMethod} onChange={(e) => { if (readOnly) return; update({ ...formData, burialPreferences: { ...formData.burialPreferences, otherMethod: e.target.value } }); }} placeholder="Describe..." style={inputStyle} readOnly={readOnly} /></div>
            )}
            {formData.burialPreferences.method === 'cremation' && (
              <div style={{ marginTop: '0.75rem' }}><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Cremation Wishes</label><input type="text" value={formData.burialPreferences.cremationWishes} onChange={(e) => { if (readOnly) return; update({ ...formData, burialPreferences: { ...formData.burialPreferences, cremationWishes: e.target.value } }); }} placeholder="e.g., Scatter at sea, keep in urn" style={inputStyle} readOnly={readOnly} /></div>
            )}
            {['burial', 'green'].includes(formData.burialPreferences.method) && (
              <div style={{ marginTop: '0.75rem' }}><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Cemetery/Location</label><input type="text" value={formData.burialPreferences.cemetery} onChange={(e) => { if (readOnly) return; update({ ...formData, burialPreferences: { ...formData.burialPreferences, cemetery: e.target.value } }); }} placeholder="Cemetery name" style={inputStyle} readOnly={readOnly} /></div>
            )}
          </div>
        )}
      </div>

      {/* Special Bequests */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.bequests)} onClick={() => toggleSection('bequests')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Gift size={18} color="#cfb53b" /><span style={{ fontWeight: '600' }}>Special Bequests ({formData.specialBequests.length})</span></div>
          {expandedSections.bequests ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.bequests && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            {formData.specialBequests.map((b, i) => (
              <div key={i} style={{ background: 'var(--color-bg)', borderRadius: '10px', padding: '0.75rem', marginBottom: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>#{i + 1}</span>
                  {!readOnly && <button onClick={() => { const s = formData.specialBequests.filter((_, j) => j !== i); update({ ...formData, specialBequests: s }); }} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b' }}><Trash2 size={14} /></button>}
                </div>
                <input type="text" value={b.item} onChange={(e) => { if (readOnly) return; const s = [...formData.specialBequests]; s[i] = { ...s[i], item: e.target.value }; update({ ...formData, specialBequests: s }); }} placeholder="Item" style={{ ...inputStyle, marginBottom: '0.4rem' }} readOnly={readOnly} />
                <input type="text" value={b.recipient} onChange={(e) => { if (readOnly) return; const s = [...formData.specialBequests]; s[i] = { ...s[i], recipient: e.target.value }; update({ ...formData, specialBequests: s }); }} placeholder="Recipient" style={{ ...inputStyle, marginBottom: '0.4rem' }} readOnly={readOnly} />
                <input type="text" value={b.reason} onChange={(e) => { if (readOnly) return; const s = [...formData.specialBequests]; s[i] = { ...s[i], reason: e.target.value }; update({ ...formData, specialBequests: s }); }} placeholder="Reason/Story" style={inputStyle} readOnly={readOnly} />
              </div>
            ))}
            {!readOnly && <button onClick={() => update({ ...formData, specialBequests: [...formData.specialBequests, { item: '', recipient: '', reason: '' }] })} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '10px', padding: '0.6rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.9rem' }}><Plus size={14} /> Add Bequest</button>}
          </div>
        )}
      </div>

      {/* Pet Care */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.pets)} onClick={() => toggleSection('pets')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><PawPrint size={18} color="#cfb53b" /><span style={{ fontWeight: '600' }}>Pet Care</span></div>
          {expandedSections.pets ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.pets && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', cursor: readOnly ? 'default' : 'pointer' }}>
              <input type="checkbox" checked={formData.petCare.hasPets} onChange={(e) => { if (readOnly) return; update({ ...formData, petCare: { ...formData.petCare, hasPets: e.target.checked } }); }} disabled={readOnly} style={{ accentColor: '#cfb53b' }} />
              <span>I have pets that need care arrangements</span>
            </label>
            {formData.petCare.hasPets && (
              <>
                {[
                  { field: 'petNames', label: 'Pet Name(s)', placeholder: 'e.g., Max (Golden Retriever, age 5)' },
                  { field: 'caretaker', label: 'Preferred Caretaker', placeholder: 'Name' },
                  { field: 'veterinarian', label: 'Veterinarian', placeholder: 'Dr. Smith, ABC Animal Hospital' },
                  { field: 'specialNeeds', label: 'Special Needs/Diet', placeholder: '' },
                  { field: 'financialProvision', label: 'Financial Provision', placeholder: 'e.g., $5,000 for care' }
                ].map(f => (
                  <div key={f.field} style={{ marginBottom: '0.75rem' }}>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>{f.label}</label>
                    <input type="text" value={formData.petCare[f.field] || ''} onChange={(e) => { if (readOnly) return; update({ ...formData, petCare: { ...formData.petCare, [f.field]: e.target.value } }); }} placeholder={f.placeholder} style={inputStyle} readOnly={readOnly} />
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* Personal Messages */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.messages)} onClick={() => toggleSection('messages')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><MessageCircle size={18} color="#cfb53b" /><span style={{ fontWeight: '600' }}>Personal Messages ({formData.personalMessages.length})</span></div>
          {expandedSections.messages ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.messages && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            {formData.personalMessages.map((m, i) => (
              <div key={i} style={{ background: 'var(--color-bg)', borderRadius: '10px', padding: '0.75rem', marginBottom: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Message {i + 1}</span>
                  {!readOnly && <button onClick={() => { const msgs = formData.personalMessages.filter((_, j) => j !== i); update({ ...formData, personalMessages: msgs }); }} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b' }}><Trash2 size={14} /></button>}
                </div>
                <input type="text" value={m.recipient} onChange={(e) => { if (readOnly) return; const msgs = [...formData.personalMessages]; msgs[i] = { ...msgs[i], recipient: e.target.value }; update({ ...formData, personalMessages: msgs }); }} placeholder="To: (name)" style={{ ...inputStyle, marginBottom: '0.4rem' }} readOnly={readOnly} />
                <textarea value={m.message} onChange={(e) => { if (readOnly) return; const msgs = [...formData.personalMessages]; msgs[i] = { ...msgs[i], message: e.target.value }; update({ ...formData, personalMessages: msgs }); }} placeholder="Your message..." rows={3} style={{ ...inputStyle, resize: 'vertical' }} readOnly={readOnly} />
              </div>
            ))}
            {!readOnly && <button onClick={() => update({ ...formData, personalMessages: [...formData.personalMessages, { recipient: '', message: '' }] })} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '10px', padding: '0.6rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.9rem' }}><Plus size={14} /> Add Personal Message</button>}
          </div>
        )}
      </div>

      {/* Additional Instructions */}
      <div style={sectionStyle}>
        <div style={{ padding: '1rem 1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '0.4rem' }}>Additional Instructions</label>
          <textarea value={formData.additionalInstructions} onChange={(e) => { if (readOnly) return; update({ ...formData, additionalInstructions: e.target.value }); }} placeholder="Any other wishes or instructions..." rows={4} style={{ ...inputStyle, resize: 'vertical' }} readOnly={readOnly} />
        </div>
      </div>
    </div>
  );
}

export default LetterOfIntentTemplate;
