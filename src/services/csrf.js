import { API } from '../config';

// CSRF token management
let csrfToken = null;
let lastFetchTime = 0;
const TOKEN_REFRESH_INTERVAL = 30 * 60 * 1000; // Refresh token every 30 minutes

export const CsrfService = {
  // Track if we're currently fetching to avoid duplicate requests
  fetchingPromise: null,

  // Fetch CSRF token from server
  async fetchToken(force = false) {
    // If already fetching, wait for that request
    if (this.fetchingPromise) {
      return this.fetchingPromise;
    }

    // If we have a recent token and not forcing, return it
    const now = Date.now();
    if (!force && csrfToken && (now - lastFetchTime) < TOKEN_REFRESH_INTERVAL) {
      return csrfToken;
    }

    // Start new fetch
    this.fetchingPromise = (async () => {
      try {
        const response = await fetch(`${API.URL}/api/csrf-token`, {
          credentials: 'include',
          headers: {
            'Accept': 'application/json',
          },
        });
        
        if (response.ok) {
          const data = await response.json();
          csrfToken = data.csrfToken;
          lastFetchTime = Date.now();
          return csrfToken;
        } else {
          // Log error but don't throw - allow app to continue
          console.warn('CSRF token fetch failed with status:', response.status);
          // Try to get error details
          try {
            const errorData = await response.json();
            console.warn('CSRF error details:', errorData);
          } catch (e) {
            // Ignore JSON parse error
          }
          // Clear old token on failure
          csrfToken = null;
        }
      } catch (error) {
        console.error('Failed to fetch CSRF token:', error);
        csrfToken = null;
      }
      return null;
    })();

    // Wait for fetch to complete
    const result = await this.fetchingPromise;
    // Clear the promise after completion
    this.fetchingPromise = null;
    return result;
  },

  // Get current token or fetch if not available
  async getToken() {
    if (!csrfToken) {
      await this.fetchToken();
    }
    return csrfToken;
  },

  // Clear token (on logout or error)
  clearToken() {
    csrfToken = null;
    lastFetchTime = 0;
    this.fetchingPromise = null;
  },

  // Check if token exists and is recent
  hasValidToken() {
    const now = Date.now();
    return csrfToken && (now - lastFetchTime) < TOKEN_REFRESH_INTERVAL;
  },

  // Add CSRF token to headers - throws if token unavailable
  async getHeaders(throwOnMissing = false) {
    const token = await this.getToken();
    if (!token && throwOnMissing) {
      throw new Error('CSRF token unavailable - please refresh the page');
    }
    return token ? { 'x-csrf-token': token } : {};
  },

  // Initialize CSRF token (call on app/page load)
  async initialize() {
    return this.fetchToken(true);
  },
};