/**
 * Ticket Filter Bar Component
 * Reusable responsive filter bar shared across Ticket List and Kanban Board views.
 * Includes debounced keyword search, Status/Priority/Assignee/Sort dropdowns,
 * mobile collapsible "Filters" toggle, result count, and Clear Filters button.
 */
import React, { useState } from 'react';
import { Search, SlidersHorizontal, X, RotateCcw } from 'lucide-react';

export default function TicketFilterBar({ project, filters, resultCount, loading }) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const {
    searchInput,
    status,
    priority,
    assignee,
    sort,
    activeFilterCount,
    hasActiveFilters,
    handleSearchChange,
    setFilter,
    clearFilters,
  } = filters;

  // Build deduplicated project members list (owner + teamMembers) for Assignee dropdown
  const availableMembers = [];
  const memberIds = new Set();

  if (project?.owner?._id) {
    availableMembers.push(project.owner);
    memberIds.add(project.owner._id);
  }
  project?.teamMembers?.forEach((m) => {
    if (m?._id && !memberIds.has(m._id)) {
      availableMembers.push(m);
      memberIds.add(m._id);
    }
  });

  return (
    <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-jira-border shadow-sm space-y-3 min-w-0 max-w-full">
      {/* Top Row: Search Input + Mobile Filters Toggle + Results Counter */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0">
        {/* Keyword Search Box */}
        <div className="relative flex-1 min-w-0">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-jira-subtle">
            <Search size={14} />
          </span>
          <input
            type="text"
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search tickets by title or description..."
            aria-label="Search tickets"
            className="w-full pl-9 pr-8 py-2 text-xs bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-jira-subtle hover:text-jira-navy"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Mobile Filter Toggle + Result Count + Clear */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className={`md:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition ${
              mobileFiltersOpen || activeFilterCount > 0
                ? 'bg-blue-50 border-jira-blue text-jira-blue'
                : 'bg-gray-50 border-jira-border text-jira-navy'
            }`}
          >
            <SlidersHorizontal size={13} />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-jira-blue text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <span className="text-xs font-medium text-jira-subtle whitespace-nowrap">
            {loading
              ? 'Loading...'
              : `${resultCount} ${resultCount === 1 ? 'result' : 'results'}`}
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-jira-blue hover:bg-blue-50 rounded-lg transition shrink-0"
            >
              <RotateCcw size={12} />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Dropdown Filters Row (always visible on md+, toggled via Filters button on mobile) */}
      <div
        className={`${
          mobileFiltersOpen ? 'grid' : 'hidden md:grid'
        } grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 pt-2 border-t border-jira-border/60`}
      >
        {/* Status Dropdown */}
        <div className="min-w-0">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-jira-subtle mb-1">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setFilter('status', e.target.value)}
            aria-label="Filter by status"
            className="w-full min-w-0 px-2.5 py-2 text-xs bg-gray-50 border border-jira-border rounded-lg font-medium text-jira-navy focus:outline-none focus:ring-2 focus:ring-jira-blue"
          >
            <option value="">All Statuses</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Done">Done</option>
          </select>
        </div>

        {/* Priority Dropdown */}
        <div className="min-w-0">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-jira-subtle mb-1">
            Priority
          </label>
          <select
            value={priority}
            onChange={(e) => setFilter('priority', e.target.value)}
            aria-label="Filter by priority"
            className="w-full min-w-0 px-2.5 py-2 text-xs bg-gray-50 border border-jira-border rounded-lg font-medium text-jira-navy focus:outline-none focus:ring-2 focus:ring-jira-blue"
          >
            <option value="">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        {/* Assignee Dropdown (Project Members + Unassigned) */}
        <div className="min-w-0">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-jira-subtle mb-1">
            Assignee
          </label>
          <select
            value={assignee}
            onChange={(e) => setFilter('assignee', e.target.value)}
            aria-label="Filter by assignee"
            className="w-full min-w-0 px-2.5 py-2 text-xs bg-gray-50 border border-jira-border rounded-lg font-medium text-jira-navy focus:outline-none focus:ring-2 focus:ring-jira-blue truncate"
          >
            <option value="">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {availableMembers.map((member) => (
              <option key={member._id} value={member._id}>
                {member.name}
              </option>
            ))}
          </select>
        </div>

        {/* Sort Dropdown */}
        <div className="min-w-0">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-jira-subtle mb-1">
            Sort By
          </label>
          <select
            value={sort}
            onChange={(e) => setFilter('sort', e.target.value)}
            aria-label="Sort tickets"
            className="w-full min-w-0 px-2.5 py-2 text-xs bg-gray-50 border border-jira-border rounded-lg font-medium text-jira-navy focus:outline-none focus:ring-2 focus:ring-jira-blue"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="priority">Highest Priority</option>
          </select>
        </div>
      </div>
    </div>
  );
}
