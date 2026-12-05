/**
 * Reusable Loading Skeleton & Spinner Component
 * Prevents empty-content flashes across Dashboard, Projects, Tickets, Board, and Comments.
 */
import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSkeleton({ variant = 'tickets', message = 'Loading...' }) {
  if (variant === 'spinner') {
    return (
      <div className="bg-white rounded-xl p-8 sm:p-12 border border-jira-border shadow-sm text-center">
        <Loader2 className="w-8 h-8 text-jira-blue animate-spin mx-auto mb-3" aria-hidden="true" />
        <p className="text-xs font-medium text-jira-subtle">{message}</p>
      </div>
    );
  }

  if (variant === 'dashboard') {
    return (
      <div className="space-y-6 animate-pulse" aria-busy="true" aria-label={message}>
        {/* Workspace Hero Skeleton */}
        <div className="bg-white rounded-xl p-4 sm:p-6 border border-jira-border shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-2.5 flex-1">
              <div className="h-5 w-36 bg-blue-100 rounded-full" />
              <div className="h-7 w-2/3 max-w-sm bg-gray-200 rounded-lg" />
              <div className="h-3.5 w-full max-w-xl bg-gray-100 rounded" />
            </div>
            <div className="flex gap-2">
              <div className="h-8 w-24 bg-gray-200 rounded-lg" />
              <div className="h-8 w-28 bg-blue-100 rounded-lg" />
            </div>
          </div>
          <div className="pt-4 border-t border-jira-border/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-3.5 w-24 bg-gray-200 rounded" />
              <div className="flex -space-x-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="w-7 h-7 rounded-full bg-gray-200 border-2 border-white" />
                ))}
              </div>
            </div>
            <div className="h-4 w-24 bg-gray-200 rounded" />
          </div>
        </div>

        {/* Backlog Skeleton */}
        <LoadingSkeleton variant="tickets" message={message} />
      </div>
    );
  }

  if (variant === 'projects') {
    return (
      <div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse"
        aria-busy="true"
        aria-label={message}
      >
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="bg-white rounded-xl border border-jira-border p-4 sm:p-5 shadow-sm space-y-4"
          >
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded w-2/3" />
              <div className="h-3 bg-gray-100 rounded w-full" />
              <div className="h-3 bg-gray-100 rounded w-4/5" />
            </div>
            <div className="space-y-2 pt-3 border-t border-jira-border/60">
              <div className="h-3 bg-gray-100 rounded w-1/2" />
              <div className="h-3 bg-gray-100 rounded w-1/3" />
              <div className="h-3 bg-gray-100 rounded w-2/5" />
            </div>
            <div className="pt-3 border-t border-jira-border flex justify-between items-center">
              <div className="h-4 bg-blue-100 rounded w-24" />
              <div className="flex gap-1.5">
                <div className="h-7 w-7 bg-gray-100 rounded-lg" />
                <div className="h-7 w-7 bg-gray-100 rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'board') {
    return (
      <div
        className="grid grid-cols-1 lg:grid-cols-3 gap-5 animate-pulse"
        aria-busy="true"
        aria-label={message}
      >
        {[1, 2, 3].map((col) => (
          <div
            key={col}
            className="bg-white rounded-xl border border-jira-border p-4 space-y-3 min-h-[380px]"
          >
            <div className="flex items-center justify-between pb-2 border-b border-jira-border/60">
              <div className="h-4 bg-gray-200 rounded w-1/3" />
              <div className="h-5 w-7 bg-gray-200 rounded-full" />
            </div>
            <div className="h-24 bg-gray-100 rounded-xl" />
            <div className="h-24 bg-gray-100 rounded-xl" />
            <div className="h-24 bg-gray-100 rounded-xl hidden sm:block" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'comments') {
    return (
      <div className="space-y-3 animate-pulse" aria-busy="true" aria-label={message}>
        {[1, 2].map((n) => (
          <div
            key={n}
            className="p-3.5 rounded-xl border border-jira-border bg-gray-50 space-y-2.5"
          >
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-gray-200 shrink-0" />
              <div className="h-3 bg-gray-200 rounded w-32" />
            </div>
            <div className="h-3 bg-gray-200 rounded w-3/4" />
            <div className="h-3 bg-gray-100 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  // Default: 'tickets' skeleton list
  return (
    <div
      className="bg-white rounded-xl border border-jira-border p-4 sm:p-6 space-y-3 animate-pulse"
      aria-busy="true"
      aria-label={message}
    >
      {[1, 2, 3, 4].map((n) => (
        <div
          key={n}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-gray-50 rounded-lg"
        >
          <div className="space-y-2 flex-1 max-w-lg">
            <div className="h-4 bg-gray-200 rounded w-3/4" />
            <div className="h-3 bg-gray-200 rounded w-1/2" />
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="h-6 w-16 bg-gray-200 rounded-full" />
            <div className="h-6 w-20 bg-gray-200 rounded-full" />
            <div className="h-7 w-7 bg-gray-200 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
