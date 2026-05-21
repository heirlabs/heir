import React, { useEffect, useRef, useState } from 'react';

const VoiceRecorder = ({ onRecorded, disabled }) => {
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        onRecorded?.(blob);
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (err) {
      setError('Microphone access denied');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  return (
    <div style={styles.container}>
      <button
        type="button"
        onClick={isRecording ? stopRecording : startRecording}
        disabled={disabled}
        style={{
          ...styles.button,
          background: isRecording ? '#e94c4c' : '#cfb53b',
          opacity: disabled ? 0.6 : 1,
        }}
      >
        {isRecording ? 'Stop Recording' : 'Record Voice Note'}
      </button>
      {error && <p style={styles.error}>{error}</p>}
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  button: {
    border: 'none',
    borderRadius: '10px',
    padding: '0.75rem 1rem',
    fontWeight: 600,
    color: '#111',
    cursor: 'pointer',
  },
  error: {
    margin: 0,
    fontSize: '0.8rem',
    color: '#f87171',
  },
};

export default VoiceRecorder;
