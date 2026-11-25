/**
 * Protected Route Component
 * Restricts access to authenticated users only; redirects unauthorized visitors to /login
 */
import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-jira-bg flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <Loader2 className="w-8 h-8 text-jira-blue animate-spin" />
          <p className="text-sm font-medium text-jira-subtle">Authenticating session...</p>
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
