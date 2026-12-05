/**
 * Edit Ticket Modal
 * Pre-filled form modal for updating a ticket's title, description, priority,
 * status, and assignee (scoped strictly to the selected project's members).
 */
import React, { useState } from 'react';
import { apiClient } from '../api/apiClient';
import { useToast } from '../context/ToastContext';
import {
  X,
  Edit3,
  AlertCircle,
  Loader2,
  User,
  Flag,
  ListTodo,
} from 'lucide-react';

export default function EditTicketModal({ isOpen, ticket, project, onClose, onTicketUpdated }) {
  const [title, setTitle] = useState(ticket?.title || '');
  const [description, setDescription] = useState(ticket?.description || '');
  const [priority, setPriority] = useState(ticket?.priority || 'Medium');
  const [status, setStatus] = useState(ticket?.status || 'To Do');
  const [assignee, setAssignee] = useState(
    ticket?.assignee?._id || ticket?.assignee || ''
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useToast();

  if (!isOpen || !ticket || !project) return null;

  // Deduplicated list of selectable project members (owner + teamMembers)
  const availableMembers = [];
  const memberIdSet = new Set();

  if (project.owner?._id) {
    availableMembers.push(project.owner);
    memberIdSet.add(project.owner._id);
  }
  project.teamMembers?.forEach((member) => {
    if (member?._id && !memberIdSet.has(member._id)) {
      availableMembers.push(member);
      memberIdSet.add(member._id);
    }
  });

  const handleClose = () => {
    setError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please provide a ticket title');
      return;
    }
    if (trimmedTitle.length > 120) {
      setError('Ticket title cannot exceed 120 characters');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        title: trimmedTitle,
        description: description.trim(),
        priority,
        status,
        assignee: assignee || null,
      };

      const data = await apiClient(`/tickets/${ticket._id}`, {
        method: 'PUT',
        body: payload,
      });

      if (data.success && data.ticket) {
        if (onTicketUpdated) {
          onTicketUpdated(data.ticket);
        }
        onClose();
      }
    } catch (err) {
      const msg = err.message || 'Failed to update ticket';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/45 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-ticket-title"
    >
      <div className="bg-white rounded-xl shadow-xl border border-jira-border w-full max-w-xl overflow-hidden flex flex-col max-h-[92vh] min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-jira-border bg-gray-50/70 shrink-0">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="p-2 bg-amber-100 text-amber-700 rounded-lg shrink-0">
              <Edit3 size={20} />
            </div>
            <div className="min-w-0">
              <h3 id="edit-ticket-title" className="text-base font-bold text-jira-navy truncate">
                Edit Ticket
              </h3>
              <p className="text-xs text-jira-subtle truncate">
                In project: <span className="font-semibold text-jira-navy">{project.title}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-jira-subtle hover:text-jira-navy p-1.5 rounded-lg hover:bg-gray-100 transition shrink-0"
            aria-label="Close edit modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto min-w-0">
          {error && (
            <div className="flex items-start space-x-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span className="break-words min-w-0">{error}</span>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
              Title / Summary <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ticket summary"
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
              autoFocus
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
              Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Steps to reproduce, acceptance criteria..."
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
            />
          </div>

          {/* Priority, Status & Assignee */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="min-w-0">
              <label className="text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5 flex items-center space-x-1">
                <Flag size={12} />
                <span>Priority</span>
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition font-medium"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div className="min-w-0">
              <label className="text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5 flex items-center space-x-1">
                <ListTodo size={12} />
                <span>Status</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition font-medium"
              >
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Done">Done</option>
              </select>
            </div>

            <div className="min-w-0">
              <label className="text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5 flex items-center space-x-1">
                <User size={12} />
                <span>Assignee</span>
              </label>
              <select
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition font-medium truncate"
              >
                <option value="">Unassigned</option>
                {availableMembers.map((member) => (
                  <option key={member._id} value={member._id}>
                    {member.name} {member._id === project.owner?._id ? '(Owner)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-jira-border">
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
