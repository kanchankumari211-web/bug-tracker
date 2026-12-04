/**
 * Ticket List Component
 * Fetches and displays tickets for the selected project with server-side search,
 * status/priority/assignee filters, sorting, URL persistence, and threaded comments.
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { apiClient } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { useTicketFilters } from '../hooks/useTicketFilters';
import { canUserEditTicket, canUserDeleteTicket } from '../utils/ticketPermissions';
import TicketFilterBar from './TicketFilterBar';
import PriorityBadge from './PriorityBadge';
import StatusBadge from './StatusBadge';
import CreateTicketModal from './CreateTicketModal';
import EditTicketModal from './EditTicketModal';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import TicketDetailModal from './TicketDetailModal';
import {
  Ticket,
  Plus,
  Calendar,
  User,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Inbox,
  MessageSquare,
  Edit3,
  Trash2,
} from 'lucide-react';

export default function TicketList({ project }) {
  const { user: currentUser } = useAuth();
  const projectId = project?._id;
  const filters = useTicketFilters();
  const { status, queryString, hasActiveFilters, setFilter, clearFilters } = filters;

  const requestKey = projectId ? `${projectId}?${queryString}` : '';

  const [tickets, setTickets] = useState([]);
  const [resolvedKey, setResolvedKey] = useState('');
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState({ type: '', message: '' });
  const toastTimerRef = useRef(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [editingTicket, setEditingTicket] = useState(null);
  const [deletingTicket, setDeletingTicket] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Derived loading state avoids synchronous setState inside useEffect
  const loading = Boolean(projectId) && (manualRefreshing || resolvedKey !== requestKey);

  // Clean up pending toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Trigger floating toast notification with timer reset (supports success and error)
  const triggerToast = useCallback((msg, type = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ type, message: msg });
    toastTimerRef.current = setTimeout(() => setToast({ type: '', message: '' }), 4500);
  }, []);

  /**
   * Manual refresh / retry handler (uses active URL filter query string)
   */
  const fetchTickets = useCallback(async () => {
    if (!projectId) return;
    setManualRefreshing(true);
    setError(null);
    const endpoint = queryString
      ? `/tickets/project/${projectId}?${queryString}`
      : `/tickets/project/${projectId}`;

    try {
      const data = await apiClient(endpoint);
      setTickets(data.tickets || []);
      setResolvedKey(requestKey);
    } catch (err) {
      setError(err.message || 'Failed to load tickets');
    } finally {
      setManualRefreshing(false);
    }
  }, [projectId, queryString, requestKey]);

  // Fetch filtered & sorted tickets from the API whenever project or URL filters change
  useEffect(() => {
    if (!projectId) return;
    let ignore = false;
    const endpoint = queryString
      ? `/tickets/project/${projectId}?${queryString}`
      : `/tickets/project/${projectId}`;

    const loadFilteredTickets = async () => {
      try {
        const data = await apiClient(endpoint);
        if (!ignore) {
          setTickets(data.tickets || []);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Failed to load tickets');
        }
      } finally {
        if (!ignore) {
          setResolvedKey(requestKey);
        }
      }
    };

    loadFilteredTickets();
    return () => {
      ignore = true;
    };
  }, [projectId, queryString, requestKey]);

  const handleTicketCreated = (newTicket) => {
    triggerToast(`Ticket "${newTicket.title}" created successfully!`);
    // Re-fetch so active server-side filters & sort order remain accurate
    fetchTickets();
  };

  // Update ticket state immediately without manual refresh
  const handleTicketUpdated = (updatedTicket, silent = false) => {
    setTickets((prev) =>
      prev.map((t) => (t._id === updatedTicket._id ? updatedTicket : t))
    );
    if (selectedTicket?._id === updatedTicket._id) {
      setSelectedTicket(updatedTicket);
    }
    if (!silent) {
      triggerToast(`Ticket "${updatedTicket.title}" updated successfully!`);
    }
  };

  // Remove deleted ticket from state immediately without manual refresh
  const handleTicketDeleted = (deletedId, silent = false) => {
    setTickets((prev) => prev.filter((t) => t._id !== deletedId));
    if (selectedTicket?._id === deletedId) {
      setSelectedTicket(null);
    }
    if (!silent) {
      triggerToast('Ticket deleted successfully');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTicket) return;
    setIsDeleting(true);
    try {
      await apiClient(`/tickets/${deletingTicket._id}`, { method: 'DELETE' });
      handleTicketDeleted(deletingTicket._id);
      setDeletingTicket(null);
    } catch (err) {
      triggerToast(
        err.message || 'You do not have permission to delete this ticket.',
        'error'
      );
      setDeletingTicket(null);
    } finally {
      setIsDeleting(false);
    }
  };

  // Status counts for the current result set
  const todoCount = tickets.filter((t) => t.status === 'To Do').length;
  const inProgressCount = tickets.filter((t) => t.status === 'In Progress').length;
  const doneCount = tickets.filter((t) => t.status === 'Done').length;

  return (
    <div className="space-y-4 min-w-0 max-w-full">
      {/* Toast Notification */}
      {toast.message && (
        <div
          role="status"
          className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 sm:max-w-sm z-50 flex items-center space-x-2 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold animate-in slide-in-from-bottom-3 duration-200 ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white border-rose-700'
              : 'bg-jira-navy text-white border-jira-navy/80'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle size={16} className="text-rose-200 shrink-0" />
          ) : (
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          )}
          <span className="break-words min-w-0">{toast.message}</span>
        </div>
      )}

      {/* Header and Quick Status Strip */}
      <div className="bg-white rounded-xl p-4 sm:p-5 border border-jira-border shadow-sm space-y-4 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <Ticket size={20} className="text-jira-blue shrink-0" />
              <h3 className="text-base font-bold text-jira-navy">Project Issues & Tickets</h3>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-jira-blue">
                {tickets.length}
              </span>
            </div>
            <p className="text-xs text-jira-subtle mt-0.5">
              Manage tasks, bug reports, and features for this workspace
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={fetchTickets}
              disabled={loading}
              className="p-2 border border-jira-border rounded-lg text-jira-subtle hover:text-jira-navy hover:bg-gray-50 transition"
              title="Refresh tickets"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
            >
              <Plus size={15} />
              <span>New Ticket</span>
            </button>
          </div>
        </div>

        {/* Status Metrics Strip (clicking toggles status URL filter) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-1">
          <div
            onClick={() => setFilter('status', status === 'To Do' ? '' : 'To Do')}
            className={`cursor-pointer p-3 rounded-lg border transition ${
              status === 'To Do'
                ? 'bg-gray-100 border-gray-400 ring-1 ring-gray-400'
                : 'bg-gray-50/70 border-jira-border hover:bg-gray-100'
            }`}
          >
            <p className="text-[11px] font-semibold text-jira-subtle uppercase tracking-wider">To Do</p>
            <p className="text-lg font-extrabold text-jira-navy">{todoCount}</p>
          </div>

          <div
            onClick={() => setFilter('status', status === 'In Progress' ? '' : 'In Progress')}
            className={`cursor-pointer p-3 rounded-lg border transition ${
              status === 'In Progress'
                ? 'bg-blue-100/70 border-jira-blue ring-1 ring-jira-blue'
                : 'bg-blue-50/50 border-blue-200 hover:bg-blue-100/40'
            }`}
          >
            <p className="text-[11px] font-semibold text-jira-blue uppercase tracking-wider">In Progress</p>
            <p className="text-lg font-extrabold text-jira-blue">{inProgressCount}</p>
          </div>

          <div
            onClick={() => setFilter('status', status === 'Done' ? '' : 'Done')}
            className={`cursor-pointer p-3 rounded-lg border transition ${
              status === 'Done'
                ? 'bg-emerald-100/70 border-emerald-500 ring-1 ring-emerald-500'
                : 'bg-emerald-50/50 border-emerald-200 hover:bg-emerald-100/40'
            }`}
          >
            <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">Done</p>
            <p className="text-lg font-extrabold text-emerald-700">{doneCount}</p>
          </div>
        </div>
      </div>

      {/* Reusable Server-Side Filter & Search Bar */}
      <TicketFilterBar
        project={project}
        filters={filters}
        resultCount={tickets.length}
        loading={loading}
      />

      {/* Error Banner */}
      {error && (
        <div className="flex items-center justify-between p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">
          <div className="flex items-center space-x-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchTickets}
            className="font-semibold underline hover:text-rose-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* Tickets List Area */}
      {loading ? (
        <div className="bg-white rounded-xl border border-jira-border p-6 space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="animate-pulse flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="space-y-2 flex-1 max-w-lg">
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
              </div>
              <div className="flex space-x-3">
                <div className="h-6 w-16 bg-gray-200 rounded" />
                <div className="h-6 w-20 bg-gray-200 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : tickets.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-xl border border-jira-border p-12 text-center shadow-sm">
          <Inbox size={42} className="mx-auto text-jira-subtle opacity-40 mb-3" />
          <h4 className="text-sm font-bold text-jira-navy mb-1">
            {hasActiveFilters ? 'No tickets match your filters' : 'No tickets created yet'}
          </h4>
          <p className="text-xs text-jira-subtle max-w-md mx-auto mb-4">
            {hasActiveFilters
              ? 'Try clearing your search query or adjusting the status, priority, or assignee filters.'
              : 'Get started by filing a bug report, creating a feature request, or adding an agile task.'}
          </p>

          {hasActiveFilters ? (
            <button
              onClick={clearFilters}
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-blue-50 text-jira-blue text-xs font-semibold rounded-lg hover:bg-blue-100 transition"
            >
              <span>Clear filters</span>
            </button>
          ) : (
            <button
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-jira-blue text-white text-xs font-semibold rounded-lg shadow-sm hover:bg-blue-700 transition"
            >
              <Plus size={14} />
              <span>Create First Ticket</span>
            </button>
          )}
        </div>
      ) : (
        /* Populated Tickets List */
        <div className="bg-white rounded-xl border border-jira-border shadow-sm divide-y divide-jira-border/60 overflow-hidden">
          {tickets.map((ticket) => (
            <div
              key={ticket._id}
              onClick={() => setSelectedTicket(ticket)}
              className="p-4 hover:bg-blue-50/40 transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 min-w-0 cursor-pointer group"
            >
              <div className="space-y-1 flex-1 min-w-0 sm:pr-4">
                <div className="flex items-center space-x-2 min-w-0">
                  <h4 className="text-sm font-semibold text-jira-navy group-hover:text-jira-blue transition break-words">
                    {ticket.title}
                  </h4>
                </div>
                {ticket.description && (
                  <p className="text-xs text-jira-subtle line-clamp-1 max-w-2xl break-words">
                    {ticket.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-jira-subtle pt-1">
                  <span className="flex items-center space-x-1">
                    <Calendar size={11} />
                    <span>
                      {new Date(ticket.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </span>
                  <span>•</span>
                  <span className="truncate max-w-[200px]">
                    Created by {ticket.createdBy?.name || 'Team member'}
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center space-x-1 text-jira-blue font-medium">
                    <MessageSquare size={11} />
                    <span>Comments</span>
                  </span>
                </div>
              </div>

              {/* Status, Priority & Assignee Meta */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                <PriorityBadge priority={ticket.priority} />
                <StatusBadge status={ticket.status} />

                {/* Assignee Avatar */}
                <div className="pl-1">
                  {ticket.assignee ? (
                    <div
                      className="flex items-center space-x-1.5"
                      title={`Assigned to ${ticket.assignee.name} (${ticket.assignee.email})`}
                    >
                      <div className="w-7 h-7 rounded-full bg-blue-100 text-jira-blue font-bold flex items-center justify-center text-[10px] border border-blue-200">
                        {ticket.assignee.name ? ticket.assignee.name.slice(0, 2).toUpperCase() : 'U'}
                      </div>
                      <span className="text-xs font-medium text-jira-navy hidden lg:inline max-w-[100px] truncate">
                        {ticket.assignee.name}
                      </span>
                    </div>
                  ) : (
                    <div
                      className="w-7 h-7 rounded-full border border-dashed border-jira-border flex items-center justify-center text-jira-subtle"
                      title="Unassigned"
                    >
                      <User size={13} />
                    </div>
                  )}
                </div>

                {/* Role-Based Edit & Delete Buttons */}
                <div className="flex items-center gap-1 pl-1 border-l border-jira-border/60">
                  {canUserEditTicket(project, ticket, currentUser) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingTicket(ticket);
                      }}
                      className="p-1.5 rounded-lg text-jira-subtle hover:text-amber-600 hover:bg-amber-50 transition"
                      title="Edit ticket"
                      aria-label={`Edit ticket ${ticket.title}`}
                    >
                      <Edit3 size={14} />
                    </button>
                  )}
                  {canUserDeleteTicket(project, ticket, currentUser) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingTicket(ticket);
                      }}
                      className="p-1.5 rounded-lg text-jira-subtle hover:text-rose-600 hover:bg-rose-50 transition"
                      title="Delete ticket"
                      aria-label={`Delete ticket ${ticket.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Ticket Creation Modal */}
      <CreateTicketModal
        isOpen={isCreateOpen}
        project={project}
        onClose={() => setIsCreateOpen(false)}
        onTicketCreated={handleTicketCreated}
      />

      {/* Edit Ticket Modal */}
      <EditTicketModal
        key={`list-edit-${editingTicket?._id || 'none'}-${editingTicket?.updatedAt || ''}`}
        isOpen={!!editingTicket}
        ticket={editingTicket}
        project={project}
        onClose={() => setEditingTicket(null)}
        onTicketUpdated={(updated) => handleTicketUpdated(updated)}
      />

      {/* Delete Confirmation Popup */}
      <ConfirmDeleteModal
        isOpen={!!deletingTicket}
        ticket={deletingTicket}
        isDeleting={isDeleting}
        onCancel={() => setDeletingTicket(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Ticket Detail & Threaded Comments Modal */}
      <TicketDetailModal
        key={selectedTicket?._id || 'detail-none'}
        isOpen={!!selectedTicket}
        ticket={selectedTicket}
        project={project}
        onClose={() => setSelectedTicket(null)}
        onTicketUpdated={(updated) => handleTicketUpdated(updated, true)}
        onTicketDeleted={(deletedId) => handleTicketDeleted(deletedId)}
      />
    </div>
  );
}
