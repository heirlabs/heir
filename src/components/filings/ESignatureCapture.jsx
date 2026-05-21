import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Pen, Check, X, RefreshCw, Download, Shield, 
  User, Calendar, AlertCircle, FileText, Signature
} from 'lucide-react';

/**
 * E-Signature Capture Component
 * 
 * Provides multiple signature capture methods:
 * 1. Type your name (converts to signature font)
 * 2. Draw signature with mouse/touch
 * 3. Upload signature image
 * 
 * Can be integrated with DocuSign or HelloSign APIs when needed.
 */

// Signature fonts (web-safe fonts that look like handwriting)
const SIGNATURE_FONTS = [
  { id: 'dancing', name: 'Dancing Script', style: "'Dancing Script', cursive" },
  { id: 'sacramento', name: 'Sacramento', style: "'Sacramento', cursive" },
  { id: 'great-vibes', name: 'Great Vibes', style: "'Great Vibes', cursive" },
  { id: 'pacifico', name: 'Pacifico', style: "'Pacifico', cursive" }
];

function ESignatureCapture({ 
  signerName,
  signerTitle,
  documentTitle,
  onSignatureComplete,
  onCancel,
  required = true 
}) {
  const [mode, setMode] = useState('type'); // 'type', 'draw', 'upload'
  const [typedSignature, setTypedSignature] = useState(signerName || '');
  const [selectedFont, setSelectedFont] = useState(SIGNATURE_FONTS[0].id);
  const [signatureData, setSignatureData] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const canvasRef = useRef(null);
  const [canvasContext, setCanvasContext] = useState(null);

  // Initialize canvas context
  const initCanvas = useCallback((canvas) => {
    if (canvas) {
      canvasRef.current = canvas;
      const ctx = canvas.getContext('2d');
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1a1a2e';
      setCanvasContext(ctx);
    }
  }, []);

  // Drawing handlers
  const startDrawing = (e) => {
    if (!canvasContext) return;
    setIsDrawing(true);
    const { x, y } = getCoordinates(e);
    canvasContext.beginPath();
    canvasContext.moveTo(x, y);
  };

  const draw = (e) => {
    if (!isDrawing || !canvasContext) return;
    const { x, y } = getCoordinates(e);
    canvasContext.lineTo(x, y);
    canvasContext.stroke();
  };

  const stopDrawing = () => {
    if (!canvasContext) return;
    setIsDrawing(false);
    canvasContext.closePath();
    // Save signature data
    if (canvasRef.current) {
      setSignatureData(canvasRef.current.toDataURL('image/png'));
    }
  };

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    
    if (e.touches) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      };
    }
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const clearCanvas = () => {
    if (canvasContext && canvasRef.current) {
      canvasContext.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      setSignatureData(null);
    }
  };

  // Generate typed signature as image
  const generateTypedSignature = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 150;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const font = SIGNATURE_FONTS.find(f => f.id === selectedFont);
    ctx.font = `48px ${font?.style || 'cursive'}`;
    ctx.fillStyle = '#1a1a2e';
    ctx.textBaseline = 'middle';
    ctx.fillText(typedSignature, 20, 75);
    
    return canvas.toDataURL('image/png');
  };

  // Handle file upload
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setSignatureData(event.target?.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Complete signature
  const handleComplete = () => {
    let finalSignature = signatureData;
    
    if (mode === 'type' && typedSignature.trim()) {
      finalSignature = generateTypedSignature();
    }
    
    if (!finalSignature && mode !== 'type') {
      return;
    }

    onSignatureComplete({
      signatureData: finalSignature || generateTypedSignature(),
      signerName: typedSignature || signerName,
      signerTitle,
      signedAt: new Date().toISOString(),
      method: mode,
      agreement: agreed
    });
  };

  const isValid = () => {
    if (!agreed) return false;
    if (mode === 'type') return typedSignature.trim().length > 0;
    if (mode === 'draw') return signatureData !== null;
    if (mode === 'upload') return signatureData !== null;
    return false;
  };

  const styles = {
    container: {
      background: 'var(--color-surface)',
      borderRadius: '20px',
      border: '1px solid var(--color-border)',
      padding: '1.5rem',
      maxWidth: '600px',
      margin: '0 auto'
    },
    header: {
      marginBottom: '1.5rem',
      textAlign: 'center'
    },
    title: {
      fontSize: '1.25rem',
      fontWeight: '600',
      color: 'var(--color-text)',
      marginBottom: '0.5rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.5rem'
    },
    subtitle: {
      fontSize: '0.9rem',
      color: 'var(--color-text-muted)'
    },
    documentInfo: {
      background: 'rgba(59, 130, 246, 0.1)',
      border: '1px solid rgba(59, 130, 246, 0.2)',
      borderRadius: '12px',
      padding: '1rem',
      marginBottom: '1.5rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem'
    },
    modeSelector: {
      display: 'flex',
      gap: '0.5rem',
      marginBottom: '1.5rem'
    },
    modeButton: {
      flex: 1,
      padding: '0.75rem',
      borderRadius: '10px',
      border: '1px solid var(--color-border)',
      background: 'var(--color-surface)',
      color: 'var(--color-text-muted)',
      fontSize: '0.85rem',
      fontWeight: '500',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.5rem',
      transition: 'all 0.2s ease'
    },
    modeButtonActive: {
      background: 'rgba(207, 181, 59, 0.1)',
      borderColor: '#cfb53b',
      color: '#cfb53b'
    },
    signatureArea: {
      background: 'white',
      borderRadius: '12px',
      padding: '1rem',
      marginBottom: '1rem',
      minHeight: '150px'
    },
    input: {
      width: '100%',
      padding: '1rem',
      fontSize: '1.5rem',
      border: 'none',
      outline: 'none',
      textAlign: 'center',
      background: 'transparent'
    },
    canvas: {
      width: '100%',
      height: '150px',
      cursor: 'crosshair',
      touchAction: 'none'
    },
    fontSelector: {
      display: 'flex',
      gap: '0.5rem',
      marginTop: '0.75rem',
      flexWrap: 'wrap'
    },
    fontButton: {
      padding: '0.5rem 1rem',
      borderRadius: '8px',
      border: '1px solid rgba(0, 0, 0, 0.1)',
      background: 'rgba(0, 0, 0, 0.02)',
      cursor: 'pointer',
      fontSize: '0.9rem',
      transition: 'all 0.2s ease'
    },
    fontButtonActive: {
      borderColor: '#cfb53b',
      background: 'rgba(207, 181, 59, 0.1)'
    },
    agreementBox: {
      background: 'var(--color-surface)',
      borderRadius: '12px',
      padding: '1rem',
      marginTop: '1.5rem',
      display: 'flex',
      gap: '0.75rem',
      alignItems: 'flex-start'
    },
    checkbox: {
      width: '20px',
      height: '20px',
      borderRadius: '4px',
      border: '2px solid var(--color-border-strong)',
      background: 'transparent',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      marginTop: '2px'
    },
    checkboxChecked: {
      background: '#cfb53b',
      borderColor: '#cfb53b'
    },
    agreementText: {
      fontSize: '0.85rem',
      color: 'var(--color-text-muted)',
      lineHeight: 1.5
    },
    footer: {
      display: 'flex',
      gap: '1rem',
      marginTop: '1.5rem'
    },
    button: {
      flex: 1,
      padding: '0.875rem',
      borderRadius: '12px',
      fontSize: '0.95rem',
      fontWeight: '600',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.5rem',
      transition: 'all 0.2s ease',
      border: 'none'
    },
    primaryButton: {
      background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
      color: '#0a0a0a'
    },
    secondaryButton: {
      background: 'var(--color-surface)',
      color: 'var(--color-text)',
      border: '1px solid var(--color-border)'
    },
    disabledButton: {
      opacity: 0.5,
      cursor: 'not-allowed'
    },
    clearButton: {
      background: 'rgba(239, 68, 68, 0.1)',
      border: '1px solid rgba(239, 68, 68, 0.3)',
      borderRadius: '8px',
      padding: '0.5rem 1rem',
      color: '#ef4444',
      fontSize: '0.8rem',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '0.25rem'
    },
    uploadArea: {
      border: '2px dashed rgba(0, 0, 0, 0.2)',
      borderRadius: '10px',
      padding: '2rem',
      textAlign: 'center',
      cursor: 'pointer'
    },
    uploadedImage: {
      maxWidth: '100%',
      maxHeight: '120px',
      objectFit: 'contain'
    },
    securityNote: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      fontSize: '0.75rem',
      color: 'var(--color-text-subtle)',
      marginTop: '1rem',
      justifyContent: 'center'
    }
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <h3 style={styles.title}>
          <Pen size={22} color="#cfb53b" />
          Electronic Signature
        </h3>
        <p style={styles.subtitle}>
          Sign electronically to authorize this filing
        </p>
      </div>

      {/* Document Info */}
      {documentTitle && (
        <div style={styles.documentInfo}>
          <FileText size={20} color="#3b82f6" />
          <div>
            <div style={{ fontWeight: '500', color: 'var(--color-text)', fontSize: '0.9rem' }}>
              {documentTitle}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
              {signerName && `Signing as: ${signerName}`}
              {signerTitle && ` (${signerTitle})`}
            </div>
          </div>
        </div>
      )}

      {/* Mode Selector */}
      <div style={styles.modeSelector}>
        <button
          style={{
            ...styles.modeButton,
            ...(mode === 'type' ? styles.modeButtonActive : {})
          }}
          onClick={() => setMode('type')}
        >
          <User size={16} />
          Type
        </button>
        <button
          style={{
            ...styles.modeButton,
            ...(mode === 'draw' ? styles.modeButtonActive : {})
          }}
          onClick={() => { setMode('draw'); clearCanvas(); }}
        >
          <Pen size={16} />
          Draw
        </button>
        <button
          style={{
            ...styles.modeButton,
            ...(mode === 'upload' ? styles.modeButtonActive : {})
          }}
          onClick={() => setMode('upload')}
        >
          <Download size={16} style={{ transform: 'rotate(180deg)' }} />
          Upload
        </button>
      </div>

      {/* Signature Area */}
      <div style={styles.signatureArea}>
        {mode === 'type' && (
          <div>
            <input
              type="text"
              style={{
                ...styles.input,
                fontFamily: SIGNATURE_FONTS.find(f => f.id === selectedFont)?.style || 'cursive'
              }}
              value={typedSignature}
              onChange={(e) => setTypedSignature(e.target.value)}
              placeholder="Type your full name"
            />
            <div style={styles.fontSelector}>
              {SIGNATURE_FONTS.map(font => (
                <button
                  key={font.id}
                  style={{
                    ...styles.fontButton,
                    fontFamily: font.style,
                    ...(selectedFont === font.id ? styles.fontButtonActive : {})
                  }}
                  onClick={() => setSelectedFont(font.id)}
                >
                  {signerName?.split(' ')[0] || 'Sample'}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'draw' && (
          <div>
            <canvas
              ref={initCanvas}
              width={500}
              height={150}
              style={styles.canvas}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
              <button style={styles.clearButton} onClick={clearCanvas}>
                <RefreshCw size={14} />
                Clear
              </button>
            </div>
          </div>
        )}

        {mode === 'upload' && (
          <div>
            {signatureData ? (
              <div style={{ textAlign: 'center' }}>
                <img src={signatureData} alt="Signature" style={styles.uploadedImage} />
                <button 
                  style={{ ...styles.clearButton, marginTop: '0.5rem' }} 
                  onClick={() => setSignatureData(null)}
                >
                  <X size={14} />
                  Remove
                </button>
              </div>
            ) : (
              <label style={styles.uploadArea}>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
                <Download size={32} color="rgba(0, 0, 0, 0.3)" style={{ transform: 'rotate(180deg)' }} />
                <p style={{ color: 'rgba(0, 0, 0, 0.5)', marginTop: '0.5rem' }}>
                  Click to upload signature image
                </p>
              </label>
            )}
          </div>
        )}
      </div>

      {/* Agreement */}
      <div style={styles.agreementBox}>
        <div 
          style={{
            ...styles.checkbox,
            ...(agreed ? styles.checkboxChecked : {})
          }}
          onClick={() => setAgreed(!agreed)}
        >
          {agreed && <Check size={14} color="#0a0a0a" />}
        </div>
        <div style={styles.agreementText}>
          I agree that this electronic signature represents my legal signature and has the 
          same validity as a handwritten signature. I authorize this document to be filed 
          on my behalf.
        </div>
      </div>

      {/* Footer */}
      <div style={styles.footer}>
        {onCancel && (
          <button
            style={{ ...styles.button, ...styles.secondaryButton }}
            onClick={onCancel}
          >
            <X size={18} />
            Cancel
          </button>
        )}
        <button
          style={{
            ...styles.button,
            ...styles.primaryButton,
            ...(!isValid() ? styles.disabledButton : {})
          }}
          onClick={handleComplete}
          disabled={!isValid()}
        >
          <Check size={18} />
          Sign Document
        </button>
      </div>

      {/* Security Note */}
      <div style={styles.securityNote}>
        <Shield size={14} />
        Your signature is securely processed and stored
      </div>
    </div>
  );
}

export default ESignatureCapture;
