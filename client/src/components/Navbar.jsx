/**
 * Top Navbar Component
 * Features mobile hamburger toggle, responsive breadcrumbs, compact project selector,
 * user profile avatar, and logout action.
 */
import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';
import Breadcrumbs from './Breadcrumbs';
import CreateProjectModal from './CreateProjectModal';
import {
  Menu,
  FolderKanban,
  ChevronDown,
  Plus,
  LogOut,
  Check,
} from 'lucide-react';

export default function Navbar({ onMobileMenuToggle }) {
  const { user, logout } = useAuth();
  const { projects, selectedProject, setSelectedProject } = useProjects();

  const [projectDropdownOpen, setProjectDropdownOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const projectDropdownRef = useRef(null);
  const userMenuRef = useRef(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (projectDropdownRef.current && !projectDropdownRef.current.contains(e.target)) {
        setProjectDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="bg-white border-b border-jira-border px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sticky top-0 z-30 shadow-sm w-full max-w-full">
      {/* Left side: Hamburger button (mobile) & Breadcrumbs */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        {/* Mobile menu trigger */}
        <button
          onClick={onMobileMenuToggle}
          className="md:hidden p-1.5 rounded-lg text-jira-subtle hover:text-jira-navy hover:bg-gray-100 transition shrink-0"
          aria-label="Open sidebar menu"
        >
          <Menu size={20} />
        </button>

        {/* Dynamic Breadcrumbs */}
        <Breadcrumbs />
      </div>

      {/* Right side: Project Selector & User Profile */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 max-w-full">
        {/* Project Selector Dropdown (capped width on mobile so hamburger & avatar stay visible) */}
        <div className="relative min-w-0" ref={projectDropdownRef}>
          <button
            type="button"
            onClick={() => setProjectDropdownOpen(!projectDropdownOpen)}
            aria-expanded={projectDropdownOpen}
            aria-label="Switch project workspace"
            className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1.5 bg-gray-50 hover:bg-gray-100 border border-jira-border rounded-lg text-xs font-semibold text-jira-navy transition max-w-[40vw] sm:max-w-[200px] min-w-0"
            title="Switch project"
          >
            <FolderKanban size={14} className="text-jira-blue shrink-0" />
            <span className="truncate text-left min-w-0">
              {selectedProject ? selectedProject.title : 'Select Project'}
            </span>
            <ChevronDown size={13} className="text-jira-subtle shrink-0" />
          </button>

          {/* Project Dropdown Menu */}
          {projectDropdownOpen && (
            <div className="absolute right-0 mt-1.5 w-64 max-w-[calc(100vw-1.5rem)] bg-white rounded-xl shadow-lg border border-jira-border py-1.5 z-50 animate-in fade-in duration-150">
              <div className="px-3 py-1.5 border-b border-jira-border/60">
                <p className="text-[10px] font-bold uppercase tracking-wider text-jira-subtle">
                  Project Workspaces ({projects.length})
                </p>
              </div>

              <div className="max-h-56 overflow-y-auto py-1">
                {projects.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-jira-subtle">No projects available</p>
                ) : (
                  projects.map((p) => {
                    const isSelected = selectedProject?._id === p._id;
                    return (
                      <button
                        key={p._id}
                        onClick={() => {
                          setSelectedProject(p);
                          setProjectDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left hover:bg-gray-50 transition ${
                          isSelected ? 'bg-blue-50/70 text-jira-blue font-bold' : 'text-jira-navy font-medium'
                        }`}
                      >
                        <span className="truncate pr-2">{p.title}</span>
                        {isSelected && <Check size={14} className="text-jira-blue shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>

              <div className="p-1.5 border-t border-jira-border/60">
                <button
                  onClick={() => {
                    setProjectDropdownOpen(false);
                    setIsCreateOpen(true);
                  }}
                  className="w-full flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-jira-blue hover:bg-blue-50 transition"
                >
                  <Plus size={14} />
                  <span>Create New Project</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative shrink-0" ref={userMenuRef}>
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center space-x-2 p-1 rounded-lg hover:bg-gray-100 transition"
            aria-label="Open user menu"
          >
            <div className="w-8 h-8 rounded-full bg-blue-100 text-jira-blue font-bold flex items-center justify-center text-xs border border-blue-200 shadow-sm">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'US'}
            </div>
          </button>

          {/* User Popover */}
          {userMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-56 max-w-[calc(100vw-1.5rem)] bg-white rounded-xl shadow-lg border border-jira-border p-2 z-50 animate-in fade-in duration-150">
              <div className="px-2.5 py-2 border-b border-jira-border/60">
                <p className="text-xs font-bold text-jira-navy truncate">{user?.name}</p>
                <p className="text-[11px] text-jira-subtle truncate">{user?.email}</p>
                <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700 capitalize">
                  {user?.role || 'Developer'}
                </span>
              </div>

              <div className="pt-1.5">
                <button
                  onClick={() => {
                    setUserMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition text-left"
                >
                  <LogOut size={14} />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal for creating a project */}
      <CreateProjectModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />
    </header>
  );
}
