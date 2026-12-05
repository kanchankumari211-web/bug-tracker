/**
 * Server Wake Notice
 * Displays a non-blocking banner when an API request exceeds 4 seconds,
 * informing users on free-tier hosting (Render) that the server is waking up.
 */
import React, { useState, useEffect } from 'react';
import { Loader2, Server } from 'lucide-react';

export default function ServerWakeNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleSlowApi = (e) => {
      setVisible(Boolean(e.detail?.active));
    };

    window.addEventListener('api:slow', handleSlowApi);
    return () => window.removeEventListener('api:slow', handleSlowApi);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[90] w-[calc(100%-1.5rem)] max-w-md pointer-events-none animate-in fade-in duration-200"
    >
      <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 shadow-md text-xs font-medium">
        <Loader2 size={15} className="animate-spin text-amber-600 shrink-0" aria-hidden="true" />
        <Server size={14} className="text-amber-600 shrink-0 hidden sm:block" aria-hidden="true" />
        <span className="leading-snug">
          Waking up the server, this can take up to a minute on the free plan...
        </span>
      </div>
    </div>
  );
}
