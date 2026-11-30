/**
 * Priority Badge Component
 * Visual priority indicator styled according to Jira/Linear conventions.
 */
import React from 'react';
import { 
  ArrowDown, 
  Minus, 
  ArrowUp, 
  AlertTriangle 
} from 'lucide-react';

export default function PriorityBadge({ priority, size = 'sm' }) {
  const config = {
    Low: {
      color: 'bg-slate-100 text-slate-700 border-slate-200',
      icon: ArrowDown,
      iconColor: 'text-slate-500',
    },
    Medium: {
      color: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: Minus,
      iconColor: 'text-blue-500',
    },
    High: {
      color: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: ArrowUp,
      iconColor: 'text-amber-600',
    },
    Critical: {
      color: 'bg-rose-50 text-rose-700 border-rose-200 font-bold',
      icon: AlertTriangle,
      iconColor: 'text-rose-600',
    },
  };

  const item = config[priority] || config.Medium;
  const Icon = item.icon;

  const isSmall = size === 'sm';

  return (
    <span
      className={`inline-flex items-center space-x-1 border rounded-md font-medium ${item.color} ${
        isSmall ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <Icon size={isSmall ? 12 : 14} className={item.iconColor} />
      <span>{priority}</span>
    </span>
  );
}
