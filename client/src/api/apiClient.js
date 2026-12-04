/**
 * API Client
 * Centralized fetch wrapper for making authenticated requests to the backend REST API.
 * Automatically attaches Bearer tokens and handles expired/invalid session (401) responses.
 */
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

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
      throw new Error(errorMessage);
    }

    return data;
  } catch (err) {
    // Only log unexpected errors cleanly; avoid noisy stack traces on expected auth failures
    if (import.meta.env.DEV) {
      console.warn(`[API Error] ${normalizedEndpoint}:`, err.message);
    }
    throw err;
  }
};
