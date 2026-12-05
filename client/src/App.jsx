/**
 * Root Application Component
 * Sets up React Router with AuthProvider, ProjectProvider, and DashboardLayout.
 */
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProjectProvider } from './context/ProjectContext';
import { ToastProvider } from './context/ToastContext';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSkeleton from './components/LoadingSkeleton';
import ServerWakeNotice from './components/ServerWakeNotice';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import ProjectsPage from './pages/ProjectsPage';
import TicketsPage from './pages/TicketsPage';
import BoardPage from './pages/BoardPage';
import NotFoundPage from './pages/NotFoundPage';

// Public Route Guard: If user is already authenticated, redirect them away from login/register to dashboard
const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-jira-bg flex items-center justify-center p-4">
        <div className="w-full max-w-xs">
          <LoadingSkeleton variant="spinner" message="Loading BugTracker..." />
        </div>
      </div>
    );
  }
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
};

// Protected Shell that injects ProjectProvider and DashboardLayout
const AuthenticatedAppLayout = () => {
  return (
    <ProjectProvider>
      <DashboardLayout />
    </ProjectProvider>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <ServerWakeNotice />
          <AuthProvider>
            <Routes>
              {/* Public Auth Routes */}
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <LoginPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicOnlyRoute>
                    <RegisterPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/forgot-password"
                element={
                  <PublicOnlyRoute>
                    <ForgotPasswordPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/reset-password/:token"
                element={
                  <PublicOnlyRoute>
                    <ResetPasswordPage />
                  </PublicOnlyRoute>
                }
              />

              {/* Protected Routes inside DashboardLayout */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AuthenticatedAppLayout />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/board" element={<BoardPage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/tickets" element={<TicketsPage />} />
                </Route>
              </Route>

              {/* Root Redirect to /dashboard */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />

              {/* Custom 404 Page for Unknown Routes */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
