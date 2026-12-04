/**
 * Breadcrumbs Component
 * Dynamically renders hierarchical breadcrumb navigation based on current route
 * and active selected project.
 * Responsive behavior: On screens below `md`, shows only the current page pill
 * to prevent horizontal overflow in the top navbar.
 */
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useProjects } from '../context/ProjectContext';
import { ChevronRight, Home } from 'lucide-react';

export default function Breadcrumbs() {
  const location = useLocation();
  const { selectedProject } = useProjects();

  const path = location.pathname;

  // Determine current section
  let currentSection = 'Dashboard';

  if (path.startsWith('/projects')) {
    currentSection = 'Projects';
  } else if (path.startsWith('/board')) {
    currentSection = 'Board';
  } else if (path.startsWith('/tickets')) {
    currentSection = 'Issues & Tickets';
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center gap-1.5 text-xs text-jira-subtle min-w-0 max-w-full"
    >
      {/* Root workspace link (hidden below md to keep mobile navbar compact) */}
      <Link
        to="/dashboard"
        className="hidden md:inline-flex items-center space-x-1 hover:text-jira-blue transition font-medium text-jira-subtle shrink-0"
      >
        <Home size={13} />
        <span>Workspace</span>
      </Link>

      <ChevronRight size={12} className="hidden md:block text-gray-400 shrink-0" />

      {/* Project level (hidden below md; visible on tablet/desktop when a project is active) */}
      {selectedProject && path !== '/projects' ? (
        <>
          <span
            className="hidden md:inline-block font-medium text-jira-navy max-w-[160px] lg:max-w-[200px] truncate"
            title={selectedProject.title}
          >
            {selectedProject.title}
          </span>
          <ChevronRight size={12} className="hidden md:block text-gray-400 shrink-0" />
        </>
      ) : null}

      {/* Active Page Leaf (always visible, truncated cleanly on narrow viewports) */}
      <span className="font-semibold text-jira-blue bg-blue-50 px-2 py-0.5 rounded text-[11px] truncate max-w-[115px] sm:max-w-[180px] md:max-w-none">
        {currentSection}
      </span>
    </nav>
  );
}
