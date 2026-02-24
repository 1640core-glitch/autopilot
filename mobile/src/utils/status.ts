import type { IssueStatus, AgentType } from '../types/issue';

export const STATUS_ORDER: Record<IssueStatus, number> = {
  review: 0,
  assigned: 1,
  suspended: 2,
  pending: 3,
  backlog: 4,
  closed: 5,
};

export const STATUS_LABELS: Record<IssueStatus, string> = {
  pending: 'Pending',
  assigned: 'Assigned',
  suspended: 'Suspended',
  review: 'Review',
  backlog: 'Backlog',
  closed: 'Closed',
};

export const STATUS_ICONS: Record<IssueStatus, string> = {
  pending: '\u25CB',
  assigned: '\u25D4',
  suspended: '\u25D1',
  review: '\u25D5',
  backlog: '\u2299',
  closed: '\u25CF',
};

export function getStatusColor(status: IssueStatus): string {
  switch (status) {
    case 'pending': return '#9ca3af';
    case 'assigned': return '#60a5fa';
    case 'review': return '#c084fc';
    case 'backlog': return '#64748b';
    case 'suspended': return '#fbbf24';
    case 'closed': return '#4ade80';
    default: return '#9ca3af';
  }
}

export function getStatusBgColor(status: IssueStatus): string {
  switch (status) {
    case 'pending': return 'rgba(156, 163, 175, 0.15)';
    case 'assigned': return 'rgba(96, 165, 250, 0.15)';
    case 'review': return 'rgba(192, 132, 252, 0.15)';
    case 'backlog': return 'rgba(100, 116, 139, 0.15)';
    case 'suspended': return 'rgba(251, 191, 36, 0.15)';
    case 'closed': return 'rgba(74, 222, 128, 0.15)';
    default: return 'rgba(156, 163, 175, 0.15)';
  }
}

export const AGENT_TYPE_LABELS: Record<AgentType, string> = {
  dev: 'Development',
  pm: 'Project Management',
  analyst: 'Analysis',
  architect: 'Architecture',
  research: 'Research',
  review: 'Code Review',
  reflection: 'Reflection',
};

export const AGENT_TYPE_ICONS: Record<AgentType, string> = {
  dev: '\uD83D\uDCBB',
  pm: '\uD83D\uDCCB',
  analyst: '\uD83D\uDD0D',
  architect: '\uD83C\uDFD7',
  research: '\uD83D\uDCDA',
  review: '\uD83D\uDC41',
  reflection: '\uD83E\uDD14',
};
