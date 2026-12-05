/**
 * Sidebar Component
 * Collapsible on desktop (full vs compact icon mode), slide-in drawer on mobile.
 * Features navigation links to Dashboard, Projects directory, and Board/Tickets view.
 */
import React from 'react';
import { NavLink } from 'react-router-dom';
import { useProjects } from '../context/ProjectContext';
import { 
  LayoutDashboard, 
  FolderKanban, 
  Kanban,
  Ticket, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  Plus, 
  Users 
} from 'lucide-react';

export default function Sidebar({
  isCollapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenCreateProject,
}) {
  const { selectedProject } = useProjects();

  const navItems = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      to: '/board',
      label: 'Board',
      icon: Kanban,
      requiresProject: true,
    },
    {
      to: '/tickets',
      label: 'Issues & Tickets',
      icon: Ticket,
      requiresProject: true,
    },
    {
      to: '/projects',
      label: 'Projects',
      icon: FolderKanban,
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-jira-border select-none">
      {/* Brand Header */}
      <div className="h-14 border-b border-jira-border px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-2.5 overflow-hidden">
          <div className="bg-jira-blue p-2 rounded-lg text-white shadow-sm shrink-0">
            <LayoutDashboard size={18} />
          </div>
          {!isCollapsed && (
            <div className="animate-in fade-in duration-200">
              <h2 className="text-sm font-bold text-jira-navy leading-none">BugTracker</h2>
              <p className="text-[10px] text-jira-subtle mt-0.5">Jira Agile Workspace</p>
            </div>
          )}
        </div>

        {/* Mobile close button */}
        <button
          onClick={onCloseMobile}
          className="md:hidden p-1.5 rounded-lg text-jira-subtle hover:text-jira-navy hover:bg-gray-100"
          aria-label="Close sidebar"
        >
          <X size={18} />
        </button>

        {/* Desktop collapse toggle */}
        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden md:flex p-1 rounded-lg text-jira-subtle hover:text-jira-navy hover:bg-gray-100 transition"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Active Project Card (if expanded and project selected) */}
      {!isCollapsed && selectedProject && (
        <div className="p-3 mx-3 mt-3 bg-blue-50/60 border border-blue-200/80 rounded-xl">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-jira-blue">
              Current Project
            </span>
            <span className="text-[10px] font-semibold text-jira-subtle flex items-center space-x-1">
              <Users size={10} />
              <span>{selectedProject.teamMembers?.length || 1}</span>
            </span>
          </div>
          <p className="text-xs font-bold text-jira-navy truncate">{selectedProject.title}</p>
        </div>
      )}

      {/* Main Navigation Items */}
      <div className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition group ${
                  isActive
                    ? 'bg-blue-50 text-jira-blue'
                    : 'text-jira-subtle hover:text-jira-navy hover:bg-gray-100'
                } ${isCollapsed ? 'justify-center px-0' : ''}`
              }
              title={isCollapsed ? item.label : undefined}
            >
              <Icon size={18} className="shrink-0" />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </div>

      {/* Bottom CTA to create project */}
      <div className="p-3 border-t border-jira-border/60">
        <button
          onClick={onOpenCreateProject}
          className={`w-full flex items-center space-x-2 py-2 px-3 rounded-lg text-xs font-semibold bg-gray-50 hover:bg-gray-100 text-jira-navy border border-jira-border transition ${
            isCollapsed ? 'justify-center px-0' : ''
          }`}
          title="Create New Project"
        >
          <Plus size={16} className="text-jira-blue shrink-0" />
          {!isCollapsed && <span>New Project</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* 1. Desktop Persistent Sidebar */}
      <aside
        className={`hidden md:block shrink-0 transition-all duration-300 ease-in-out h-screen sticky top-0 ${
          isCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* 2. Mobile Drawer & Backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={onCloseMobile}
          />
          {/* Drawer panel */}
          <div className="fixed inset-y-0 left-0 w-64 max-w-[80vw] bg-white shadow-2xl animate-in slide-in-from-left duration-250">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
