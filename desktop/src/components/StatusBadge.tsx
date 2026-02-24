import type { IssueStatus } from '../types/issue.ts';
import { STATUS_LABELS, STATUS_ICONS, getStatusBadgeClasses } from '../utils/status.ts';

interface StatusBadgeProps {
  status: IssueStatus;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const classes = getStatusBadgeClasses(status);
  const sizeClasses = size === 'sm' ? 'text-[12px] px-1.5 py-0.5' : 'text-xs px-2 py-0.5';

  return (
    <span className={`inline-flex items-center gap-1 rounded-md border font-medium ${classes} ${sizeClasses}`}>
      <span className="text-[11px]">{STATUS_ICONS[status]}</span>
      {STATUS_LABELS[status]}
    </span>
  );
}
