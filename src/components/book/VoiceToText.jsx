import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff } from 'lucide-react';

/**
 * Voice-to-text input using the Web Speech API.
 * Provides a microphone button that appends recognized speech to a target value.
 *
 * Props:
 *   isActive - external control of recording state
 *   onTranscript(text) - called with recognized text chunks
 *   onActiveChange(active) - called when recording starts/stops
 */
const VoiceToText = ({ isActive, onTranscript, onActiveChange }) => {
  const recognitionRef = useRef(null);
  // Use refs for callbacks to avoid stale closures in the recognition event handlers
  const onTranscriptRef = useRef(onTranscript);
  const onActiveChangeRef = useRef(onActiveChange);
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);

  // Keep callback refs current
  useEffect(() => { onTranscriptRef.current = onTranscript; }, [onTranscript]);
  useEffect(() => { onActiveChangeRef.current = onActiveChange; }, [onActiveChange]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSupported(!!SpeechRecognition);

    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript;
        }
      }
      if (transcript && onTranscriptRef.current) {
        onTranscriptRef.current(transcript);
      }
    };

    recognition.onerror = (event) => {
      if (event.error !== 'no-speech') {
        console.error('Speech recognition error:', event.error);
      }
      setListening(false);
      onActiveChangeRef.current?.(false);
    };

    recognition.onend = () => {
      setListening(false);
      onActiveChangeRef.current?.(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.abort();
    };
  }, []);

  // Sync external isActive state
  useEffect(() => {
    if (!recognitionRef.current) return;

    if (isActive && !listening) {
      recognitionRef.current.start();
      setListening(true);
    } else if (!isActive && listening) {
      recognitionRef.current.stop();
      setListening(false);
    }
  }, [isActive, listening]);

  const toggle = useCallback(() => {
    if (!recognitionRef.current) return;

    if (listening) {
      recognitionRef.current.stop();
      setListening(false);
      onActiveChange?.(false);
    } else {
      recognitionRef.current.start();
      setListening(true);
      onActiveChange?.(true);
    }
  }, [listening, onActiveChange]);

  if (!supported) return null;

  return (
    <button
      type="button"
      onClick={toggle}
      title={listening ? 'Stop recording' : 'Start voice input'}
      style={{
        background: listening ? 'rgba(248,113,113,0.15)' : 'rgba(120,120,128,0.15)',
        border: `1px solid ${listening ? 'rgba(248,113,113,0.35)' : 'rgba(84,84,88,0.5)'}`,
        borderRadius: 8,
        padding: '0.5rem',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: listening ? '#f87171' : 'rgba(235,235,245,0.60)',
        transition: 'all 0.2s'
      }}
    >
      {listening ? <MicOff size={18} /> : <Mic size={18} />}
    </button>
  );
};

export default VoiceToText;
