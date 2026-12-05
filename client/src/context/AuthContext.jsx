/**
 * Authentication Context & Provider
 * Manages user state, login, registration, logout, token persistence,
 * and automatic redirect-to-login when tokens expire or become invalid.
 */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiClient } from '../api/apiClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('bugtracker_token') || null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('bugtracker_token')));
  const [error, setError] = useState(null);
  const [sessionError, setSessionError] = useState(null);

  /**
   * Log out current user & clear stored auth and workspace selection
   */
  const logout = useCallback(() => {
    localStorage.removeItem('bugtracker_token');
    localStorage.removeItem('bugtracker_selected_project_id');
    setToken(null);
    setUser(null);
    setError(null);
    setSessionError(null);
  }, []);

  // Listen for 401 unauthorized events dispatched by apiClient when a token expires mid-session
  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [logout]);

  // Verify stored token on initial mount without synchronous setState in effect
  useEffect(() => {
    const savedToken = localStorage.getItem('bugtracker_token');
    if (!savedToken) return;

    let ignore = false;
    const verifyInitialSession = async () => {
      try {
        const response = await apiClient('/auth/me');
        if (ignore) return;
        if (response.success && response.user) {
          setUser(response.user);
          setToken(savedToken);
          setSessionError(null);
        } else {
          logout();
        }
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          logout();
        } else {
          setSessionError(
            err.message || 'Unable to reach the server. Please check your connection and try again.'
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    verifyInitialSession();
    return () => {
      ignore = true;
    };
  }, [logout]);

  // Explicit retry handler when session verification fails due to network error
  const loadCurrentUser = useCallback(async () => {
    const savedToken = localStorage.getItem('bugtracker_token');
    if (!savedToken) {
      setLoading(false);
      setSessionError(null);
      return;
    }

    setLoading(true);
    setSessionError(null);
    try {
      const response = await apiClient('/auth/me');
      if (response.success && response.user) {
        setUser(response.user);
        setToken(savedToken);
      } else {
        logout();
      }
    } catch (err) {
      if (err.status === 401) {
        logout();
      } else {
        setSessionError(
          err.message || 'Unable to reach the server. Please check your connection and try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [logout]);

  /**
   * Register a new user
   */
  const register = async (name, email, password, role = 'developer') => {
    setError(null);
    try {
      const data = await apiClient('/auth/register', {
        body: { name, email, password, role },
      });

      if (data.token) {
        localStorage.setItem('bugtracker_token', data.token);
        setToken(data.token);
        setUser(data.user);
      }
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  /**
   * Log in an existing user
   */
  const login = async (email, password) => {
    setError(null);
    try {
      const data = await apiClient('/auth/login', {
        body: { email, password },
      });

      if (data.token) {
        localStorage.setItem('bugtracker_token', data.token);
        setToken(data.token);
        setUser(data.user);
      }
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const value = {
    user,
    token,
    isAuthenticated: !!user,
    loading,
    error,
    sessionError,
    retrySession: loadCurrentUser,
    login,
    register,
    logout,
    clearError: () => setError(null),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom Hook to consume AuthContext cleanly
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
