import type { IssueStatus } from '../types/issue';

export const STATUS_COLORS: Record<IssueStatus, string> = {
  pending: 'bg-gray-400',
  assigned: 'bg-blue-500',
  suspended: 'bg-amber-500',
  review: 'bg-purple-500',
  backlog: 'bg-slate-500',
  closed: 'bg-green-600',
};

export const STATUS_LABELS: Record<IssueStatus, string> = {
  pending: 'Pending',
  assigned: 'Assigned',
  suspended: 'Suspended',
  review: 'Review',
  backlog: 'Backlog',
  closed: 'Closed',
};

export function getStatusBadgeColor(status: string): string {
  switch (status) {
    case 'pending': return 'bg-yellow-500/20 text-yellow-400';
    case 'assigned': return 'bg-blue-500/20 text-blue-400';
    case 'review': return 'bg-orange-500/20 text-orange-400';
    case 'backlog': return 'bg-gray-500/20 text-gray-400';
    case 'suspended': return 'bg-amber-500/20 text-amber-400';
    case 'closed': return 'bg-green-500/20 text-green-400';
    default: return 'bg-gray-500/20 text-gray-400';
  }
}
