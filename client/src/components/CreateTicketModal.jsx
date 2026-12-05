/**
 * Create Ticket Modal
 * Dialog for creating an issue, bug, or task within the selected project.
 * Restricts assignee selection exclusively to active team members of that project.
 */
import React, { useState } from 'react';
import { apiClient } from '../api/apiClient';
import { useToast } from '../context/ToastContext';
import { 
  X, 
  TicketPlus, 
  AlertCircle, 
  Loader2, 
  User, 
  Flag, 
  ListTodo 
} from 'lucide-react';

export default function CreateTicketModal({ isOpen, project, onClose, onTicketCreated }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [status, setStatus] = useState('To Do');
  const [assignee, setAssignee] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useToast();

  if (!isOpen || !project) return null;

  const handleClose = () => {
    setError('');
    setAssignee('');
    onClose();
  };

  // Prepare deduplicated list of selectable members (combining owner and teamMembers)
  const availableMembers = [];
  const memberIdSet = new Set();

  if (project.owner) {
    availableMembers.push(project.owner);
    memberIdSet.add(project.owner._id);
  }

  project.teamMembers?.forEach((member) => {
    if (member && !memberIdSet.has(member._id)) {
      availableMembers.push(member);
      memberIdSet.add(member._id);
    }
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Please provide a ticket title');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        projectId: project._id,
        assignee: assignee || null,
      };

      const data = await apiClient('/tickets', {
        method: 'POST',
        body: payload,
      });

      if (data.success && data.ticket) {
        // Reset form
        setTitle('');
        setDescription('');
        setPriority('Medium');
        setStatus('To Do');
        setAssignee('');

        if (onTicketCreated) {
          onTicketCreated(data.ticket);
        }
        onClose();
      }
    } catch (err) {
      const msg = err.message || 'Failed to create ticket';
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
      aria-labelledby="create-ticket-title"
    >
      <div className="bg-white rounded-xl shadow-xl border border-jira-border w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh] min-w-0">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-jira-border bg-gray-50/50">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="p-2 bg-blue-100 text-jira-blue rounded-lg shrink-0">
              <TicketPlus size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="create-ticket-title" className="text-base font-bold text-jira-navy truncate">
                Create Ticket
              </h3>
              <p className="text-xs text-jira-subtle truncate">
                In project: <span className="font-semibold text-jira-navy">{project.title}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close create ticket modal"
            className="text-jira-subtle hover:text-jira-navy p-1.5 rounded-lg hover:bg-gray-100 transition shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="flex items-start space-x-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Ticket Title */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
              Title / Summary <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. As a user, I cannot submit checkout form on iOS"
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
              autoFocus
            />
          </div>

          {/* Ticket Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-1.5">
              Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Steps to reproduce, expected vs actual behavior, stack trace..."
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
            />
          </div>

          {/* Priority & Status Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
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

            <div>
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

            <div>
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

          <p className="text-[11px] text-jira-subtle pt-1">
            Assignee dropdown only includes registered team members of <span className="font-semibold">{project.title}</span>.
          </p>

          {/* Action Buttons */}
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
                  <span>Creating ticket...</span>
                </>
              ) : (
                <span>Create Ticket</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
