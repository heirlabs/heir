import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LoginModal from '../components/LoginModal';

export default function GetStarted() {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(true);
  const navigate = useNavigate();

  // Check if already logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      navigate('/estate');
    }
  }, [navigate]);

  const handleClose = () => {
    setIsLoginModalOpen(false);
    navigate('/');
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#000',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      <LoginModal isOpen={isLoginModalOpen} onClose={handleClose} />
    </div>
  );
}
