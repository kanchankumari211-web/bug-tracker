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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * Log out current user & clear stored auth and workspace selection
   */
  const logout = useCallback(() => {
    localStorage.removeItem('bugtracker_token');
    localStorage.removeItem('bugtracker_selected_project_id');
    setToken(null);
    setUser(null);
    setError(null);
  }, []);

  // Listen for 401 unauthorized events dispatched by apiClient when a token expires mid-session
  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [logout]);

  // Check and restore active user session on initial load / page refresh
  useEffect(() => {
    const loadCurrentUser = async () => {
      const savedToken = localStorage.getItem('bugtracker_token');
      if (!savedToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await apiClient('/auth/me');
        if (response.success && response.user) {
          setUser(response.user);
          setToken(savedToken);
        } else {
          // Token is invalid/expired
          logout();
        }
      } catch (err) {
        console.warn('Session verification failed:', err.message);
        logout();
      } finally {
        setLoading(false);
      }
    };

    loadCurrentUser();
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
