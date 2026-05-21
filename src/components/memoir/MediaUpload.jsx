import React, { useState } from 'react';
import { Upload, Image as ImageIcon, Video } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';
import VoiceRecorder from './VoiceRecorder';

const MediaUpload = ({ onUploaded }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);

  const uploadFile = async (file) => {
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const headers = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/memoir/media/upload`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to upload media');
      }
      onUploaded?.(data.media);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleVoiceRecorded = async (blob) => {
    const file = new File([blob], 'voice-note.webm', { type: blob.type });
    await uploadFile(file);
  };

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <Upload size={18} />
        <div>
          <h3 style={styles.title}>Upload Memories</h3>
          <p style={styles.subtitle}>Add photos, videos, and voice notes.</p>
        </div>
      </div>

      <div style={styles.actions}>
        <label style={styles.uploadButton}>
          <ImageIcon size={16} />
          <span>Photo</span>
          <input
            type="file"
            accept="image/*"
            onChange={(event) => uploadFile(event.target.files?.[0])}
            style={styles.input}
          />
        </label>
        <label style={styles.uploadButton}>
          <Video size={16} />
          <span>Video</span>
          <input
            type="file"
            accept="video/*"
            onChange={(event) => uploadFile(event.target.files?.[0])}
            style={styles.input}
          />
        </label>
      </div>

      <VoiceRecorder onRecorded={handleVoiceRecorded} disabled={isUploading} />

      {isUploading && <p style={styles.status}>Uploading...</p>}
      {error && <p style={styles.error}>{error}</p>}
    </div>
  );
};

const styles = {
  card: {
    background: 'var(--color-surface)',
    borderRadius: '16px',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  header: {
    display: 'flex',
    gap: '0.75rem',
    alignItems: 'center',
  },
  title: {
    margin: 0,
    fontSize: '1rem',
  },
  subtitle: {
    margin: 0,
    opacity: 0.7,
    fontSize: '0.85rem',
  },
  actions: {
    display: 'flex',
    gap: '0.75rem',
  },
  uploadButton: {
    flex: 1,
    borderRadius: '12px',
    padding: '0.75rem',
    background: 'var(--color-surface)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    cursor: 'pointer',
    justifyContent: 'center',
  },
  input: {
    display: 'none',
  },
  status: {
    margin: 0,
    fontSize: '0.85rem',
    opacity: 0.8,
  },
  error: {
    margin: 0,
    fontSize: '0.85rem',
    color: '#f87171',
  },
};

export default MediaUpload;
