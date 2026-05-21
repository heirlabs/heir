import { API } from '../config';
import { CsrfService } from './csrf';

const GOV_DEVICE_ID_KEY = 'heir_gov_device_id';

const generateDeviceId = () => {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // ignore
  }
  return `${Math.random().toString(16).slice(2)}-${Date.now()}`;
};

const getGovDeviceId = () => {
  try {
    const existing = localStorage.getItem(GOV_DEVICE_ID_KEY);
    if (existing) return existing;
    const created = generateDeviceId();
    localStorage.setItem(GOV_DEVICE_ID_KEY, created);
    return created;
  } catch {
    // If storage is blocked, fall back to ephemeral id
    return generateDeviceId();
  }
};

export const GovAuthService = {
  user: null,

  setUser(user) {
    this.user = user;
  },

  async requestMagicLink(email) {
    const csrfHeaders = await CsrfService.getHeaders();
    const response = await fetch(`${API.URL}/api/gov/auth/magic-link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders,
      },
      credentials: 'include',
      body: JSON.stringify({ email }),
    });

    const data = await response.json().catch((error) => {
      console.error('Failed to parse magic link response:', error);
      return {};
    });
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to send login link' };
    }
    return data;
  },

  async verifyLogin(email, token) {
    const csrfHeaders = await CsrfService.getHeaders();
    const response = await fetch(`${API.URL}/api/gov/auth/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders,
      },
      credentials: 'include',
      body: JSON.stringify({
        email,
        token,
        deviceId: getGovDeviceId(),
      }),
    });

    const data = await response.json().catch((error) => {
      console.error('Failed to parse verification response:', error);
      return {};
    });
    if (data?.success) {
      this.setUser(data.user);
    }
    return data;
  },

  async checkSession() {
    try {
      let response = await fetch(`${API.URL}/api/gov/auth/me`, {
        credentials: 'include',
      });

      // If unauthorized, try to refresh token
      if (response.status === 401) {
        const csrfHeaders = await CsrfService.getHeaders();
        const refreshResponse = await fetch(`${API.URL}/api/gov/auth/refresh`, {
          method: 'POST',
          headers: csrfHeaders,
          credentials: 'include',
        });

        if (refreshResponse.ok) {
          response = await fetch(`${API.URL}/api/gov/auth/me`, {
            credentials: 'include',
          });
        } else {
          this.user = null;
          return null;
        }
      }

      if (response.ok) {
        const data = await response.json();
        this.setUser(data.user);
        return data.user;
      }

      this.user = null;
      return null;
    } catch {
      this.user = null;
      return null;
    }
  },

  async logout() {
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/gov/auth/logout`, {
        method: 'POST',
        headers: csrfHeaders,
        credentials: 'include',
      });

      this.user = null;
      CsrfService.clearToken();

      if (response.ok) return true;
      return false;
    } catch {
      this.user = null;
      CsrfService.clearToken();
      return false;
    }
  },
};


