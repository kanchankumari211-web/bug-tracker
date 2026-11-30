/**
 * Authenticated Dashboard Page
 * Features active project selector, team members overview, Day 5 Ticket creation and listing,
 * and roadmap progress tracker.
 */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';
import CreateProjectModal from '../components/CreateProjectModal';
import ManageMembersModal from '../components/ManageMembersModal';
import TicketList from '../components/TicketList';
import { 
  LayoutDashboard, 
  FolderKanban, 
  Users, 
  Plus, 
  LogOut, 
  CheckCircle2, 
  UserPlus,
  Kanban
} from 'lucide-react';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const { projects, selectedProject, setSelectedProject } = useProjects();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isMembersOpen, setIsMembersOpen] = useState(false);

  return (
    <div className="min-h-screen bg-jira-bg text-jira-navy flex flex-col">
      {/* Top Header */}
      <header className="bg-white border-b border-jira-border px-6 py-3 flex items-center justify-between shadow-sm sticky top-0 z-30">
        <div className="flex items-center space-x-6">
          <Link to="/dashboard" className="flex items-center space-x-3">
            <div className="bg-jira-blue p-2 rounded-lg text-white shadow-sm">
              <LayoutDashboard size={20} />
            </div>
            <div>
              <h1 className="text-base font-bold text-jira-navy leading-tight">BugTracker</h1>
              <p className="text-[11px] text-jira-subtle">Jira-like Workspace</p>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1">
            <Link
              to="/dashboard"
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-jira-blue bg-blue-50 transition"
            >
              Dashboard & Issues
            </Link>
            <Link
              to="/projects"
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-jira-subtle hover:text-jira-navy hover:bg-gray-100 transition"
            >
              Projects ({projects.length})
            </Link>
          </nav>
        </div>

        {/* Project Selector & User Menu */}
        <div className="flex items-center space-x-3">
          {/* Quick Project Switcher */}
          {projects.length > 0 && (
            <div className="hidden sm:flex items-center space-x-2 bg-gray-50 border border-jira-border rounded-lg px-2.5 py-1">
              <FolderKanban size={14} className="text-jira-blue" />
              <select
                value={selectedProject?._id || ''}
                onChange={(e) => {
                  const target = projects.find((p) => p._id === e.target.value);
                  if (target) setSelectedProject(target);
                }}
                className="bg-transparent text-xs font-semibold text-jira-navy focus:outline-none cursor-pointer max-w-[150px] truncate"
              >
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Create Project Button */}
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center space-x-1 px-3 py-1.5 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
          >
            <Plus size={14} />
            <span className="hidden sm:inline">New Project</span>
          </button>

          {/* User profile & Logout */}
          <div className="flex items-center space-x-2 pl-2 border-l border-jira-border">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-jira-blue font-bold flex items-center justify-center text-xs border border-blue-200">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'US'}
            </div>
            <button
              onClick={logout}
              className="p-1.5 rounded-lg text-jira-subtle hover:text-rose-600 hover:bg-rose-50 transition"
              title="Log out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6 space-y-6">
        {/* Selected Project Overview Banner */}
        {selectedProject ? (
          <>
            <div className="bg-white rounded-xl p-6 border border-jira-border shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <div className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-jira-blue bg-blue-50 px-2.5 py-0.5 rounded-full mb-2 border border-blue-200">
                    <FolderKanban size={12} />
                    <span>Active Workspace</span>
                  </div>
                  <h2 className="text-2xl font-extrabold text-jira-navy">
                    {selectedProject.title}
                  </h2>
                  <p className="text-xs text-jira-subtle mt-1 max-w-2xl">
                    {selectedProject.description || 'No description provided for this project.'}
                  </p>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => setIsMembersOpen(true)}
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-jira-navy text-xs font-semibold rounded-lg transition"
                  >
                    <Users size={14} className="text-jira-subtle" />
                    <span>Team ({selectedProject.teamMembers?.length || 1})</span>
                  </button>
                  <Link
                    to="/projects"
                    className="px-3 py-1.5 border border-jira-border text-jira-subtle hover:text-jira-navy text-xs font-semibold rounded-lg hover:bg-gray-50 transition"
                  >
                    All Projects
                  </Link>
                </div>
              </div>

              {/* Team Avatars Strip */}
              <div className="mt-5 pt-4 border-t border-jira-border/60 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-3">
                  <span className="text-jira-subtle font-medium">Team:</span>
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
                  className="text-jira-blue hover:underline font-semibold flex items-center space-x-1"
                >
                  <UserPlus size={13} />
                  <span>Invite Teammate</span>
                </button>
              </div>
            </div>

            {/* DAY 5: Ticket Management & Listing Component */}
            <TicketList project={selectedProject} />
          </>
        ) : (
          /* Prompt user to select or create a project */
          <div className="bg-white rounded-xl p-12 border border-jira-border shadow-sm text-center">
            <FolderKanban className="w-14 h-14 text-jira-subtle mx-auto mb-3 opacity-40" />
            <h3 className="text-lg font-bold text-jira-navy mb-1.5">No Project Selected</h3>
            <p className="text-xs text-jira-subtle max-w-md mx-auto mb-5 leading-relaxed">
              Tickets belong to project workspaces. Please select an existing project from your workspace directory or create a new project to start reporting issues.
            </p>
            <div className="flex items-center justify-center space-x-3">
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
          </div>
        )}

        {/* Roadmap Progress Status Card */}
        <div className="bg-white rounded-xl p-6 border border-jira-border shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-jira-navy uppercase tracking-wider">
              2-Week Development Roadmap Progress
            </h3>
            <span className="text-xs font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded">
              Phase 5 Completed
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-emerald-50/70 border border-emerald-200">
              <div className="flex items-center space-x-2 text-emerald-900 font-bold text-sm mb-1">
                <CheckCircle2 size={16} className="text-emerald-600" />
                <span>Day 5: Frontend – Create & Display Tickets (Completed)</span>
              </div>
              <ul className="text-xs text-emerald-800 space-y-1 mt-2">
                <li>• Ticket creation modal with assignee dropdown scoped to project team</li>
                <li>• Interactive Priority and Status badges with agile styling</li>
                <li>• Ticket list UI with keyword search, priority/status filter metrics</li>
                <li>• Skeleton loading states, empty state with CTA, and floating toast notifications</li>
              </ul>
            </div>

            <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
              <div className="flex items-center space-x-2 text-jira-navy font-bold text-sm mb-1">
                <Kanban size={16} className="text-jira-blue" />
                <span>Day 6: UI Enhancements + Dashboard Layout (Up Next)</span>
              </div>
              <ul className="text-xs text-jira-subtle space-y-1 mt-2">
                <li>• Collapsible sidebar navigation layout with Tailwind</li>
                <li>• Dedicated project selector header dropdown</li>
                <li>• Breadcrumb navigation and mobile drawer responsiveness</li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      {/* Project Modals */}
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

      {/* Footer */}
      <footer className="bg-white border-t border-jira-border py-4 px-6 text-center text-xs text-jira-subtle">
        Bug Tracker MERN App • Day 5 Milestone Completed
      </footer>
    </div>
  );
}
