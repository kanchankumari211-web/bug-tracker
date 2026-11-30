/**
 * Status Badge Component
 * Displays the agile lifecycle status (To Do, In Progress, Done).
 */
import React from 'react';
import { Circle, Clock, CheckCircle2 } from 'lucide-react';

export default function StatusBadge({ status, size = 'sm' }) {
  const config = {
    'To Do': {
      color: 'bg-gray-100 text-gray-700 border-gray-200',
      icon: Circle,
      iconColor: 'text-gray-400',
    },
    'In Progress': {
      color: 'bg-blue-50 text-jira-blue border-blue-200',
      icon: Clock,
      iconColor: 'text-jira-blue',
    },
    'Done': {
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: CheckCircle2,
      iconColor: 'text-emerald-600',
    },
  };

  const item = config[status] || config['To Do'];
  const Icon = item.icon;

  const isSmall = size === 'sm';

  return (
    <span
      className={`inline-flex items-center space-x-1.5 border rounded-md font-semibold tracking-wide ${item.color} ${
        isSmall ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <Icon size={isSmall ? 11 : 13} className={item.iconColor} />
      <span>{status}</span>
    </span>
  );
}
