/**
 * Edit Project Modal
 * Allows project owner to rename or update description.
 */
import React, { useState } from 'react';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { X, Edit3, AlertCircle, Loader2 } from 'lucide-react';

export default function EditProjectModal({ isOpen, project, onClose, onSuccess }) {
  const [title, setTitle] = useState(project?.title || '');
  const [description, setDescription] = useState(project?.description || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { updateProject } = useProjects();
  const { showToast } = useToast();

  if (!isOpen || !project) return null;

  const handleClose = () => {
    setError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Project title is required');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await updateProject(project._id, {
        title: title.trim(),
        description: description.trim(),
      });
      showToast(`Project "${updated?.title || title.trim()}" updated`, 'success');
      if (onSuccess) onSuccess(updated);
      onClose();
    } catch (err) {
      const msg = err.message || 'Failed to update project';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-project-title"
    >
      <div className="bg-white rounded-xl shadow-xl border border-jira-border w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-jira-border bg-gray-50/50">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="p-2 bg-amber-100 text-amber-700 rounded-lg shrink-0">
              <Edit3 size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="edit-project-title" className="text-base font-bold text-jira-navy truncate">
                Edit Project Details
              </h3>
              <p className="text-xs text-jira-subtle truncate">Update name and project description</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close edit project modal"
            className="text-jira-subtle hover:text-jira-navy p-1.5 rounded-lg hover:bg-gray-100 transition shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {error && (
            <div className="flex items-start space-x-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
              Project Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-jira-border">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-xs font-semibold text-jira-subtle hover:text-jira-navy hover:bg-gray-100 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center space-x-2 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
