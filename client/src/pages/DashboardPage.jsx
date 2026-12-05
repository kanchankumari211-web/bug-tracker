/**
 * Authenticated Dashboard Page
 * Focuses on active workspace overview, metrics, and team avatars.
 */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProjects } from '../context/ProjectContext';
import CreateProjectModal from '../components/CreateProjectModal';
import ManageMembersModal from '../components/ManageMembersModal';
import TicketList from '../components/TicketList';
import LoadingSkeleton from '../components/LoadingSkeleton';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { 
  FolderKanban, 
  Users, 
  Plus, 
  UserPlus, 
  ArrowRight 
} from 'lucide-react';

export default function DashboardPage() {
  const {
    projects,
    selectedProject,
    loading: projectsLoading,
    error: projectsError,
    fetchProjects,
  } = useProjects();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isMembersOpen, setIsMembersOpen] = useState(false);

  return (
    <div className="space-y-6 min-w-0 max-w-full">
      {/* Show loading skeleton while restoring selected project on page refresh */}
      {projectsLoading && !selectedProject ? (
        <LoadingSkeleton variant="dashboard" message="Loading workspace..." />
      ) : projectsError && !selectedProject ? (
        <ErrorState
          title="Could not load workspace"
          message={projectsError}
          onRetry={fetchProjects}
          retrying={projectsLoading}
        />
      ) : selectedProject ? (
        <>
          <div className="bg-white rounded-xl p-4 sm:p-6 border border-jira-border shadow-sm min-w-0">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="min-w-0">
                <div className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-jira-blue bg-blue-50 px-2.5 py-0.5 rounded-full mb-2 border border-blue-200">
                  <FolderKanban size={12} />
                  <span>Active Project Workspace</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-jira-navy break-words">
                  {selectedProject.title}
                </h2>
                <p className="text-xs text-jira-subtle mt-1 max-w-2xl leading-relaxed break-words">
                  {selectedProject.description || 'No description provided for this project.'}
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
                <Link
                  to="/tickets"
                  className="flex items-center space-x-1 px-3 py-1.5 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
                >
                  <span>Open Tickets</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            {/* Team Avatars Strip */}
            <div className="mt-5 pt-4 border-t border-jira-border/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center flex-wrap gap-2 min-w-0">
                <span className="text-jira-subtle font-medium">Team Members:</span>
                <div className="flex items-center -space-x-2 overflow-hidden">
                  {selectedProject.teamMembers?.slice(0, 5).map((member) => (
                    <div
                      key={member._id}
                      title={`${member.name} (${member.email})`}
                      className="w-7 h-7 rounded-full bg-blue-100 text-jira-blue font-bold flex items-center justify-center text-[10px] border-2 border-white ring-1 ring-jira-border"
                    >
                      {member.name ? member.name.slice(0, 2).toUpperCase() : 'U'}
                    </div>
                  ))}
                  {(selectedProject.teamMembers?.length || 0) > 5 && (
                    <div className="w-7 h-7 rounded-full bg-gray-200 text-jira-subtle font-semibold flex items-center justify-center text-[10px] border-2 border-white">
                      +{selectedProject.teamMembers.length - 5}
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={() => setIsMembersOpen(true)}
                className="text-jira-blue hover:underline font-semibold flex items-center space-x-1 shrink-0"
              >
                <UserPlus size={13} />
                <span>Invite Teammate</span>
              </button>
            </div>
          </div>

          {/* Quick Ticket Backlog Summary */}
          <TicketList key={selectedProject._id} project={selectedProject} />
        </>
      ) : (
        /* Prompt user to select or create a project */
        <EmptyState
          icon={FolderKanban}
          title={projects.length === 0 ? 'No projects yet' : 'No Project Selected'}
          description={
            projects.length === 0
              ? 'Create your first project workspace to organize team members, track bugs, and manage your Kanban board.'
              : 'Tickets belong to project workspaces. Please select an existing project from your workspace directory or create a new project to start reporting issues.'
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
      )}

      {/* Modals */}
      <CreateProjectModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />

      {selectedProject && (
        <ManageMembersModal
          isOpen={isMembersOpen}
          project={selectedProject}
          onClose={() => setIsMembersOpen(false)}
        />
      )}
    </div>
  );
}
