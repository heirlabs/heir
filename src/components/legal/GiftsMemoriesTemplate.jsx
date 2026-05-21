import React, { useState, useEffect, useRef } from 'react';
import { User, Gift, Plus, Trash2, ChevronDown, ChevronUp, Package } from 'lucide-react';
import EstateSelector from './EstateSelector';

const CATEGORIES = [
  { value: 'jewelry', label: 'Jewelry & Watches' },
  { value: 'art', label: 'Art & Collectibles' },
  { value: 'furniture', label: 'Furniture & Home Decor' },
  { value: 'clothing', label: 'Clothing & Accessories' },
  { value: 'books', label: 'Books & Documents' },
  { value: 'photos', label: 'Photographs & Albums' },
  { value: 'heirlooms', label: 'Family Heirlooms' },
  { value: 'electronics', label: 'Electronics & Devices' },
  { value: 'vehicles', label: 'Vehicles & Equipment' },
  { value: 'musical', label: 'Musical Instruments' },
  { value: 'kitchenware', label: 'Kitchenware & China' },
  { value: 'garden', label: 'Garden & Outdoor' },
  { value: 'other', label: 'Other' }
];

const EMPTY_ITEM = { name: '', description: '', category: 'other', recipient: '', estimatedValue: '', location: '', story: '' };

const INITIAL_FORM_DATA = {
  owner: { firstName: '', lastName: '' },
  items: [{ ...EMPTY_ITEM }],
  generalInstructions: '',
  effectiveDate: '',
  linkedEstate: null,
  name: ''
};

function GiftsMemoriesTemplate({ initialData = null, profile = null, onDataChange, readOnly = false }) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [expandedOwner, setExpandedOwner] = useState(true);
  const [expandedItems, setExpandedItems] = useState({ 0: true });
  const isInitialized = useRef(false);

  useEffect(() => {
    if (isInitialized.current) return;
    if (initialData && Object.keys(initialData).length > 0) {
      setFormData({ ...INITIAL_FORM_DATA, ...initialData });
      isInitialized.current = true;
    } else if (profile && (profile.firstName || profile.lastName)) {
      setFormData(prev => ({ ...prev, owner: { firstName: profile.firstName || '', lastName: profile.lastName || '' } }));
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

  const updateItem = (index, field, value) => {
    if (readOnly) return;
    const items = [...formData.items];
    items[index] = { ...items[index], [field]: value };
    update({ ...formData, items });
  };

  const addItem = () => {
    if (readOnly) return;
    const newItems = [...formData.items, { ...EMPTY_ITEM }];
    setExpandedItems(prev => ({ ...prev, [newItems.length - 1]: true }));
    update({ ...formData, items: newItems });
  };

  const removeItem = (index) => {
    if (readOnly) return;
    update({ ...formData, items: formData.items.filter((_, i) => i !== index) });
  };

  const totalValue = formData.items.reduce((sum, item) => {
    const val = parseFloat(String(item.estimatedValue || '0').replace(/[^0-9.]/g, ''));
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  return (
    <div>
      {/* Owner */}
      <div style={sectionStyle}>
        <div style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: expandedOwner ? 'rgba(207, 181, 59, 0.05)' : 'transparent' }} onClick={() => setExpandedOwner(!expandedOwner)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><User size={18} color="#cfb53b" /><span style={{ fontWeight: '600' }}>Owner Information</span></div>
          {expandedOwner ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedOwner && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>First Name</label><input type="text" value={formData.owner.firstName} onChange={(e) => { if (readOnly) return; update({ ...formData, owner: { ...formData.owner, firstName: e.target.value } }); }} placeholder="John" style={inputStyle} readOnly={readOnly} /></div>
              <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Last Name</label><input type="text" value={formData.owner.lastName} onChange={(e) => { if (readOnly) return; update({ ...formData, owner: { ...formData.owner, lastName: e.target.value } }); }} placeholder="Doe" style={inputStyle} readOnly={readOnly} /></div>
            </div>
            <div style={{ marginTop: '0.75rem' }}><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Date</label><input type="date" value={formData.effectiveDate} onChange={(e) => { if (readOnly) return; update({ ...formData, effectiveDate: e.target.value }); }} style={inputStyle} readOnly={readOnly} /></div>
            <div style={{ marginTop: '0.75rem' }}><EstateSelector selectedEstate={formData.linkedEstate} onEstateChange={(id) => update({ ...formData, linkedEstate: id })} label="Link to Estate" compact /></div>
          </div>
        )}
      </div>

      {/* Summary */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1rem 1.25rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
        <div><span style={{ fontSize: '1.5rem', fontWeight: '700', color: '#cfb53b' }}>{formData.items.length}</span><p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0.2rem 0 0' }}>Items</p></div>
        <div><span style={{ fontSize: '1.5rem', fontWeight: '700', color: '#cfb53b' }}>${totalValue.toLocaleString()}</span><p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0.2rem 0 0' }}>Est. Value</p></div>
        <div><span style={{ fontSize: '1.5rem', fontWeight: '700', color: '#cfb53b' }}>{new Set(formData.items.map(i => i.category).filter(Boolean)).size}</span><p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0.2rem 0 0' }}>Categories</p></div>
      </div>

      <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Package size={18} color="#cfb53b" /> Items ({formData.items.length})
      </h3>

      {formData.items.map((item, i) => (
        <div key={i} style={{ ...sectionStyle, border: expandedItems[i] ? '1px solid rgba(207, 181, 59, 0.2)' : '1px solid transparent' }}>
          <div style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }} onClick={() => setExpandedItems(prev => ({ ...prev, [i]: !prev[i] }))}>
            <span style={{ fontWeight: '600' }}>
              {item.name || `Item ${i + 1}`}
              {item.recipient ? ` → ${item.recipient}` : ''}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {formData.items.length > 1 && !readOnly && <button onClick={(e) => { e.stopPropagation(); removeItem(i); }} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b', padding: '0.25rem' }}><Trash2 size={16} /></button>}
              {expandedItems[i] ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </div>
          </div>
          {expandedItems[i] && (
            <div style={{ padding: '0 1.25rem 1.25rem' }}>
              <div style={{ marginBottom: '0.75rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Item Name</label>
                <input type="text" value={item.name} onChange={(e) => updateItem(i, 'name', e.target.value)} placeholder="e.g., Grandmother's Pearl Necklace" style={inputStyle} readOnly={readOnly} />
              </div>
              <div style={{ marginBottom: '0.75rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Description</label>
                <input type="text" value={item.description} onChange={(e) => updateItem(i, 'description', e.target.value)} placeholder="Physical description of the item" style={inputStyle} readOnly={readOnly} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Category</label>
                  <select value={item.category} onChange={(e) => updateItem(i, 'category', e.target.value)} style={inputStyle} disabled={readOnly}>
                    {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Estimated Value</label>
                  <input type="text" value={item.estimatedValue} onChange={(e) => updateItem(i, 'estimatedValue', e.target.value)} placeholder="$0.00" style={inputStyle} readOnly={readOnly} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Recipient</label>
                  <input type="text" value={item.recipient} onChange={(e) => updateItem(i, 'recipient', e.target.value)} placeholder="Who should receive this?" style={inputStyle} readOnly={readOnly} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Location</label>
                  <input type="text" value={item.location} onChange={(e) => updateItem(i, 'location', e.target.value)} placeholder="Where is it stored?" style={inputStyle} readOnly={readOnly} />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Story / Significance</label>
                <textarea value={item.story} onChange={(e) => updateItem(i, 'story', e.target.value)} placeholder="Tell the story behind this item, why it's special..." rows={3} style={{ ...inputStyle, resize: 'vertical' }} readOnly={readOnly} />
              </div>
            </div>
          )}
        </div>
      ))}

      {!readOnly && (
        <button onClick={addItem} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '12px', padding: '0.75rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.95rem', marginBottom: '1rem' }}>
          <Plus size={16} /> Add Item
        </button>
      )}

      {/* General Instructions */}
      <div style={sectionStyle}>
        <div style={{ padding: '1rem 1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '0.4rem' }}>General Instructions for Executor</label>
          <textarea value={formData.generalInstructions} onChange={(e) => { if (readOnly) return; update({ ...formData, generalInstructions: e.target.value }); }} placeholder="Instructions for distributing items not listed, handling disputes, etc." rows={4} style={{ ...inputStyle, resize: 'vertical' }} readOnly={readOnly} />
        </div>
      </div>
    </div>
  );
}

export default GiftsMemoriesTemplate;
