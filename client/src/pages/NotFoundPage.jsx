/**
 * Custom 404 Not Found Page
 * Shown for any unknown client-side route instead of silently redirecting.
 */
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, ArrowLeft, Home, LogIn } from 'lucide-react';

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-jira-bg flex flex-col justify-center items-center px-4 py-12 text-center">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-jira-border p-6 sm:p-10 space-y-5">
        <div className="inline-flex items-center justify-center p-3 bg-blue-50 text-jira-blue rounded-xl border border-blue-200">
          <LayoutDashboard size={28} aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-jira-subtle uppercase tracking-wider">
            Error 404
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-jira-navy tracking-tight">
            Page not found
          </h1>
          <p className="text-xs sm:text-sm text-jira-subtle leading-relaxed">
            The page you are looking for does not exist or may have been moved.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-jira-border text-jira-navy text-xs font-semibold rounded-lg hover:bg-gray-50 transition"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Go Back</span>
          </button>

          {isAuthenticated ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
            >
              <Home size={14} aria-hidden="true" />
              <span>Go to Dashboard</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
            >
              <LogIn size={14} aria-hidden="true" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
