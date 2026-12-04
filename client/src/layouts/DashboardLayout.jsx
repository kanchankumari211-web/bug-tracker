/**
 * Dashboard Shell Layout
 * Coordinates the responsive collapsible sidebar, top navbar, and content viewport.
 * Ensures flex children stay constrained with min-w-0 and overflow-x-hidden safety net.
 */
import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import CreateProjectModal from '../components/CreateProjectModal';

export default function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [createProjectModalOpen, setCreateProjectModalOpen] = useState(false);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-jira-bg text-jira-navy flex">
      {/* Sidebar Component (Desktop + Mobile Drawer) */}
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        mobileOpen={mobileDrawerOpen}
        onCloseMobile={() => setMobileDrawerOpen(false)}
        onOpenCreateProject={() => setCreateProjectModalOpen(true)}
      />

      {/* Right Column: Navbar + Main Scrollable Content */}
      <div className="flex-1 flex flex-col min-w-0 max-w-full min-h-screen">
        <Navbar onMobileMenuToggle={() => setMobileDrawerOpen(true)} />

        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl w-full min-w-0 mx-auto">
          <Outlet />
        </main>

        <footer className="bg-white border-t border-jira-border py-3 px-4 sm:px-6 text-center text-xs text-jira-subtle">
          BugTracker • Built with MERN
        </footer>
      </div>

      {/* Global Create Project Modal */}
      <CreateProjectModal
        isOpen={createProjectModalOpen}
        onClose={() => setCreateProjectModalOpen(false)}
      />
    </div>
  );
}
