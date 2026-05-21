import React from 'react';
import { FileText, Shield, Users, Heart, ArrowRight } from 'lucide-react';

const DOCUMENT_TYPES = [
  {
    id: 'will',
    name: 'Last Will & Testament',
    description: 'Distribute your assets and appoint guardians for minor children',
    icon: FileText,
    color: '#cfb53b',
    features: ['Asset distribution', 'Guardian designation', 'Executor appointment']
  },
  {
    id: 'trust',
    name: 'Living Trust',
    description: 'Manage assets during your lifetime and distribute them after death',
    icon: Shield,
    color: '#4caf50',
    features: ['Avoid probate', 'Privacy protection', 'Flexible distribution']
  },
  {
    id: 'poa',
    name: 'Power of Attorney',
    description: 'Authorize someone to act on your behalf for financial or legal matters',
    icon: Users,
    color: '#2196f3',
    features: ['Financial decisions', 'Legal representation', 'Custom limitations']
  },
  {
    id: 'healthcare_directive',
    name: 'Healthcare Directive',
    description: 'Specify your healthcare wishes and appoint a healthcare proxy',
    icon: Heart,
    color: '#e91e63',
    features: ['Medical decisions', 'End-of-life care', 'Healthcare proxy']
  }
];

function DocumentTypeSelector({ onSelect, selectedType, disabled = false }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--color-text)' }}>
          Choose Document Type
        </h2>
        <p style={{ opacity: 0.7, color: 'var(--color-text)' }}>
          Select the type of legal document you want to create
        </p>
      </div>
      
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', 
        gap: '1.25rem' 
      }}>
        {DOCUMENT_TYPES.map((docType) => {
          const Icon = docType.icon;
          const isSelected = selectedType === docType.id;
          
          return (
            <div
              key={docType.id}
              onClick={() => !disabled && onSelect(docType.id)}
              style={{
                background: isSelected 
                  ? `rgba(${docType.color === '#cfb53b' ? '207, 181, 59' : 
                      docType.color === '#4caf50' ? '76, 175, 80' :
                      docType.color === '#2196f3' ? '33, 150, 243' : 
                      '233, 30, 99'}, 0.15)`
                  : 'var(--color-surface)',
                border: isSelected 
                  ? `2px solid ${docType.color}` 
                  : '1px solid var(--color-border)',
                borderRadius: '16px',
                padding: '1.5rem',
                cursor: disabled ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s ease',
                opacity: disabled ? 0.6 : 1
              }}
              onMouseEnter={(e) => {
                if (!disabled && !isSelected) {
                  e.currentTarget.style.background = 'var(--color-surface)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }
              }}
              onMouseLeave={(e) => {
                if (!disabled && !isSelected) {
                  e.currentTarget.style.background = 'var(--color-surface)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }
              }}
            >
              <div style={{ 
                display: 'flex', 
                alignItems: 'flex-start', 
                justifyContent: 'space-between',
                marginBottom: '1rem'
              }}>
                <div style={{
                  background: `${docType.color}20`,
                  padding: '0.75rem',
                  borderRadius: '12px'
                }}>
                  <Icon size={24} color={docType.color} />
                </div>
                {isSelected && (
                  <div style={{
                    background: docType.color,
                    color: 'black',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '12px',
                    fontSize: '0.75rem',
                    fontWeight: 'bold'
                  }}>
                    Selected
                  </div>
                )}
              </div>
              
              <h3 style={{ 
                fontSize: '1.15rem', 
                marginBottom: '0.5rem', 
                color: 'var(--color-text)',
                fontWeight: '600'
              }}>
                {docType.name}
              </h3>
              
              <p style={{ 
                fontSize: '0.9rem', 
                opacity: 0.7, 
                marginBottom: '1rem',
                lineHeight: '1.5',
                color: 'var(--color-text)'
              }}>
                {docType.description}
              </p>
              
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {docType.features.map((feature, idx) => (
                  <span
                    key={idx}
                    style={{
                      background: 'var(--color-surface)',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '8px',
                      fontSize: '0.75rem',
                      color: 'var(--color-text)'
                    }}
                  >
                    {feature}
                  </span>
                ))}
              </div>
              
              {isSelected && (
                <div style={{ 
                  marginTop: '1rem',
                  paddingTop: '1rem',
                  borderTop: '1px solid var(--color-border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  color: docType.color,
                  fontSize: '0.9rem',
                  fontWeight: '500'
                }}>
                  Continue with {docType.name} <ArrowRight size={16} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default DocumentTypeSelector;

