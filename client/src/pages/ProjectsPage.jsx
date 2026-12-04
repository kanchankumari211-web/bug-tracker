/**
 * Projects Directory Page
 * Lists all projects where the user is an owner or member, with CRUD triggers and team management.
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjects } from '../context/ProjectContext';
import { useAuth } from '../context/AuthContext';
import CreateProjectModal from '../components/CreateProjectModal';
import EditProjectModal from '../components/EditProjectModal';
import ManageMembersModal from '../components/ManageMembersModal';
import { 
  FolderKanban, 
  Plus, 
  Users, 
  Edit3, 
  Trash2, 
  ExternalLink, 
  Search, 
  Loader2 
} from 'lucide-react';

export default function ProjectsPage() {
  const { projects, selectedProject, setSelectedProject, deleteProject, loading } = useProjects();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  // Store only the project ID so the modal always reads live updated member data from ProjectContext
  const [managingMembersProjectId, setManagingMembersProjectId] = useState(null);
  const managingMembersProject = projects.find((p) => p._id === managingMembersProjectId) || null;

  const filteredProjects = projects.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      p.title?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      p.owner?.name?.toLowerCase().includes(q)
    );
  });

  const handleDelete = async (projectId, projectTitle) => {
    if (!window.confirm(`Are you sure you want to delete project "${projectTitle}"? This cannot be undone.`)) {
      return;
    }
    try {
      await deleteProject(projectId);
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const handleSelectAndGo = (project) => {
    setSelectedProject(project);
    navigate('/dashboard');
  };

  return (
    <div className="space-y-6 min-w-0 max-w-full">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-100 text-jira-blue rounded-lg shrink-0">
              <FolderKanban size={22} />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-jira-navy break-words">Project Workspaces</h1>
              <p className="text-xs text-jira-subtle">
                Collaborative issue tracking environments you own or participate in
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center justify-center space-x-2 px-3.5 py-2 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition shrink-0 self-start sm:self-auto"
        >
          <Plus size={16} />
          <span>Create Project</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-jira-subtle">
          <Search size={15} />
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter projects by title, description, or owner..."
          className="w-full pl-9 pr-4 py-2 text-xs bg-white border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue transition shadow-sm"
        />
      </div>

      {/* Projects Grid / List */}
      {loading ? (
        <div className="p-12 text-center bg-white rounded-xl border border-jira-border">
          <Loader2 className="w-8 h-8 text-jira-blue animate-spin mx-auto mb-2" />
          <p className="text-xs text-jira-subtle">Loading your project workspaces...</p>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-xl border border-jira-border">
          <FolderKanban className="w-12 h-12 text-jira-subtle mx-auto mb-3 opacity-40" />
          <h3 className="text-sm font-bold text-jira-navy mb-1">No Projects Found</h3>
          <p className="text-xs text-jira-subtle mb-4">
            {searchQuery
              ? `No projects matched "${searchQuery}".`
              : "You don't have any projects yet. Create your first project to get started!"}
          </p>
          {!searchQuery && (
            <button
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-jira-blue text-white text-xs font-semibold rounded-lg shadow-sm hover:bg-blue-700 transition"
            >
              <Plus size={14} />
              <span>Create Project</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((project) => {
            const isOwner = project.owner?._id === user?._id;
            const isSelected = selectedProject?._id === project._id;

            return (
              <div
                key={project._id}
                className={`bg-white rounded-xl border p-4 sm:p-5 shadow-sm transition flex flex-col justify-between hover:shadow-md min-w-0 ${
                  isSelected ? 'border-jira-blue ring-1 ring-jira-blue/20' : 'border-jira-border'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-sm font-bold text-jira-navy line-clamp-1 break-words min-w-0">
                      {project.title}
                    </h3>
                    {isSelected && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-jira-blue shrink-0">
                        Active
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-jira-subtle line-clamp-2 min-h-[32px] mb-4 break-words">
                    {project.description || 'No description provided.'}
                  </p>

                  <div className="space-y-2 pt-3 border-t border-jira-border/60 text-xs text-jira-subtle">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium shrink-0">Owner:</span>
                      <span className="text-jira-navy font-semibold flex items-center space-x-1 min-w-0 truncate">
                        {isOwner ? (
                          <span className="text-jira-blue font-bold">You (Owner)</span>
                        ) : (
                          <span className="truncate">{project.owner?.name}</span>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="font-medium">Team Size:</span>
                      <div className="flex items-center space-x-1 text-jira-navy font-semibold">
                        <Users size={13} className="text-jira-subtle" />
                        <span>{project.teamMembers?.length || 1} members</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="font-medium">Created:</span>
                      <span className="text-jira-subtle text-[11px]">
                        {new Date(project.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="mt-5 pt-3 border-t border-jira-border flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleSelectAndGo(project)}
                    className="flex items-center space-x-1 text-xs font-semibold text-jira-blue hover:text-blue-700 transition"
                  >
                    <span>Open Dashboard</span>
                    <ExternalLink size={12} />
                  </button>

                  <div className="flex items-center space-x-1">
                    {/* Team Members Button */}
                    <button
                      onClick={() => setManagingMembersProjectId(project._id)}
                      className="p-1.5 rounded-lg text-jira-subtle hover:text-indigo-600 hover:bg-indigo-50 transition"
                      title="Manage Team Members"
                    >
                      <Users size={15} />
                    </button>

                    {/* Owner controls */}
                    {isOwner && (
                      <>
                        <button
                          onClick={() => setEditingProject(project)}
                          className="p-1.5 rounded-lg text-jira-subtle hover:text-amber-600 hover:bg-amber-50 transition"
                          title="Edit Project"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => handleDelete(project._id, project.title)}
                          className="p-1.5 rounded-lg text-jira-subtle hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Delete Project"
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <CreateProjectModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />

      <EditProjectModal
        key={editingProject?._id || 'edit-none'}
        isOpen={!!editingProject}
        project={editingProject}
        onClose={() => setEditingProject(null)}
      />

      <ManageMembersModal
        key={managingMembersProjectId || 'members-none'}
        isOpen={!!managingMembersProject}
        project={managingMembersProject}
        onClose={() => setManagingMembersProjectId(null)}
      />
    </div>
  );
}
