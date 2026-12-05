/**
 * Confirm Delete Modal
 * Reusable confirmation popup showing the target item title before permanent deletion.
 */
import React from 'react';
import { AlertTriangle, Loader2, X, Trash2 } from 'lucide-react';

export default function ConfirmDeleteModal({
  isOpen,
  ticket,
  itemName,
  title = 'Confirm Ticket Deletion',
  promptText = 'Delete this ticket? This cannot be undone.',
  warningText = 'All comments and threaded replies on this ticket will also be permanently deleted.',
  isDeleting,
  onCancel,
  onConfirm,
}) {
  const displayName = itemName || ticket?.title;
  if (!isOpen || !displayName) return null;

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-jira-border w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-jira-border bg-rose-50/70 shrink-0">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="p-2 bg-rose-100 text-rose-600 rounded-lg shrink-0">
              <AlertTriangle size={18} aria-hidden="true" />
            </div>
            <h3 id="confirm-delete-title" className="text-sm sm:text-base font-bold text-jira-navy truncate">
              {title}
            </h3>
          </div>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="text-jira-subtle hover:text-jira-navy p-1.5 rounded-lg hover:bg-gray-100 transition shrink-0"
            aria-label="Close confirmation dialog"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-3 overflow-y-auto min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-jira-navy">
            {promptText}
          </p>
          <div className="p-3 rounded-lg bg-gray-50 border border-jira-border text-xs text-jira-navy font-medium break-words">
            {displayName}
          </div>
          {warningText && (
            <p className="text-[11px] text-jira-subtle">
              {warningText}
            </p>
          )}
        </div>

        {/* Footer Actions (tap-friendly on mobile) */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-jira-border bg-gray-50/70 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-jira-navy bg-white border border-jira-border hover:bg-gray-100 rounded-lg transition disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-60"
          >
            {isDeleting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 size={14} />
                <span>Delete</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
