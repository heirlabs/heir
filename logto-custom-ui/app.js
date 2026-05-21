/**
 * HEIR Custom Logto Sign-In UI
 * Interacts with Logto Experience API
 */

// API base URL - same origin as this UI is hosted
const API_BASE = window.location.origin;

// Social connector IDs (will be fetched from Logto config)
let socialConnectors = {
  google: null,
  apple: null,
  twitter: null
};

// State
let currentEmail = '';
let verificationId = '';

// DOM Elements
const emailForm = document.getElementById('email-form');
const codeForm = document.getElementById('code-form');
const emailInput = document.getElementById('email');
const codeInput = document.getElementById('code');
const emailDisplay = document.getElementById('email-display');
const errorMessage = document.getElementById('error-message');
const sendCodeBtn = document.getElementById('send-code-btn');
const verifyBtn = document.getElementById('verify-btn');
const backBtn = document.getElementById('back-btn');
const googleBtn = document.getElementById('google-btn');
const appleBtn = document.getElementById('apple-btn');
const twitterBtn = document.getElementById('twitter-btn');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadSignInExperience();
  setupEventListeners();
  
  // Check for social callback
  handleSocialCallback();
});

// Load sign-in experience config to get connector IDs
async function loadSignInExperience() {
  try {
    const response = await fetch(`${API_BASE}/api/.well-known/sign-in-exp`);
    if (response.ok) {
      const config = await response.json();
      
      // Extract social connector IDs
      if (config.socialConnectors) {
        config.socialConnectors.forEach(connector => {
          const target = connector.target?.toLowerCase() || '';
          if (target.includes('google')) {
            socialConnectors.google = connector.id;
          } else if (target.includes('apple')) {
            socialConnectors.apple = connector.id;
          } else if (target.includes('twitter') || target.includes('x')) {
            socialConnectors.twitter = connector.id;
          }
        });
      }
      
      // Hide unavailable social buttons
      if (!socialConnectors.google) googleBtn.style.display = 'none';
      if (!socialConnectors.apple) appleBtn.style.display = 'none';
      if (!socialConnectors.twitter) twitterBtn.style.display = 'none';
    }
  } catch (error) {
    console.warn('Could not load sign-in experience config:', error);
  }
}

// Setup event listeners
function setupEventListeners() {
  emailForm.addEventListener('submit', handleEmailSubmit);
  codeForm.addEventListener('submit', handleCodeSubmit);
  backBtn.addEventListener('click', showEmailForm);
  googleBtn.addEventListener('click', () => handleSocialSignIn('google'));
  appleBtn.addEventListener('click', () => handleSocialSignIn('apple'));
  twitterBtn.addEventListener('click', () => handleSocialSignIn('twitter'));
  
  // Auto-format code input
  codeInput.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
    
    // Auto-submit when 6 digits entered
    if (e.target.value.length === 6) {
      handleCodeSubmit(new Event('submit'));
    }
  });
}

// Show error message
function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove('hidden');
}

// Hide error message
function hideError() {
  errorMessage.classList.add('hidden');
}

// Set button loading state
function setLoading(button, loading) {
  if (loading) {
    button.classList.add('loading');
    button.disabled = true;
  } else {
    button.classList.remove('loading');
    button.disabled = false;
  }
}

// Show email form
function showEmailForm() {
  codeForm.classList.add('hidden');
  emailForm.classList.remove('hidden');
  emailInput.focus();
  hideError();
}

// Show code form
function showCodeForm() {
  emailForm.classList.add('hidden');
  codeForm.classList.remove('hidden');
  emailDisplay.textContent = currentEmail;
  codeInput.value = '';
  codeInput.focus();
  hideError();
}

// Initialize sign-in interaction
async function initInteraction() {
  const response = await fetch(`${API_BASE}/api/experience`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      interactionEvent: 'SignIn'
    })
  });
  
  if (!response.ok) {
    throw new Error('Failed to initialize sign-in');
  }
}

// Handle email form submit
async function handleEmailSubmit(e) {
  e.preventDefault();
  hideError();
  
  const email = emailInput.value.trim().toLowerCase();
  if (!email) return;
  
  currentEmail = email;
  setLoading(sendCodeBtn, true);
  
  try {
    // Initialize interaction
    await initInteraction();
    
    // Send verification code
    const response = await fetch(`${API_BASE}/api/experience/verification/verification-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        identifier: { type: 'email', value: email },
        interactionEvent: 'SignIn'
      })
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to send verification code');
    }
    
    showCodeForm();
  } catch (error) {
    console.error('Email submit error:', error);
    showError(error.message || 'Failed to send verification code. Please try again.');
  } finally {
    setLoading(sendCodeBtn, false);
  }
}

// Handle code form submit
async function handleCodeSubmit(e) {
  e.preventDefault();
  hideError();
  
  const code = codeInput.value.trim();
  if (code.length !== 6) return;
  
  setLoading(verifyBtn, true);
  
  try {
    // Verify code
    const verifyResponse = await fetch(`${API_BASE}/api/experience/verification/verification-code/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        identifier: { type: 'email', value: currentEmail },
        verificationCode: code
      })
    });
    
    if (!verifyResponse.ok) {
      const error = await verifyResponse.json().catch(() => ({}));
      throw new Error(error.message || 'Invalid or expired code');
    }
    
    const verifyData = await verifyResponse.json();
    verificationId = verifyData.verificationId;
    
    // Identify user
    const identifyResponse = await fetch(`${API_BASE}/api/experience/identification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        identifier: { type: 'email', value: currentEmail },
        verificationId: verificationId
      })
    });
    
    if (!identifyResponse.ok) {
      const error = await identifyResponse.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to identify user');
    }
    
    // Submit interaction
    const submitResponse = await fetch(`${API_BASE}/api/experience/submit`, {
      method: 'POST',
      credentials: 'include'
    });
    
    if (!submitResponse.ok) {
      const error = await submitResponse.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to complete sign-in');
    }
    
    const submitData = await submitResponse.json();
    
    // Redirect
    if (submitData.redirectTo) {
      window.location.href = submitData.redirectTo;
    }
  } catch (error) {
    console.error('Code verification error:', error);
    showError(error.message || 'Invalid code. Please try again.');
    codeInput.value = '';
    codeInput.focus();
  } finally {
    setLoading(verifyBtn, false);
  }
}

// Handle social sign-in
async function handleSocialSignIn(provider) {
  hideError();
  
  const connectorId = socialConnectors[provider];
  if (!connectorId) {
    showError(`${provider} sign-in is not available`);
    return;
  }
  
  const button = document.getElementById(`${provider}-btn`);
  setLoading(button, true);
  
  try {
    // Initialize interaction
    await initInteraction();
    
    // Get redirect URI for this page
    const redirectUri = `${window.location.origin}${window.location.pathname}`;
    const state = generateState();
    
    // Store state for verification
    sessionStorage.setItem('logto_social_state', state);
    sessionStorage.setItem('logto_social_connector', connectorId);
    
    // Get authorization URL
    const response = await fetch(`${API_BASE}/api/experience/verification/social/${connectorId}/authorization-uri`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        redirectUri: redirectUri,
        state: state
      })
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to start social sign-in');
    }
    
    const data = await response.json();
    
    // Redirect to social provider
    if (data.authorizationUri) {
      window.location.href = data.authorizationUri;
    }
  } catch (error) {
    console.error('Social sign-in error:', error);
    showError(error.message || 'Failed to start sign-in. Please try again.');
    setLoading(button, false);
  }
}

// Handle social callback
async function handleSocialCallback() {
  const urlParams = new URLSearchParams(window.location.search);
  
  // Check if this is a callback
  if (!urlParams.has('code') && !urlParams.has('error')) {
    return;
  }
  
  // Check for error
  if (urlParams.has('error')) {
    showError(urlParams.get('error_description') || 'Social sign-in failed');
    // Clean URL
    window.history.replaceState({}, '', window.location.pathname);
    return;
  }
  
  const connectorId = sessionStorage.getItem('logto_social_connector');
  if (!connectorId) {
    return;
  }
  
  // Show loading state
  document.querySelector('.card').innerHTML = `
    <div class="logo-container">
      <img src="./logo.png" alt="HEIR" class="logo">
    </div>
    <h1 class="title" style="margin-bottom: 16px;">Completing sign-in...</h1>
    <div style="display: flex; justify-content: center;">
      <svg class="spinner" viewBox="0 0 24 24" style="width: 32px; height: 32px; color: #cfb53b;">
        <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" fill="none" stroke-dasharray="60 30"/>
      </svg>
    </div>
  `;
  
  try {
    // DO NOT call initInteraction() here - the session already exists from before the redirect
    // Calling it again would create a new session and lose the original one
    
    // Verify social identity
    const connectorData = Object.fromEntries(urlParams);
    
    const verifyResponse = await fetch(`${API_BASE}/api/experience/verification/social/${connectorId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ connectorData })
    });
    
    if (!verifyResponse.ok) {
      throw new Error('Social verification failed');
    }
    
    const verifyData = await verifyResponse.json();
    
    // Identify user
    const identifyResponse = await fetch(`${API_BASE}/api/experience/identification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        verificationId: verifyData.verificationId
      })
    });
    
    if (!identifyResponse.ok) {
      throw new Error('Failed to identify user');
    }
    
    // Submit
    const submitResponse = await fetch(`${API_BASE}/api/experience/submit`, {
      method: 'POST',
      credentials: 'include'
    });
    
    if (!submitResponse.ok) {
      throw new Error('Failed to complete sign-in');
    }
    
    const submitData = await submitResponse.json();
    
    // Clean up
    sessionStorage.removeItem('logto_social_state');
    sessionStorage.removeItem('logto_social_connector');
    
    // Redirect
    if (submitData.redirectTo) {
      window.location.href = submitData.redirectTo;
    }
  } catch (error) {
    console.error('Social callback error:', error);
    // Reload page to show error
    window.location.href = window.location.pathname + '?error=social_failed';
  }
}

// Generate random state for OAuth
function generateState() {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}
