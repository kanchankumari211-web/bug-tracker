/**
 * Reusable Error State & Retry Component
 * Displays friendly network/API error messages with a clear Retry action.
 */
import React from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';

export default function ErrorState({
  title = 'Unable to load data',
  message = 'A network or server error occurred. Please check your connection and try again.',
  onRetry,
  retrying = false,
  compact = false,
}) {
  if (compact) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-2 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs"
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <WifiOff size={15} className="shrink-0" aria-hidden="true" />
          <span className="break-words min-w-0">{message}</span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-100 font-semibold transition shrink-0 disabled:opacity-60"
          >
            <RefreshCw size={12} className={retrying ? 'animate-spin' : ''} />
            <span>{retrying ? 'Retrying...' : 'Retry'}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="bg-white rounded-xl p-6 sm:p-10 border border-rose-200 shadow-sm text-center min-w-0"
    >
      <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
        <WifiOff size={22} aria-hidden="true" />
      </div>
      <h3 className="text-base font-bold text-jira-navy mb-1">{title}</h3>
      <p className="text-xs text-jira-subtle max-w-md mx-auto mb-5 leading-relaxed break-words">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-60"
        >
          <RefreshCw size={14} className={retrying ? 'animate-spin' : ''} />
          <span>{retrying ? 'Retrying...' : 'Try Again'}</span>
        </button>
      )}
    </div>
  );
}
