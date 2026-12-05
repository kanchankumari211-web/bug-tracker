/**
 * Toast Context & Provider
 * Provides consistent, auto-dismissing toast notifications across all pages and modals.
 */
import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  /**
   * Show an auto-dismissing toast notification
   * @param {string} message - Toast text
   * @param {'success'|'error'|'info'} type - Visual style
   * @param {number} duration - Auto-dismiss delay in ms
   */
  const showToast = useCallback(
    (message, type = 'success', duration = 4500) => {
      if (!message) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);

      const timer = setTimeout(() => {
        dismissToast(id);
      }, duration);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}

      {/* Consistent Global Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-atomic="true"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 sm:w-96 z-[80] flex flex-col gap-2 pointer-events-none"
        >
          {toasts.map((toast) => {
            const isError = toast.type === 'error';
            const isInfo = toast.type === 'info';

            return (
              <div
                key={toast.id}
                role="status"
                className={`pointer-events-auto flex items-center justify-between gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold animate-in slide-in-from-bottom-3 duration-200 ${
                  isError
                    ? 'bg-rose-600 text-white border-rose-700'
                    : isInfo
                    ? 'bg-blue-700 text-white border-blue-800'
                    : 'bg-jira-navy text-white border-jira-navy/80'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {isError ? (
                    <AlertCircle size={16} className="text-rose-200 shrink-0" aria-hidden="true" />
                  ) : isInfo ? (
                    <Info size={16} className="text-blue-200 shrink-0" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" aria-hidden="true" />
                  )}
                  <span className="break-words min-w-0">{toast.message}</span>
                </div>

                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="p-1 rounded-md opacity-80 hover:opacity-100 hover:bg-white/15 transition shrink-0"
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
