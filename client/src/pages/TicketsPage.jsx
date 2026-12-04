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
import { 
  FolderKanban, 
  Users, 
  Plus,
  Loader2
} from 'lucide-react';

export default function TicketsPage() {
  const { projects, selectedProject, loading: projectsLoading } = useProjects();
  const [isMembersOpen, setIsMembersOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Prevent flashing "No Project Selected" on page refresh while restoring selectedProject
  if (projectsLoading && !selectedProject) {
    return (
      <div className="bg-white rounded-xl p-12 border border-jira-border shadow-sm text-center">
        <Loader2 className="w-8 h-8 text-jira-blue animate-spin mx-auto mb-3" />
        <p className="text-xs font-medium text-jira-subtle">Loading project backlog...</p>
      </div>
    );
  }

  if (!selectedProject) {
    return (
      <div className="bg-white rounded-xl p-6 sm:p-12 border border-jira-border shadow-sm text-center min-w-0">
        <FolderKanban className="w-14 h-14 text-jira-subtle mx-auto mb-3 opacity-40" />
        <h3 className="text-lg font-bold text-jira-navy mb-1.5">No Project Selected</h3>
        <p className="text-xs text-jira-subtle max-w-md mx-auto mb-5 leading-relaxed">
          Please select a project to view its issue backlog and tickets, or create a new project workspace.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => setIsCreateOpen(true)}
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
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
        />
      </div>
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
