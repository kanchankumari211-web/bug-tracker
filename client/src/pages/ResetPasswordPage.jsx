/**
 * Reset Password Page
 * Validates new password and confirms password reset using token parameter from URL.
 */
import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/apiClient';
import { useToast } from '../context/ToastContext';
import { 
  LayoutDashboard, 
  Lock, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  ArrowLeft 
} from 'lucide-react';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!password) {
      const msg = 'Please provide a new password';
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    if (password.length < 6) {
      const msg = 'Password must be at least 6 characters long';
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    if (password !== confirmPassword) {
      const msg = 'Passwords do not match';
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await apiClient(`/auth/reset-password/${token}`, {
        method: 'POST',
        body: { password },
      });

      if (data.success) {
        setSuccess(true);
        showToast('Password reset successfully!', 'success');
        setTimeout(() => {
          navigate('/login', { replace: true });
        }, 3000);
      }
    } catch (err) {
      const msg = err.message || 'Invalid or expired password reset token';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-jira-bg flex flex-col justify-center items-center px-4 py-12">
      {/* Brand Header */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center justify-center p-3 bg-jira-blue text-white rounded-xl shadow-md mb-3">
          <LayoutDashboard size={28} />
        </div>
        <h1 className="text-2xl font-bold text-jira-navy tracking-tight">Create new password</h1>
        <p className="text-sm text-jira-subtle mt-1">Your new password must be at least 6 characters</p>
      </div>

      {/* Card Form */}
      <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-jira-border p-5 sm:p-8">
        {error && (
          <div className="mb-5 flex items-start space-x-2.5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="space-y-4 text-center py-4">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 size={26} />
            </div>
            <h3 className="text-base font-bold text-jira-navy">Password Reset Successfully!</h3>
            <p className="text-xs text-jira-subtle">
              Your password has been updated. Redirecting you to the sign-in page...
            </p>
            <div className="pt-2">
              <Link
                to="/login"
                className="inline-flex items-center space-x-1.5 px-4 py-2 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
              >
                <span>Sign in now</span>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
                New Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-jira-subtle">
                  <Lock size={16} />
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-jira-subtle">
                  <Lock size={16} />
                </span>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-2.5 px-4 bg-jira-blue hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition shadow-sm flex items-center justify-center space-x-2 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Resetting password...</span>
                </>
              ) : (
                <span>Reset Password</span>
              )}
            </button>
          </form>
        )}

        {!success && (
          <div className="mt-6 pt-6 border-t border-jira-border text-center text-xs">
            <Link
              to="/login"
              className="inline-flex items-center space-x-1.5 font-semibold text-jira-blue hover:underline"
            >
              <ArrowLeft size={14} />
              <span>Back to sign in</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
