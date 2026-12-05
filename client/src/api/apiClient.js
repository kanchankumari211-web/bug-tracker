/**
 * API Client
 * Centralized fetch wrapper for making authenticated requests to the backend REST API.
 * Automatically attaches Bearer tokens and handles expired/invalid session (401) responses.
 */
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Track active requests to surface a friendly wake-up notice if the free-tier server is cold-starting
let activeRequestsCount = 0;
let slowRequestTimer = null;
let isSlowNoticeVisible = false;

const notifySlowRequest = (active) => {
  if (isSlowNoticeVisible === active) return;
  isSlowNoticeVisible = active;
  window.dispatchEvent(new CustomEvent('api:slow', { detail: { active } }));
};

const trackRequestStart = () => {
  activeRequestsCount += 1;
  if (activeRequestsCount === 1 && !slowRequestTimer) {
    slowRequestTimer = setTimeout(() => {
      if (activeRequestsCount > 0) {
        notifySlowRequest(true);
      }
    }, 4000);
  }
};

const trackRequestEnd = () => {
  activeRequestsCount = Math.max(0, activeRequestsCount - 1);
  if (activeRequestsCount === 0) {
    if (slowRequestTimer) {
      clearTimeout(slowRequestTimer);
      slowRequestTimer = null;
    }
    notifySlowRequest(false);
  }
};

const buildApiUrl = (endpoint) => {
  const base = API_BASE_URL.trim().replace(/\/+$/, '');
  const path = String(endpoint || '').trim().replace(/^\/+/, '');
  return path ? `${base}/${path}` : base;
};

export const apiClient = async (endpoint, options = {}) => {
  const { body, headers = {}, ...customConfig } = options;

  // Retrieve stored JWT token
  const token = localStorage.getItem('bugtracker_token');

  const config = {
    method: options.method || (body ? 'POST' : 'GET'),
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...customConfig,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  const normalizedEndpoint = `/${String(endpoint || '').trim().replace(/^\/+/, '')}`;
  const url = buildApiUrl(normalizedEndpoint);

  trackRequestStart();
  try {
    const response = await fetch(url, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      // If a protected request fails with 401 (expired or invalid token), notify AuthContext to log out
      const isPublicAuthAttempt =
        normalizedEndpoint === '/auth/login' || normalizedEndpoint === '/auth/register';

      if (response.status === 401 && !isPublicAuthAttempt) {
        localStorage.removeItem('bugtracker_token');
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }

      const errorMessage = data?.message || `Request failed with status ${response.status}`;
      const apiError = new Error(errorMessage);
      apiError.status = response.status;
      throw apiError;
    }

    return data;
  } catch (err) {
    // Tag network-level failures (offline, DNS, CORS, server unreachable) so UI can offer retry
    if (err instanceof TypeError && !err.status) {
      err.isNetworkError = true;
    }
    // Only log unexpected errors cleanly; avoid noisy stack traces on expected auth failures
    if (import.meta.env.DEV) {
      console.warn(`[API Error] ${normalizedEndpoint}:`, err.message);
    }
    throw err;
  } finally {
    trackRequestEnd();
  }
};
