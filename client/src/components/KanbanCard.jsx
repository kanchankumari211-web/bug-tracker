/**
 * Kanban Card Component
 * Draggable ticket card rendered inside a Kanban column using @dnd-kit/core.
 * Displays ticket title, priority badge, assignee info, and role-based Edit/Delete actions.
 */
import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import PriorityBadge from './PriorityBadge';
import { GripVertical, User, Edit3, Trash2 } from 'lucide-react';

/**
 * Presentational Card Content (shared between regular draggable card and DragOverlay preview)
 */
export function KanbanCardContent({
  ticket,
  isOverlay = false,
  canEdit = false,
  canDelete = false,
  onEdit,
  onDelete,
}) {
  return (
    <div
      className={`bg-white rounded-xl border p-3.5 transition select-none ${
        isOverlay
          ? 'border-jira-blue shadow-xl ring-2 ring-jira-blue/20 rotate-1 cursor-grabbing'
          : 'border-jira-border shadow-sm hover:shadow-md hover:border-blue-300 cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Card Top Row: Title, Role-Based Actions & Drag Grip */}
      <div className="flex items-start justify-between gap-2 mb-3 min-w-0">
        <h4 className="text-xs sm:text-sm font-semibold text-jira-navy leading-snug line-clamp-2 break-words min-w-0 flex-1">
          {ticket.title}
        </h4>
        <div className="flex items-center gap-0.5 shrink-0">
          {!isOverlay && canEdit && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                if (onEdit) onEdit(ticket);
              }}
              className="p-1 text-jira-subtle hover:text-amber-600 hover:bg-amber-50 rounded transition"
              title="Edit ticket"
              aria-label={`Edit ticket ${ticket.title}`}
            >
              <Edit3 size={13} />
            </button>
          )}
          {!isOverlay && canDelete && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                if (onDelete) onDelete(ticket);
              }}
              className="p-1 text-jira-subtle hover:text-rose-600 hover:bg-rose-50 rounded transition"
              title="Delete ticket"
              aria-label={`Delete ticket ${ticket.title}`}
            >
              <Trash2 size={13} />
            </button>
          )}
          <GripVertical
            size={15}
            className="text-gray-400 shrink-0 ml-0.5"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Card Bottom Row: Priority Badge & Assignee */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-jira-border/50">
        <PriorityBadge priority={ticket.priority} size="sm" />

        {ticket.assignee ? (
          <div
            className="flex items-center space-x-1.5 min-w-0"
            title={`Assigned to ${ticket.assignee.name} (${ticket.assignee.email})`}
          >
            <span className="text-[11px] font-medium text-jira-subtle truncate max-w-[90px]">
              {ticket.assignee.name}
            </span>
            <div className="w-6 h-6 rounded-full bg-blue-100 text-jira-blue font-bold flex items-center justify-center text-[10px] border border-blue-200 shrink-0">
              {ticket.assignee.name ? ticket.assignee.name.slice(0, 2).toUpperCase() : 'U'}
            </div>
          </div>
        ) : (
          <div
            className="flex items-center space-x-1 text-[11px] text-jira-subtle"
            title="Unassigned"
          >
            <span>Unassigned</span>
            <div className="w-6 h-6 rounded-full border border-dashed border-jira-border flex items-center justify-center text-jira-subtle shrink-0">
              <User size={11} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function KanbanCard({
  ticket,
  canEdit = false,
  canDelete = false,
  onSelect,
  onEdit,
  onDelete,
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: ticket._id,
    data: {
      type: 'ticket',
      ticket,
    },
  });

  const style = transform
    ? {
        transform: CSS.Translate.toString(transform),
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => {
        if (!isDragging && onSelect) onSelect(ticket);
      }}
      aria-label={`Ticket: ${ticket.title}, Priority: ${ticket.priority}, Status: ${ticket.status}`}
      className={`focus:outline-none focus:ring-2 focus:ring-jira-blue rounded-xl ${
        isDragging ? 'opacity-35' : 'opacity-100'
      }`}
    >
      <KanbanCardContent
        ticket={ticket}
        canEdit={canEdit}
        canDelete={canDelete}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </div>
  );
}
