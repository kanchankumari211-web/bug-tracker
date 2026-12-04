/**
 * Kanban Board Page
 * Interactive 3-column agile board ("To Do", "In Progress", "Done") using @dnd-kit.
 * Supports server-side filtering & search with URL persistence, mouse/touch/keyboard
 * drag-and-drop, optimistic UI updates, rollback on API failure, and threaded comments.
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  rectIntersection,
} from '@dnd-kit/core';
import { useProjects } from '../context/ProjectContext';
import { apiClient } from '../api/apiClient';
import { useTicketFilters } from '../hooks/useTicketFilters';
import TicketFilterBar from '../components/TicketFilterBar';
import KanbanColumn from '../components/KanbanColumn';
import { KanbanCardContent } from '../components/KanbanCard';
import CreateTicketModal from '../components/CreateTicketModal';
import EditTicketModal from '../components/EditTicketModal';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import CreateProjectModal from '../components/CreateProjectModal';
import TicketDetailModal from '../components/TicketDetailModal';
import {
  Kanban,
  Plus,
  RefreshCw,
  FolderKanban,
  Loader2,
  AlertCircle,
  CheckCircle2,
  List,
  Inbox,
} from 'lucide-react';

const BOARD_COLUMNS = ['To Do', 'In Progress', 'Done'];

function ProjectBoardView({ project }) {
  const projectId = project._id;
  const filters = useTicketFilters();
  const { queryString, hasActiveFilters, clearFilters } = filters;
  const requestKey = `${projectId}?${queryString}`;

  const [tickets, setTickets] = useState([]);
  const [resolvedKey, setResolvedKey] = useState('');
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [activeTicket, setActiveTicket] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [editingTicket, setEditingTicket] = useState(null);
  const [deletingTicket, setDeletingTicket] = useState(null);
  const [isDeletingTicket, setIsDeletingTicket] = useState(false);
  const [isCreateTicketOpen, setIsCreateTicketOpen] = useState(false);

  // Derived loading state avoids synchronous setState inside useEffect
  const loading = manualRefreshing || resolvedKey !== requestKey;

  // Toast state (supports both 'success' and 'error' messages)
  const [toast, setToast] = useState({ type: '', message: '' });
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((type, message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ type, message });
    toastTimerRef.current = setTimeout(() => {
      setToast({ type: '', message: '' });
    }, 4500);
  }, []);

  // Configure sensors for mouse, mobile touch (delay allows horizontal scroll without accidental drag), and keyboard
  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 6 },
    }),
    useSensor(KeyboardSensor)
  );

  // Fetch filtered tickets whenever project or URL filters change
  useEffect(() => {
    let ignore = false;
    const endpoint = queryString
      ? `/tickets/project/${projectId}?${queryString}`
      : `/tickets/project/${projectId}`;

    const loadTickets = async () => {
      try {
        const data = await apiClient(endpoint);
        if (!ignore) {
          setTickets(data.tickets || []);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Failed to load board tickets');
        }
      } finally {
        if (!ignore) {
          setResolvedKey(requestKey);
        }
      }
    };

    loadTickets();
    return () => {
      ignore = true;
    };
  }, [projectId, queryString, requestKey]);

  // Manual refresh handler
  const handleRefresh = useCallback(async () => {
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
      setError(err.message || 'Failed to load board tickets');
    } finally {
      setManualRefreshing(false);
    }
  }, [projectId, queryString, requestKey]);

  // Track currently dragged ticket for DragOverlay and column highlighting
  const handleDragStart = (event) => {
    const ticket = event.active?.data?.current?.ticket;
    if (ticket) {
      setActiveTicket(ticket);
    }
  };

  // Handle drop onto a column: perform optimistic UI update, persist via API, rollback on error
  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveTicket(null);

    if (!over) return;

    const targetStatus = over.id;
    if (!BOARD_COLUMNS.includes(targetStatus)) return;

    const draggedId = active.id;
    const draggedTicket = tickets.find((t) => t._id === draggedId);

    if (!draggedTicket || draggedTicket.status === targetStatus) {
      return;
    }

    // Snapshot previous tickets for rollback if API request fails
    const previousTickets = tickets;

    // 1. Optimistic UI update: immediately move card to target column
    setTickets((prev) =>
      prev.map((t) =>
        t._id === draggedId ? { ...t, status: targetStatus } : t
      )
    );

    // 2. Persist status update to backend API
    try {
      const data = await apiClient(`/tickets/${draggedId}`, {
        method: 'PUT',
        body: { status: targetStatus },
      });

      if (data.ticket) {
        setTickets((prev) =>
          prev.map((t) => (t._id === draggedId ? data.ticket : t))
        );
      }
      showToast('success', `Moved "${draggedTicket.title}" to ${targetStatus}`);
    } catch (err) {
      // 3. Roll back card to its old column and display error toast
      setTickets(previousTickets);
      showToast(
        'error',
        `Failed to move ticket: ${err.message || 'Server error. Reverted change.'}`
      );
    }
  };

  const handleDragCancel = () => {
    setActiveTicket(null);
  };

  const handleTicketCreated = (newTicket) => {
    showToast('success', `Ticket "${newTicket.title}" added to ${newTicket.status}`);
    handleRefresh();
  };

  // Update ticket in place across board columns without manual refresh
  const handleTicketUpdated = (updatedTicket, silent = false) => {
    setTickets((prev) =>
      prev.map((t) => (t._id === updatedTicket._id ? updatedTicket : t))
    );
    if (selectedTicket?._id === updatedTicket._id) {
      setSelectedTicket(updatedTicket);
    }
    if (!silent) {
      showToast('success', `Ticket "${updatedTicket.title}" updated successfully`);
    }
  };

  // Remove deleted ticket from board immediately without manual refresh
  const handleTicketDeleted = (deletedId, silent = false) => {
    setTickets((prev) => prev.filter((t) => t._id !== deletedId));
    if (selectedTicket?._id === deletedId) {
      setSelectedTicket(null);
    }
    if (!silent) {
      showToast('success', 'Ticket deleted successfully');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTicket) return;
    setIsDeletingTicket(true);
    try {
      await apiClient(`/tickets/${deletingTicket._id}`, { method: 'DELETE' });
      handleTicketDeleted(deletingTicket._id);
      setDeletingTicket(null);
    } catch (err) {
      showToast(
        'error',
        err.message || 'You do not have permission to delete this ticket.'
      );
      setDeletingTicket(null);
    } finally {
      setIsDeletingTicket(false);
    }
  };

  return (
    <div className="space-y-5 min-w-0 max-w-full">
      {/* Floating Toast Notification */}
      {toast.message && (
        <div
          role="status"
          className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 sm:max-w-sm z-50 flex items-center space-x-2 px-4 py-3 rounded-xl shadow-lg text-xs font-semibold animate-in slide-in-from-bottom-3 duration-200 border ${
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

      {/* Board Header */}
      <div className="bg-white rounded-xl p-4 sm:p-5 border border-jira-border shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-100 text-jira-blue rounded-lg shrink-0">
              <Kanban size={20} />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-bold text-jira-navy break-words">
                {project.title} — Kanban Board
              </h1>
              <p className="text-xs text-jira-subtle">
                Drag and drop tickets across columns to update workflow status
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/tickets"
            className="flex items-center space-x-1.5 px-3 py-2 border border-jira-border text-jira-subtle hover:text-jira-navy hover:bg-gray-50 text-xs font-semibold rounded-lg transition"
          >
            <List size={14} />
            <span>List View</span>
          </Link>
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="p-2 border border-jira-border rounded-lg text-jira-subtle hover:text-jira-navy hover:bg-gray-50 transition"
            title="Refresh board"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => setIsCreateTicketOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
          >
            <Plus size={15} />
            <span>New Ticket</span>
          </button>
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
            onClick={handleRefresh}
            className="font-semibold underline hover:text-rose-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty Filter Match Banner */}
      {!loading && !error && hasActiveFilters && tickets.length === 0 && (
        <div className="bg-white rounded-xl border border-jira-border p-6 text-center shadow-sm">
          <Inbox size={30} className="mx-auto text-jira-subtle opacity-40 mb-2" />
          <h4 className="text-sm font-bold text-jira-navy">No tickets match your filters</h4>
          <p className="text-xs text-jira-subtle mt-1 mb-3">
            Adjust your search keyword or filter selections to see matching cards on the board.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-3.5 py-1.5 bg-blue-50 text-jira-blue text-xs font-semibold rounded-lg hover:bg-blue-100 transition"
          >
            Clear filters
          </button>
        </div>
      )}

      {/* Board Area */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {BOARD_COLUMNS.map((col) => (
            <div
              key={col}
              className="bg-white rounded-xl border border-jira-border p-4 space-y-3 min-h-[380px] animate-pulse"
            >
              <div className="h-5 bg-gray-200 rounded w-1/3" />
              <div className="h-24 bg-gray-100 rounded-xl" />
              <div className="h-24 bg-gray-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={rectIntersection}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          {/* Horizontally scrollable inside board container on mobile/tablet (<lg), 3-column grid on lg+ desktop */}
          <div className="w-full max-w-full flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0">
            {BOARD_COLUMNS.map((status) => {
              const columnTickets = tickets.filter((t) => t.status === status);
              return (
                <KanbanColumn
                  key={status}
                  status={status}
                  tickets={columnTickets}
                  project={project}
                  activeTicketStatus={activeTicket?.status}
                  onSelectTicket={setSelectedTicket}
                  onEditTicket={setEditingTicket}
                  onDeleteTicket={setDeletingTicket}
                />
              );
            })}
          </div>

          {/* Floating drag preview */}
          <DragOverlay>
            {activeTicket ? <KanbanCardContent ticket={activeTicket} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Create Ticket Modal */}
      <CreateTicketModal
        isOpen={isCreateTicketOpen}
        project={project}
        onClose={() => setIsCreateTicketOpen(false)}
        onTicketCreated={handleTicketCreated}
      />

      {/* Edit Ticket Modal */}
      <EditTicketModal
        key={`board-edit-${editingTicket?._id || 'none'}-${editingTicket?.updatedAt || ''}`}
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
        isDeleting={isDeletingTicket}
        onCancel={() => setDeletingTicket(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Ticket Detail & Threaded Comments Modal */}
      <TicketDetailModal
        key={selectedTicket?._id || 'board-detail-none'}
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

export default function BoardPage() {
  const { projects, selectedProject, loading: projectsLoading } = useProjects();
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

  if (projectsLoading && !selectedProject) {
    return (
      <div className="bg-white rounded-xl p-12 border border-jira-border shadow-sm text-center">
        <Loader2 className="w-8 h-8 text-jira-blue animate-spin mx-auto mb-3" />
        <p className="text-xs font-medium text-jira-subtle">Loading Kanban board...</p>
      </div>
    );
  }

  if (!selectedProject) {
    return (
      <div className="bg-white rounded-xl p-6 sm:p-12 border border-jira-border shadow-sm text-center">
        <FolderKanban className="w-14 h-14 text-jira-subtle mx-auto mb-3 opacity-40" />
        <h3 className="text-lg font-bold text-jira-navy mb-1.5">No Project Selected</h3>
        <p className="text-xs text-jira-subtle max-w-md mx-auto mb-5 leading-relaxed">
          Select an existing project or create a new workspace to view and manage its Kanban board.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => setIsCreateProjectOpen(true)}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-jira-blue text-white text-xs font-semibold rounded-lg shadow-sm hover:bg-blue-700 transition"
          >
            <Plus size={14} />
            <span>Create Project</span>
          </button>
          <Link
            to="/projects"
            className="inline-flex items-center space-x-1.5 px-4 py-2 border border-jira-border text-jira-navy text-xs font-semibold rounded-lg hover:bg-gray-50 transition"
          >
            <span>View All Projects ({projects.length})</span>
          </Link>
        </div>

        <CreateProjectModal
          isOpen={isCreateProjectOpen}
          onClose={() => setIsCreateProjectOpen(false)}
        />
      </div>
    );
  }

  return <ProjectBoardView key={selectedProject._id} project={selectedProject} />;
}
