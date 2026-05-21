import React, { useState, useRef } from 'react';

/**
 * BrandingPanel - Professional branding customization for law firms
 * Allows firms to add their logo, colors, messaging, and disclaimers
 */
const BrandingPanel = ({ branding = {}, onBrandingUpdate }) => {
  const [logoPreview, setLogoPreview] = useState(branding.logo);
  const [colorMode, setColorMode] = useState('picker'); // 'picker' or 'palette'
  const fileInputRef = useRef(null);

  const updateBranding = (updates) => {
    const newBranding = { ...branding, ...updates };
    onBrandingUpdate(newBranding);
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type and size
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) { // 2MB limit
      alert('Logo file must be smaller than 2MB');
      return;
    }

    // Convert to base64 for preview and storage
    const reader = new FileReader();
    reader.onload = (e) => {
      const logoData = e.target.result;
      setLogoPreview(logoData);
      updateBranding({ logo: logoData });
    };
    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    setLogoPreview(null);
    updateBranding({ logo: null });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Professional color palettes for law firms
  const colorPalettes = {
    classic: {
      name: 'Classic Legal',
      primary: '#1f2937',
      accent: '#d4af37'
    },
    modern: {
      name: 'Modern Professional',
      primary: '#6366f1',
      accent: '#8b5cf6'
    },
    corporate: {
      name: 'Corporate Blue',
      primary: '#1e40af',
      accent: '#3b82f6'
    },
    sophisticated: {
      name: 'Sophisticated Navy',
      primary: '#1e293b',
      accent: '#0ea5e9'
    },
    trustworthy: {
      name: 'Trustworthy Green',
      primary: '#064e3b',
      accent: '#10b981'
    },
    prestigious: {
      name: 'Prestigious Burgundy',
      primary: '#7c2d12',
      accent: '#dc2626'
    }
  };

  const messageTemplates = {
    welcome: [
      'Welcome to our AI advisory team. How can we assist you today?',
      'Our expert AI advisors are ready to help with your legal and financial planning needs.',
      'Connect with our specialized AI consultants for professional guidance.',
      'Experience the future of legal advisory services with our AI team.',
      'Get expert advice from our comprehensive team of AI specialists.'
    ],
    disclaimer: [
      'Our AI advisors provide educational guidance only. Always consult licensed professionals.',
      'This consultation is for informational purposes only and does not constitute legal advice.',
      'Please consult with licensed attorneys and financial advisors for professional advice.',
      'AI guidance is educational only. Seek professional legal and financial counsel.',
      'This service provides general information only. Professional consultation required for specific advice.'
    ]
  };

  const renderColorPicker = () => (
    <div style={styles.colorPicker}>
      <div style={styles.colorInputGroup}>
        <label style={styles.colorLabel}>Primary Color</label>
        <div style={styles.colorInputWrapper}>
          <input
            type="color"
            value={branding.primaryColor || '#6366f1'}
            onChange={(e) => updateBranding({ primaryColor: e.target.value })}
            style={styles.colorInput}
          />
          <input
            type="text"
            value={branding.primaryColor || '#6366f1'}
            onChange={(e) => updateBranding({ primaryColor: e.target.value })}
            style={styles.colorTextInput}
            placeholder="#6366f1"
          />
        </div>
      </div>
      
      <div style={styles.colorInputGroup}>
        <label style={styles.colorLabel}>Accent Color</label>
        <div style={styles.colorInputWrapper}>
          <input
            type="color"
            value={branding.accentColor || '#8b5cf6'}
            onChange={(e) => updateBranding({ accentColor: e.target.value })}
            style={styles.colorInput}
          />
          <input
            type="text"
            value={branding.accentColor || '#8b5cf6'}
            onChange={(e) => updateBranding({ accentColor: e.target.value })}
            style={styles.colorTextInput}
            placeholder="#8b5cf6"
          />
        </div>
      </div>
    </div>
  );

  const renderColorPalettes = () => (
    <div style={styles.palettes}>
      {Object.entries(colorPalettes).map(([key, palette]) => (
        <div
          key={key}
          style={styles.paletteCard}
          onClick={() => updateBranding({
            primaryColor: palette.primary,
            accentColor: palette.accent
          })}
        >
          <div style={styles.paletteColors}>
            <div 
              style={{ 
                ...styles.paletteColor, 
                backgroundColor: palette.primary 
              }} 
            />
            <div 
              style={{ 
                ...styles.paletteColor, 
                backgroundColor: palette.accent 
              }} 
            />
          </div>
          <div style={styles.paletteName}>{palette.name}</div>
        </div>
      ))}
    </div>
  );

  const renderPreview = () => {
    const previewStyle = {
      ...styles.preview,
      background: branding.primaryColor ? 
        `linear-gradient(135deg, ${branding.primaryColor}10 0%, ${branding.accentColor}10 100%)` : 
        styles.preview.background
    };

    return (
      <div style={previewStyle}>
        <div style={styles.previewSwarmHeader}>
          {logoPreview ? (
            <img src={logoPreview} alt="Firm Logo" style={styles.previewLogo} />
          ) : (
            <div style={styles.previewPlaceholderLogo}>
              {branding.firmName || 'Your Logo'}
            </div>
          )}
          <div style={styles.previewFirmName}>
            {branding.firmName || 'Your Law Firm'}
          </div>
        </div>
        
        <div style={styles.previewWelcome}>
          {branding.welcomeMessage || 'Welcome to our AI advisory team.'}
        </div>
        
        <div style={styles.previewAgents}>
          <div style={{
            ...styles.previewAgent,
            borderColor: branding.primaryColor || '#6366f1'
          }}>
            <div style={styles.previewAgentIcon}>👑</div>
            <div style={styles.previewAgentName}>Lead Advisor</div>
          </div>
          <div style={{
            ...styles.previewAgent,
            borderColor: branding.accentColor || '#8b5cf6'
          }}>
            <div style={styles.previewAgentIcon}>⚖️</div>
            <div style={styles.previewAgentName}>Estate Attorney</div>
          </div>
          <div style={{
            ...styles.previewAgent,
            borderColor: branding.primaryColor || '#6366f1'
          }}>
            <div style={styles.previewAgentIcon}>📊</div>
            <div style={styles.previewAgentName}>Tax Specialist</div>
          </div>
        </div>
        
        <div style={styles.previewDisclaimer}>
          {branding.disclaimer || 'AI guidance is educational only.'}
        </div>
      </div>
    );
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Professional Branding</h2>
        <p style={styles.description}>
          Customize your swarm with your firm's branding, messaging, and professional identity. 
          This ensures a seamless experience for your clients.
        </p>
      </div>

      <div style={styles.content}>
        {/* Branding Options */}
        <div style={styles.optionsPanel}>
          {/* Logo Upload */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Firm Logo</h3>
            <div style={styles.logoUpload}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                style={styles.hiddenInput}
              />
              
              {logoPreview ? (
                <div style={styles.logoPreview}>
                  <img src={logoPreview} alt="Logo Preview" style={styles.logoImage} />
                  <div style={styles.logoActions}>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      style={styles.secondaryButton}
                    >
                      Change Logo
                    </button>
                    <button
                      onClick={removeLogo}
                      style={styles.dangerButton}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  style={styles.logoDropZone}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div style={styles.uploadIcon}>📁</div>
                  <div style={styles.uploadText}>
                    <strong>Click to upload logo</strong>
                    <br />
                    PNG, JPG up to 2MB
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Firm Name */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Firm Information</h3>
            <div style={styles.inputGroup}>
              <label style={styles.inputLabel}>Firm Name</label>
              <input
                type="text"
                value={branding.firmName || ''}
                onChange={(e) => updateBranding({ firmName: e.target.value })}
                placeholder="Your Law Firm Name"
                style={styles.textInput}
              />
            </div>
          </div>

          {/* Color Customization */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Color Scheme</h3>
            <div style={styles.colorModeToggle}>
              <button
                onClick={() => setColorMode('picker')}
                style={{
                  ...styles.modeButton,
                  ...(colorMode === 'picker' ? styles.modeButtonActive : {})
                }}
              >
                Custom Colors
              </button>
              <button
                onClick={() => setColorMode('palette')}
                style={{
                  ...styles.modeButton,
                  ...(colorMode === 'palette' ? styles.modeButtonActive : {})
                }}
              >
                Professional Palettes
              </button>
            </div>
            
            {colorMode === 'picker' ? renderColorPicker() : renderColorPalettes()}
          </div>

          {/* Welcome Message */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Welcome Message</h3>
            <textarea
              value={branding.welcomeMessage || ''}
              onChange={(e) => updateBranding({ welcomeMessage: e.target.value })}
              placeholder="Welcome message for clients..."
              style={styles.textArea}
              rows={3}
            />
            <div style={styles.messageTemplates}>
              <label style={styles.templatesLabel}>Quick Templates:</label>
              {messageTemplates.welcome.map((template, index) => (
                <button
                  key={index}
                  onClick={() => updateBranding({ welcomeMessage: template })}
                  style={styles.templateButton}
                >
                  {template}
                </button>
              ))}
            </div>
          </div>

          {/* Disclaimer */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Legal Disclaimer</h3>
            <textarea
              value={branding.disclaimer || ''}
              onChange={(e) => updateBranding({ disclaimer: e.target.value })}
              placeholder="Legal disclaimer text..."
              style={styles.textArea}
              rows={2}
            />
            <div style={styles.messageTemplates}>
              <label style={styles.templatesLabel}>Standard Disclaimers:</label>
              {messageTemplates.disclaimer.map((template, index) => (
                <button
                  key={index}
                  onClick={() => updateBranding({ disclaimer: template })}
                  style={styles.templateButton}
                >
                  {template}
                </button>
              ))}
            </div>
          </div>

          {/* Display Options */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Display Options</h3>
            <div style={styles.checkboxGroup}>
              <label style={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={!branding.hideHeader}
                  onChange={(e) => updateBranding({ hideHeader: !e.target.checked })}
                />
                Show header with logo and firm name
              </label>
              <label style={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={!branding.hideFooter}
                  onChange={(e) => updateBranding({ hideFooter: !e.target.checked })}
                />
                Show footer with powered by HEIR
              </label>
              <label style={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={branding.showContactInfo !== false}
                  onChange={(e) => updateBranding({ showContactInfo: e.target.checked })}
                />
                Display firm contact information
              </label>
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <div style={styles.previewPanel}>
          <div style={styles.previewHeader}>
            <h3 style={styles.previewTitle}>Live Preview</h3>
            <div style={styles.previewSubtitle}>
              How your branded swarm will appear to clients
            </div>
          </div>
          
          {renderPreview()}
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    width: '100%',
    height: '100%'
  },
  header: {
    marginBottom: '2rem'
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '600',
    marginBottom: '0.5rem',
    color: 'var(--color-text)'
  },
  description: {
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)',
    lineHeight: 1.6,
    margin: 0
  },
  content: {
    display: 'grid',
    gridTemplateColumns: '1fr 400px',
    gap: '2rem'
  },
  optionsPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2rem'
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)',
    margin: 0
  },
  logoUpload: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  hiddenInput: {
    display: 'none'
  },
  logoDropZone: {
    border: '2px dashed var(--color-border)',
    borderRadius: '0.5rem',
    padding: '2rem',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s',
    background: 'var(--color-bg)'
  },
  logoPreview: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    padding: '1rem',
    background: 'var(--color-surface)',
    borderRadius: '0.5rem',
    border: '1px solid var(--color-border)'
  },
  logoImage: {
    width: '60px',
    height: '60px',
    objectFit: 'contain',
    borderRadius: '0.25rem'
  },
  logoActions: {
    display: 'flex',
    gap: '0.5rem',
    marginLeft: 'auto'
  },
  uploadIcon: {
    fontSize: '2rem',
    marginBottom: '0.5rem'
  },
  uploadText: {
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)'
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  inputLabel: {
    fontSize: '0.875rem',
    fontWeight: '500',
    color: 'var(--color-text)'
  },
  textInput: {
    padding: '0.75rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.5rem',
    color: 'var(--color-text)',
    fontSize: '0.875rem'
  },
  textArea: {
    padding: '0.75rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.5rem',
    color: 'var(--color-text)',
    fontSize: '0.875rem',
    resize: 'vertical',
    minHeight: '80px'
  },
  colorModeToggle: {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '1rem'
  },
  modeButton: {
    padding: '0.5rem 1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.25rem',
    color: 'var(--color-text)',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontWeight: '500',
    transition: 'all 0.2s'
  },
  modeButtonActive: {
    background: 'var(--color-accent)',
    color: 'white',
    borderColor: 'var(--color-accent)'
  },
  colorPicker: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  colorInputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  colorLabel: {
    fontSize: '0.875rem',
    fontWeight: '500',
    color: 'var(--color-text)'
  },
  colorInputWrapper: {
    display: 'flex',
    gap: '0.5rem',
    alignItems: 'center'
  },
  colorInput: {
    width: '40px',
    height: '40px',
    padding: 0,
    border: 'none',
    borderRadius: '0.25rem',
    cursor: 'pointer'
  },
  colorTextInput: {
    flex: 1,
    padding: '0.5rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.25rem',
    color: 'var(--color-text)',
    fontSize: '0.875rem'
  },
  palettes: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: '1rem'
  },
  paletteCard: {
    padding: '1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.5rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
    textAlign: 'center'
  },
  paletteColors: {
    display: 'flex',
    gap: '0.25rem',
    marginBottom: '0.5rem'
  },
  paletteColor: {
    flex: 1,
    height: '20px',
    borderRadius: '0.25rem'
  },
  paletteName: {
    fontSize: '0.75rem',
    fontWeight: '500',
    color: 'var(--color-text)'
  },
  messageTemplates: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    marginTop: '0.5rem'
  },
  templatesLabel: {
    fontSize: '0.75rem',
    fontWeight: '500',
    color: 'var(--color-text-muted)'
  },
  templateButton: {
    padding: '0.5rem',
    background: 'var(--color-bg)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.25rem',
    color: 'var(--color-text)',
    cursor: 'pointer',
    fontSize: '0.75rem',
    textAlign: 'left',
    transition: 'all 0.2s',
    lineHeight: 1.3
  },
  checkboxGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.875rem',
    color: 'var(--color-text)',
    cursor: 'pointer'
  },
  previewPanel: {
    display: 'flex',
    flexDirection: 'column',
    position: 'sticky',
    top: '2rem',
    height: 'fit-content'
  },
  previewHeader: {
    marginBottom: '1rem'
  },
  previewTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)',
    marginBottom: '0.25rem'
  },
  previewSubtitle: {
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)'
  },
  preview: {
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: '0.75rem',
    padding: '1.5rem',
    minHeight: '400px',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  previewSwarmHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    paddingBottom: '1rem',
    borderBottom: '1px solid var(--color-border)'
  },
  previewLogo: {
    width: '40px',
    height: '40px',
    objectFit: 'contain',
    borderRadius: '0.25rem'
  },
  previewPlaceholderLogo: {
    width: '40px',
    height: '40px',
    background: 'var(--color-border)',
    borderRadius: '0.25rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.625rem',
    color: 'var(--color-text-muted)'
  },
  previewFirmName: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  previewWelcome: {
    fontSize: '0.875rem',
    color: 'var(--color-text)',
    lineHeight: 1.5,
    padding: '0.75rem',
    background: 'var(--color-bg)',
    borderRadius: '0.5rem',
    border: '1px solid var(--color-border)'
  },
  previewAgents: {
    display: 'flex',
    gap: '0.75rem',
    justifyContent: 'center',
    flexWrap: 'wrap'
  },
  previewAgent: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem',
    border: '2px solid var(--color-border)',
    borderRadius: '0.5rem',
    background: 'var(--color-bg)'
  },
  previewAgentIcon: {
    fontSize: '1.5rem',
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  previewAgentName: {
    fontSize: '0.75rem',
    fontWeight: '500',
    color: 'var(--color-text)',
    textAlign: 'center'
  },
  previewDisclaimer: {
    fontSize: '0.625rem',
    color: 'var(--color-text-muted)',
    textAlign: 'center',
    padding: '0.5rem',
    background: 'var(--color-bg)',
    borderRadius: '0.25rem',
    border: '1px solid var(--color-border)',
    marginTop: 'auto'
  },
  secondaryButton: {
    padding: '0.5rem 1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.25rem',
    color: 'var(--color-text)',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontWeight: '500',
    transition: 'all 0.2s'
  },
  dangerButton: {
    padding: '0.5rem 1rem',
    background: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '0.25rem',
    color: '#dc2626',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontWeight: '500',
    transition: 'all 0.2s'
  }
};

export default BrandingPanel;