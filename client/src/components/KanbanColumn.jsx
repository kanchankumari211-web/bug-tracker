/**
 * Kanban Column Component
 * Droppable status lane ("To Do", "In Progress", "Done") powered by @dnd-kit/core.
 * Displays column title, ticket count badge, draggable cards, and an empty drop placeholder.
 */
import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import KanbanCard from './KanbanCard';
import { useAuth } from '../context/AuthContext';
import { canUserEditTicket, canUserDeleteTicket } from '../utils/ticketPermissions';
import { Circle, Clock, CheckCircle2, Inbox } from 'lucide-react';

const COLUMN_STYLES = {
  'To Do': {
    icon: Circle,
    iconColor: 'text-gray-500',
    headerBg: 'bg-gray-100/80',
    badgeClass: 'bg-gray-200 text-gray-800',
    highlightBorder: 'border-gray-400 bg-gray-100/80',
  },
  'In Progress': {
    icon: Clock,
    iconColor: 'text-jira-blue',
    headerBg: 'bg-blue-50/90',
    badgeClass: 'bg-blue-100 text-jira-blue',
    highlightBorder: 'border-jira-blue bg-blue-50/70',
  },
  Done: {
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
    headerBg: 'bg-emerald-50/90',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    highlightBorder: 'border-emerald-500 bg-emerald-50/70',
  },
};

export default function KanbanColumn({
  status,
  tickets,
  project,
  activeTicketStatus,
  onSelectTicket,
  onEditTicket,
  onDeleteTicket,
}) {
  const { user: currentUser } = useAuth();
  // Register this column as a droppable target keyed by its status string
  const { isOver, setNodeRef } = useDroppable({
    id: status,
    data: {
      type: 'column',
      status,
    },
  });

  const styleConfig = COLUMN_STYLES[status] || COLUMN_STYLES['To Do'];
  const Icon = styleConfig.icon;
  const isDropTarget = isOver && activeTicketStatus !== status;

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl border transition-colors min-w-[285px] sm:min-w-[310px] lg:min-w-0 shrink-0 snap-start min-h-[420px] ${
        isDropTarget
          ? `${styleConfig.highlightBorder} ring-2 ring-jira-blue/30`
          : 'bg-gray-50/90 border-jira-border'
      }`}
    >
      {/* Column Header with Status & Ticket Count */}
      <div
        className={`px-4 py-3 border-b border-jira-border rounded-t-xl flex items-center justify-between ${styleConfig.headerBg}`}
      >
        <div className="flex items-center space-x-2">
          <Icon size={15} className={styleConfig.iconColor} />
          <h3 className="text-xs font-bold uppercase tracking-wider text-jira-navy">
            {status}
          </h3>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full text-xs font-bold ${styleConfig.badgeClass}`}
        >
          {tickets.length}
        </span>
      </div>

      {/* Column Body: Cards or Empty Drop Placeholder */}
      <div className="flex-1 p-3 space-y-3">
        {tickets.length === 0 ? (
          <div
            className={`h-full min-h-[240px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-6 text-center transition-colors ${
              isDropTarget
                ? 'border-jira-blue bg-blue-50/60 text-jira-blue'
                : 'border-jira-border/80 text-jira-subtle bg-white/50'
            }`}
          >
            <Inbox size={24} className="mb-2 opacity-50" />
            <p className="text-xs font-semibold">Drop tickets here</p>
            <p className="text-[11px] opacity-75 mt-0.5">
              Drag a card into {status}
            </p>
          </div>
        ) : (
          tickets.map((ticket) => (
            <KanbanCard
              key={ticket._id}
              ticket={ticket}
              canEdit={canUserEditTicket(project, ticket, currentUser)}
              canDelete={canUserDeleteTicket(project, ticket, currentUser)}
              onSelect={onSelectTicket}
              onEdit={onEditTicket}
              onDelete={onDeleteTicket}
            />
          ))
        )}
      </div>
    </div>
  );
}
