/**
 * Kanban Board Page
 * Interactive 3-column agile board ("To Do", "In Progress", "Done") using @dnd-kit.
 * Supports server-side filtering & search with URL persistence, mouse/touch/keyboard
 * drag-and-drop, optimistic UI updates, rollback on API failure, and threaded comments.
 */
import React, { useState, useEffect, useCallback } from 'react';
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
import { useToast } from '../context/ToastContext';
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
import LoadingSkeleton from '../components/LoadingSkeleton';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import {
  Kanban,
  Plus,
  RefreshCw,
  FolderKanban,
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

  const { showToast } = useToast();

  // Derived loading state avoids synchronous setState inside useEffect
  const loading = manualRefreshing || resolvedKey !== requestKey;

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
      showToast(`Moved "${draggedTicket.title}" to ${targetStatus}`, 'success');
    } catch (err) {
      // 3. Roll back card to its old column and display error toast
      setTickets(previousTickets);
      showToast(
        `Failed to move ticket: ${err.message || 'Server error. Reverted change.'}`,
        'error'
      );
    }
  };

  const handleDragCancel = () => {
    setActiveTicket(null);
  };

  const handleTicketCreated = (newTicket) => {
    showToast(`Ticket "${newTicket.title}" added to ${newTicket.status}`, 'success');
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
      showToast(`Ticket "${updatedTicket.title}" updated successfully`, 'success');
    }
  };

  // Remove deleted ticket from board immediately without manual refresh
  const handleTicketDeleted = (deletedId, silent = false) => {
    setTickets((prev) => prev.filter((t) => t._id !== deletedId));
    if (selectedTicket?._id === deletedId) {
      setSelectedTicket(null);
    }
    if (!silent) {
      showToast('Ticket deleted successfully', 'success');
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
        err.message || 'You do not have permission to delete this ticket.',
        'error'
      );
      setDeletingTicket(null);
    } finally {
      setIsDeletingTicket(false);
    }
  };

  return (
    <div className="space-y-5 min-w-0 max-w-full">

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
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="p-2 border border-jira-border rounded-lg text-jira-subtle hover:text-jira-navy hover:bg-gray-50 transition disabled:opacity-60"
            title="Refresh board"
            aria-label="Refresh board"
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
      {error && tickets.length > 0 && (
        <ErrorState
          compact
          message={error}
          onRetry={handleRefresh}
          retrying={loading}
        />
      )}

      {/* Empty State Banner */}
      {!loading && !error && tickets.length === 0 && (
        <EmptyState
          icon={Inbox}
          title={hasActiveFilters ? 'No tickets match your filters' : 'No tickets on this board yet'}
          description={
            hasActiveFilters
              ? 'Adjust your search keyword or filter selections to see matching cards on the board.'
              : 'Create your first ticket and drag cards across To Do, In Progress, and Done.'
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="px-3.5 py-2 bg-blue-50 text-jira-blue text-xs font-semibold rounded-lg hover:bg-blue-100 transition"
              >
                Clear filters
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsCreateTicketOpen(true)}
                className="inline-flex items-center space-x-1.5 px-4 py-2 bg-jira-blue text-white text-xs font-semibold rounded-lg shadow-sm hover:bg-blue-700 transition"
              >
                <Plus size={14} />
                <span>Create First Ticket</span>
              </button>
            )
          }
        />
      )}

      {/* Board Area */}
      {loading ? (
        <LoadingSkeleton variant="board" message="Loading Kanban board..." />
      ) : error && tickets.length === 0 ? (
        <ErrorState
          title="Could not load board tickets"
          message={error}
          onRetry={handleRefresh}
          retrying={loading}
        />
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
  const {
    projects,
    selectedProject,
    loading: projectsLoading,
    error: projectsError,
    fetchProjects,
  } = useProjects();
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

  if (projectsLoading && !selectedProject) {
    return <LoadingSkeleton variant="board" message="Loading Kanban board..." />;
  }

  if (projectsError && !selectedProject) {
    return (
      <ErrorState
        title="Could not load projects"
        message={projectsError}
        onRetry={fetchProjects}
        retrying={projectsLoading}
      />
    );
  }

  if (!selectedProject) {
    return (
      <>
        <EmptyState
          icon={FolderKanban}
          title={projects.length === 0 ? 'No projects yet' : 'No Project Selected'}
          description={
            projects.length === 0
              ? 'Create your first project workspace to organize tickets on a Kanban board.'
              : 'Select an existing project or create a new workspace to view and manage its Kanban board.'
          }
          action={
            <button
              type="button"
              onClick={() => setIsCreateProjectOpen(true)}
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-jira-blue text-white text-xs font-semibold rounded-lg shadow-sm hover:bg-blue-700 transition"
            >
              <Plus size={14} />
              <span>Create Project</span>
            </button>
          }
          secondaryAction={
            projects.length > 0 ? (
              <Link
                to="/projects"
                className="inline-flex items-center space-x-1.5 px-4 py-2 border border-jira-border text-jira-navy text-xs font-semibold rounded-lg hover:bg-gray-50 transition"
              >
                <span>View All Projects ({projects.length})</span>
              </Link>
            ) : null
          }
        />

        <CreateProjectModal
          isOpen={isCreateProjectOpen}
          onClose={() => setIsCreateProjectOpen(false)}
        />
      </>
    );
  }

  return <ProjectBoardView key={selectedProject._id} project={selectedProject} />;
}
