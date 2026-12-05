/**
 * Dedicated Issues & Tickets Page
 * Full-width ticket management workspace for the active project.
 */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProjects } from '../context/ProjectContext';
import TicketList from '../components/TicketList';
import ManageMembersModal from '../components/ManageMembersModal';
import CreateProjectModal from '../components/CreateProjectModal';
import LoadingSkeleton from '../components/LoadingSkeleton';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { 
  FolderKanban, 
  Users, 
  Plus 
} from 'lucide-react';

export default function TicketsPage() {
  const {
    projects,
    selectedProject,
    loading: projectsLoading,
    error: projectsError,
    fetchProjects,
  } = useProjects();
  const [isMembersOpen, setIsMembersOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Prevent flashing "No Project Selected" on page refresh while restoring selectedProject
  if (projectsLoading && !selectedProject) {
    return <LoadingSkeleton variant="tickets" message="Loading project backlog..." />;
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
              ? 'Create your first project workspace to start tracking bugs and backlog items.'
              : 'Please select a project to view its issue backlog and tickets, or create a new project workspace.'
          }
          action={
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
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
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="space-y-6 min-w-0 max-w-full">
      {/* Project Context Bar */}
      <div className="bg-white rounded-xl p-4 sm:p-5 border border-jira-border shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <div className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-jira-blue bg-blue-50 px-2 py-0.5 rounded-full mb-1">
            <FolderKanban size={11} />
            <span>Project Backlog</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-jira-navy break-words">{selectedProject.title}</h2>
          <p className="text-xs text-jira-subtle line-clamp-1 max-w-2xl mt-0.5 break-words">
            {selectedProject.description || 'No description provided.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setIsMembersOpen(true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-jira-navy text-xs font-semibold rounded-lg transition"
          >
            <Users size={14} className="text-jira-subtle" />
            <span>Team ({selectedProject.teamMembers?.length || 1})</span>
          </button>
        </div>
      </div>

      {/* Ticket List Component */}
      <TicketList key={selectedProject._id} project={selectedProject} />

      {/* Manage Members Modal */}
      <ManageMembersModal
        isOpen={isMembersOpen}
        project={selectedProject}
        onClose={() => setIsMembersOpen(false)}
      />
    </div>
  );
}
