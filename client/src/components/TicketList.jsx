/**
 * Ticket List Component
 * Fetches and displays tickets for the selected project with search, filters,
 * priority/status badges, assignee avatars, loading skeletons, and empty states.
 */
import React, { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../api/apiClient';
import PriorityBadge from './PriorityBadge';
import StatusBadge from './StatusBadge';
import CreateTicketModal from './CreateTicketModal';
import { 
  Ticket, 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  User, 
  AlertCircle, 
  RefreshCw, 
  CheckCircle2,
  Inbox
} from 'lucide-react';

export default function TicketList({ project }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // Search and filter state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Trigger floating toast notification
  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  /**
   * Fetch tickets for the current project
   */
  const fetchTickets = useCallback(async () => {
    if (!project?._id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient(`/tickets/project/${project._id}`);
      setTickets(data.tickets || []);
    } catch (err) {
      setError(err.message || 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, [project?._id]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleTicketCreated = (newTicket) => {
    setTickets((prev) => [newTicket, ...prev]);
    triggerToast(`Ticket "${newTicket.title}" created successfully!`);
  };

  // Client-side filtering
  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      !search.trim() ||
      t.title?.toLowerCase().includes(search.toLowerCase()) ||
      t.description?.toLowerCase().includes(search.toLowerCase()) ||
      t.assignee?.name?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  // Calculate ticket statistics
  const todoCount = tickets.filter((t) => t.status === 'To Do').length;
  const inProgressCount = tickets.filter((t) => t.status === 'In Progress').length;
  const doneCount = tickets.filter((t) => t.status === 'Done').length;

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center space-x-2 bg-jira-navy text-white px-4 py-3 rounded-xl shadow-lg border border-jira-navy/80 text-xs font-semibold animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header and Controls Bar */}
      <div className="bg-white rounded-xl p-5 border border-jira-border shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <Ticket size={20} className="text-jira-blue" />
              <h3 className="text-base font-bold text-jira-navy">Project Issues & Tickets</h3>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-jira-blue">
                {tickets.length}
              </span>
            </div>
            <p className="text-xs text-jira-subtle mt-0.5">
              Manage tasks, bug reports, and features for this workspace
            </p>
          </div>

          <div className="flex items-center space-x-2">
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

        {/* Status Metrics Strip */}
        <div className="grid grid-cols-3 gap-3 pt-2">
          <div 
            onClick={() => setStatusFilter(statusFilter === 'To Do' ? 'ALL' : 'To Do')}
            className={`cursor-pointer p-3 rounded-lg border transition ${
              statusFilter === 'To Do' 
                ? 'bg-gray-100 border-gray-400 ring-1 ring-gray-400' 
                : 'bg-gray-50/70 border-jira-border hover:bg-gray-100'
            }`}
          >
            <p className="text-[11px] font-semibold text-jira-subtle uppercase tracking-wider">To Do</p>
            <p className="text-lg font-extrabold text-jira-navy">{todoCount}</p>
          </div>

          <div 
            onClick={() => setStatusFilter(statusFilter === 'In Progress' ? 'ALL' : 'In Progress')}
            className={`cursor-pointer p-3 rounded-lg border transition ${
              statusFilter === 'In Progress' 
                ? 'bg-blue-100/70 border-jira-blue ring-1 ring-jira-blue' 
                : 'bg-blue-50/50 border-blue-200 hover:bg-blue-100/40'
            }`}
          >
            <p className="text-[11px] font-semibold text-jira-blue uppercase tracking-wider">In Progress</p>
            <p className="text-lg font-extrabold text-jira-blue">{inProgressCount}</p>
          </div>

          <div 
            onClick={() => setStatusFilter(statusFilter === 'Done' ? 'ALL' : 'Done')}
            className={`cursor-pointer p-3 rounded-lg border transition ${
              statusFilter === 'Done' 
                ? 'bg-emerald-100/70 border-emerald-500 ring-1 ring-emerald-500' 
                : 'bg-emerald-50/50 border-emerald-200 hover:bg-emerald-100/40'
            }`}
          >
            <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">Done</p>
            <p className="text-lg font-extrabold text-emerald-700">{doneCount}</p>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="pt-2 flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          {/* Keyword Search Input */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-jira-subtle">
              <Search size={14} />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tickets by title, description, or assignee..."
              className="w-full pl-9 pr-3.5 py-2 text-xs bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex items-center space-x-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-2 text-xs bg-gray-50 border border-jira-border rounded-lg font-medium text-jira-navy focus:outline-none focus:ring-2 focus:ring-jira-blue"
            >
              <option value="ALL">All Statuses</option>
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Done">Done</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-2.5 py-2 text-xs bg-gray-50 border border-jira-border rounded-lg font-medium text-jira-navy focus:outline-none focus:ring-2 focus:ring-jira-blue"
            >
              <option value="ALL">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>
      </div>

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
      ) : filteredTickets.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-xl border border-jira-border p-12 text-center shadow-sm">
          <Inbox size={42} className="mx-auto text-jira-subtle opacity-40 mb-3" />
          <h4 className="text-sm font-bold text-jira-navy mb-1">
            {tickets.length === 0 ? 'No tickets created yet' : 'No tickets match your filters'}
          </h4>
          <p className="text-xs text-jira-subtle max-w-md mx-auto mb-4">
            {tickets.length === 0
              ? 'Get started by filing a bug report, creating a feature request, or adding an agile task.'
              : 'Try clearing your search query or setting the status and priority filters back to "All".'}
          </p>

          {tickets.length === 0 ? (
            <button
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-jira-blue text-white text-xs font-semibold rounded-lg shadow-sm hover:bg-blue-700 transition"
            >
              <Plus size={14} />
              <span>Create First Ticket</span>
            </button>
          ) : (
            <button
              onClick={() => {
                setSearch('');
                setStatusFilter('ALL');
                setPriorityFilter('ALL');
              }}
              className="text-xs font-semibold text-jira-blue hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        /* Populated Tickets List */
        <div className="bg-white rounded-xl border border-jira-border shadow-sm divide-y divide-jira-border/60 overflow-hidden">
          {filteredTickets.map((ticket) => (
            <div
              key={ticket._id}
              className="p-4 hover:bg-gray-50/70 transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="space-y-1 flex-1 pr-4">
                <div className="flex items-center space-x-2">
                  <h4 className="text-sm font-semibold text-jira-navy hover:text-jira-blue cursor-pointer transition">
                    {ticket.title}
                  </h4>
                </div>
                {ticket.description && (
                  <p className="text-xs text-jira-subtle line-clamp-1 max-w-2xl">
                    {ticket.description}
                  </p>
                )}
                <div className="flex items-center space-x-3 text-[11px] text-jira-subtle pt-1">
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
                  <span>Created by {ticket.createdBy?.name || 'Team member'}</span>
                </div>
              </div>

              {/* Status, Priority & Assignee Meta */}
              <div className="flex items-center space-x-3 shrink-0">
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
    </div>
  );
}
