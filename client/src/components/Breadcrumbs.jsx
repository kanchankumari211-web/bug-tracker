/**
 * Breadcrumbs Component
 * Dynamically renders hierarchical breadcrumb navigation based on current route
 * and active selected project.
 */
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useProjects } from '../context/ProjectContext';
import { ChevronRight, Home, FolderKanban, Ticket } from 'lucide-react';

export default function Breadcrumbs() {
  const location = useLocation();
  const { selectedProject } = useProjects();

  const path = location.pathname;

  // Determine current section
  let currentSection = 'Dashboard';
  let sectionIcon = Home;

  if (path.startsWith('/projects')) {
    currentSection = 'Projects';
    sectionIcon = FolderKanban;
  } else if (path.startsWith('/tickets') || path.startsWith('/board')) {
    currentSection = 'Issues & Tickets';
    sectionIcon = Ticket;
  }

  return (
    <nav aria-label="Breadcrumb" className="flex items-center space-x-1.5 text-xs text-jira-subtle">
      {/* Root workspace link */}
      <Link
        to="/dashboard"
        className="flex items-center space-x-1 hover:text-jira-blue transition font-medium text-jira-subtle"
      >
        <Home size={13} />
        <span className="hidden sm:inline">Workspace</span>
      </Link>

      <ChevronRight size={12} className="text-gray-400 shrink-0" />

      {/* Project level (if on project-scoped page and project selected) */}
      {selectedProject && path !== '/projects' ? (
        <>
          <span 
            className="font-medium text-jira-navy max-w-[140px] sm:max-w-[180px] truncate"
            title={selectedProject.title}
          >
            {selectedProject.title}
          </span>
          <ChevronRight size={12} className="text-gray-400 shrink-0" />
        </>
      ) : null}

      {/* Active Page Leaf */}
      <span className="font-semibold text-jira-blue bg-blue-50 px-2 py-0.5 rounded text-[11px]">
        {currentSection}
      </span>
    </nav>
  );
}
