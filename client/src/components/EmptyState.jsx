/**
 * Reusable Empty State Component
 * Renders friendly guidance and an explicit next action when a list/view has no items.
 */
import React from 'react';

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  dashed = false,
}) {
  return (
    <div
      className={`bg-white rounded-xl p-6 sm:p-10 text-center min-w-0 ${
        dashed
          ? 'border border-dashed border-jira-border bg-gray-50/70'
          : 'border border-jira-border shadow-sm'
      }`}
    >
      {Icon && (
        <Icon
          size={40}
          className="mx-auto text-jira-subtle opacity-40 mb-3"
          aria-hidden="true"
        />
      )}
      <h3 className="text-sm sm:text-base font-bold text-jira-navy mb-1">{title}</h3>
      {description && (
        <p className="text-xs text-jira-subtle max-w-md mx-auto mb-5 leading-relaxed break-words">
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
