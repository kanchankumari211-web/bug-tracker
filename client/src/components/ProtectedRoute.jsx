/**
 * Protected Route Component
 * Restricts access to authenticated users only; redirects unauthorized visitors to /login
 */
import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorState from './ErrorState';
import { Loader2 } from 'lucide-react';

export default function ProtectedRoute() {
  const { isAuthenticated, loading, sessionError, retrySession, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-jira-bg flex items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-3 text-center">
          <Loader2 className="w-8 h-8 text-jira-blue animate-spin" aria-hidden="true" />
          <p className="text-sm font-medium text-jira-subtle">Authenticating session...</p>
        </div>
      </div>
    );
  }

  if (sessionError) {
    return (
      <div className="min-h-screen bg-jira-bg flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-3">
          <ErrorState
            title="Could not verify your session"
            message={sessionError}
            onRetry={retrySession}
          />
          <div className="text-center">
            <button
              type="button"
              onClick={logout}
              className="text-xs font-semibold text-jira-subtle hover:text-jira-navy underline"
            >
              Sign in with a different account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // If not authenticated, redirect to /login and preserve destination in state
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
