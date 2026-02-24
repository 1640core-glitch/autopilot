import type { IssueStatus, AgentType } from '../types/issue.ts';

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
  pending: '\u25CB',    // ○
  assigned: '\u25D4',   // ◔
  suspended: '\u25D1',  // ◑
  review: '\u25D5',     // ◕
  backlog: '\u2299',    // ⊙
  closed: '\u25CF',     // ●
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

export function getStatusBadgeClasses(status: IssueStatus): string {
  switch (status) {
    case 'pending': return 'bg-gray-500/15 text-gray-400 border-gray-500/20';
    case 'assigned': return 'bg-blue-500/15 text-blue-400 border-blue-500/20';
    case 'review': return 'bg-purple-500/15 text-purple-400 border-purple-500/20';
    case 'backlog': return 'bg-slate-500/15 text-slate-400 border-slate-500/20';
    case 'suspended': return 'bg-amber-500/15 text-amber-400 border-amber-500/20';
    case 'closed': return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20';
    default: return 'bg-gray-500/15 text-gray-400 border-gray-500/20';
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
  dev: '\uD83D\uDCBB',        // laptop
  pm: '\uD83D\uDCCB',         // clipboard
  analyst: '\uD83D\uDD0D',    // magnifier
  architect: '\uD83C\uDFD7',  // building
  research: '\uD83D\uDCDA',   // books
  review: '\uD83D\uDC41',     // eye
  reflection: '\uD83E\uDD14',  // thinking
};
