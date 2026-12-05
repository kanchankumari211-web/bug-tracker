/**
 * Register Page
 * User registration form with name, email, password, and role selection.
 */
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LayoutDashboard, Lock, Mail, User, AlertCircle, Loader2, Shield } from 'lucide-react';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('developer');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    if (!name.trim() || !email.trim() || !password) {
      const msg = 'Please complete all required fields';
      setLocalError(msg);
      showToast(msg, 'error');
      return;
    }

    if (password.length < 6) {
      const msg = 'Password must be at least 6 characters long';
      setLocalError(msg);
      showToast(msg, 'error');
      return;
    }

    if (password !== confirmPassword) {
      const msg = 'Passwords do not match';
      setLocalError(msg);
      showToast(msg, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password, role);
      showToast('Account created! Welcome to BugTracker.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.message || 'Registration failed. Please try again.';
      setLocalError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-jira-bg flex flex-col justify-center items-center px-4 py-10 sm:py-12">
      {/* Brand Header */}
      <div className="mb-6 sm:mb-8 text-center">
        <div className="inline-flex items-center justify-center p-3 bg-jira-blue text-white rounded-xl shadow-md mb-3">
          <LayoutDashboard size={28} aria-hidden="true" />
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-jira-navy tracking-tight">Create your account</h1>
        <p className="text-xs sm:text-sm text-jira-subtle mt-1">Get started tracking issues with your team</p>
      </div>

      {/* Registration Card */}
      <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-jira-border p-5 sm:p-8">
        {localError && (
          <div className="mb-5 flex items-start space-x-2.5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{localError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-jira-subtle">
                <User size={16} />
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
              Work Email
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-jira-subtle">
                <Mail size={16} />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@company.com"
                className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
                Password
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
                  placeholder="Min 6 chars"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
                Confirm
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
                  placeholder="Repeat pass"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
              Role
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-jira-subtle">
                <Shield size={16} />
              </span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition appearance-none"
              >
                <option value="developer">Developer</option>
                <option value="manager">Project Manager</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-3 py-2.5 px-4 bg-jira-blue hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition shadow-sm flex items-center justify-center space-x-2 disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-jira-border text-center text-xs text-jira-subtle">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-jira-blue hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
