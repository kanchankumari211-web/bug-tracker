/**
 * Forgot Password Page
 * Allows users to request a password reset link via their registered email address.
 */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/apiClient';
import { useToast } from '../context/ToastContext';
import { 
  LayoutDashboard, 
  Mail, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  ArrowLeft 
} from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const { showToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!email.trim()) {
      const msg = 'Please provide your email address';
      setFeedback({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await apiClient('/auth/forgot-password', {
        method: 'POST',
        body: { email: email.trim() },
      });

      const successMsg =
        data.message ||
        'If an account with that email exists, a password reset link has been sent.';
      setFeedback({
        type: 'success',
        message: successMsg,
      });
      showToast(successMsg, 'success');
      setEmail('');
    } catch (err) {
      const errMsg = err.message || 'Something went wrong. Please try again later.';
      setFeedback({
        type: 'error',
        message: errMsg,
      });
      showToast(errMsg, 'error');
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
        <h1 className="text-2xl font-bold text-jira-navy tracking-tight">Reset your password</h1>
        <p className="text-sm text-jira-subtle mt-1">
          Enter your email and we'll send you a link to reset your password
        </p>
      </div>

      {/* Card Form */}
      <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-jira-border p-5 sm:p-8">
        {feedback.message && (
          <div
            className={`mb-5 flex items-start space-x-2.5 p-3.5 rounded-lg text-xs leading-relaxed ${
              feedback.type === 'error'
                ? 'bg-rose-50 border border-rose-200 text-rose-700'
                : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-600" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
              Work Email Address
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
                placeholder="name@company.com"
                className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
                autoFocus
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
                <span>Sending reset link...</span>
              </>
            ) : (
              <span>Send Password Reset Link</span>
            )}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-jira-border text-center text-xs">
          <Link
            to="/login"
            className="inline-flex items-center space-x-1.5 font-semibold text-jira-blue hover:underline"
          >
            <ArrowLeft size={14} />
            <span>Back to sign in</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
