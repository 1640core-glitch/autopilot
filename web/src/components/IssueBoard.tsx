import { useMemo, memo } from 'react';
import type { Issue, IssueStatus } from '../types/issue';

interface Props {
  issues: Issue[];
  onSelect: (id: string) => void;
  refreshTrigger?: number;
}

const STATUS_ORDER: IssueStatus[] = ['backlog', 'pending', 'assigned', 'suspended', 'review'];

const STATUS_BG: Record<IssueStatus, string> = {
  backlog: 'bg-slate-600',
  pending: 'bg-gray-500',
  assigned: 'bg-blue-500',
  suspended: 'bg-amber-500',
  review: 'bg-purple-500',
  closed: 'bg-green-600',
};

const STATUS_HEADER_BG: Record<IssueStatus, string> = {
  backlog: 'bg-slate-600/20',
  pending: 'bg-gray-500/20',
  assigned: 'bg-blue-500/20',
  suspended: 'bg-amber-500/20',
  review: 'bg-purple-500/20',
  closed: 'bg-green-600/20',
};

const STATUS_TEXT: Record<IssueStatus, string> = {
  backlog: 'text-slate-400 dark:text-slate-500',
  pending: 'text-gray-500 dark:text-gray-400',
  assigned: 'text-blue-600 dark:text-blue-400',
  suspended: 'text-amber-600 dark:text-amber-400',
  review: 'text-purple-600 dark:text-purple-300',
  closed: 'text-green-600 dark:text-green-500',
};

const STATUS_LABELS: Record<IssueStatus, string> = {
  backlog: 'Backlog',
  pending: 'Pending',
  assigned: 'Assigned',
  suspended: 'Suspended',
  review: 'Review',
  closed: 'Closed',
};

const STATUS_ROW_BG: Record<IssueStatus, string> = {
  backlog: 'bg-slate-600/5 dark:bg-slate-600/10',
  pending: 'bg-gray-500/5 dark:bg-gray-500/10',
  assigned: 'bg-blue-500/5 dark:bg-blue-500/10',
  suspended: 'bg-amber-500/5 dark:bg-amber-500/10',
  review: 'bg-purple-500/5 dark:bg-purple-500/10',
  closed: 'bg-green-600/5 dark:bg-green-600/10',
};

function extractProjectName(workingDir: string): string {
  const parts = workingDir.replace(/\\/g, '/').split('/').filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : workingDir;
}

interface GroupedIssues {
  workingDir: string;
  projectName: string;
  issues: Issue[];
}

function groupByWorkingDir(issues: Issue[]): GroupedIssues[] {
  const map = new Map<string, Issue[]>();

  for (const issue of issues) {
    const dir = issue.workingDir || 'unknown';
    const list = map.get(dir) ?? [];
    list.push(issue);
    map.set(dir, list);
  }

  return [...map.keys()]
    .sort()
    .map((workingDir) => ({
      workingDir,
      projectName: extractProjectName(workingDir),
      issues: map.get(workingDir)!.sort((a, b) => Number(a.id) - Number(b.id)),
    }));
}

interface IssueRowProps {
  issue: Issue;
  onSelect: (id: string) => void;
}

const IssueRow = memo(function IssueRow({ issue, onSelect }: IssueRowProps) {
  const statusIndex = STATUS_ORDER.indexOf(issue.status);
  const isAssigned = issue.status === 'assigned';

  const cellBorder = isAssigned ? 'ring-2 ring-amber-400' : '';

  return (
    <>
      <div
        className="hidden sm:contents cursor-pointer group"
        onClick={() => onSelect(issue.id)}
      >
        <div
          className={`flex items-center gap-2 px-2 py-1.5 border-b border-border/50 group-hover:bg-muted/50 transition-colors ${STATUS_ROW_BG[issue.status]} text-secondary`}
          title={issue.title}
        >
          <span className="text-xs font-mono">#{issue.id}</span>
          <span className="text-sm truncate">
            {issue.title.length > 20 ? issue.title.slice(0, 20) + '...' : issue.title}
          </span>
        </div>

        {STATUS_ORDER.map((status, idx) => (
          <div
            key={status}
            className={`flex items-center justify-center px-1 py-1.5 border-b border-border/50 group-hover:bg-muted/50 transition-colors ${STATUS_ROW_BG[issue.status]}`}
          >
            {idx === statusIndex && (
              <div
                className={`w-full h-6 rounded flex items-center justify-center text-xs font-medium text-white ${STATUS_BG[issue.status]} ${cellBorder} opacity-60`}
              >
                {`#${issue.id}`}
              </div>
            )}
          </div>
        ))}
      </div>

      <div
        className="sm:hidden cursor-pointer rounded-lg border border-border/50 mb-2 overflow-hidden hover:ring-2 hover:ring-primary/50 transition-all active:scale-[0.98]"
        onClick={() => onSelect(issue.id)}
      >
        <div className={`px-3 py-3 ${STATUS_ROW_BG[issue.status]}`}>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-mono text-secondary">#{issue.id}</span>
            <div
              className={`px-3 py-1.5 rounded text-xs font-medium text-white ${STATUS_BG[issue.status]} ${cellBorder}`}
            >
              {STATUS_LABELS[issue.status]}
            </div>
          </div>
          <div className="text-sm text-secondary">
            {issue.title}
          </div>
        </div>
      </div>
    </>
  );
});

interface ProjectGroupProps {
  group: GroupedIssues;
  onSelect: (id: string) => void;
}

const ProjectGroup = memo(function ProjectGroup({ group, onSelect }: ProjectGroupProps) {
  return (
    <div className="mb-4">
      <div className="px-3 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-t-lg sm:rounded-t-lg sm:rounded-b-none rounded-lg">
        <span className="text-xs font-semibold text-blue-400">{group.projectName}</span>
      </div>
      <div
        className="hidden sm:grid border border-t-0 border-border/50 rounded-b-lg overflow-hidden"
        style={{
          gridTemplateColumns: `minmax(160px, 1fr) repeat(${STATUS_ORDER.length}, minmax(80px, 1fr))`,
        }}
      >
        {group.issues.map((issue) => (
          <IssueRow
            key={issue.id}
            issue={issue}
            onSelect={onSelect}
          />
        ))}
      </div>
      <div className="sm:hidden mt-2">
        {group.issues.map((issue) => (
          <IssueRow
            key={issue.id}
            issue={issue}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
});

export const IssueBoard = memo(function IssueBoard({ issues, onSelect }: Props) {
  const activeIssues = useMemo(
    () => issues.filter((i) => i.status !== 'closed'),
    [issues]
  );

  const grouped = useMemo(() => groupByWorkingDir(activeIssues), [activeIssues]);

  const statusCounts = useMemo(() => {
    const counts: Record<IssueStatus, number> = {
      backlog: 0,
      pending: 0,
      assigned: 0,
      suspended: 0,
      review: 0,
      closed: 0,
    };
    for (const issue of issues) {
      counts[issue.status]++;
    }
    return counts;
  }, [issues]);

  if (activeIssues.length === 0) {
    return (
      <div className="p-4 rounded-lg bg-card border border-border">
        <h2 className="text-lg font-semibold mb-4">Issue Board</h2>
        <div className="text-center py-8 text-sm text-secondary">
          No active issues
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-lg bg-card border border-border">
      <div className="flex flex-wrap justify-between items-center mb-4 gap-2">
        <h2 className="text-lg font-semibold">Issue Board</h2>
        <div className="flex flex-wrap gap-3 text-xs">
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-blue-500 ring-2 ring-amber-400" />
            <span>Working</span>
          </div>
        </div>
      </div>

      <div className="hidden sm:block overflow-x-auto">
        <div style={{ minWidth: '640px' }}>
          <div
            className="grid mb-2"
            style={{
              gridTemplateColumns: `minmax(160px, 1fr) repeat(${STATUS_ORDER.length}, minmax(80px, 1fr))`,
            }}
          >
            <div className="px-2 py-2" />
            {STATUS_ORDER.map((status) => (
              <div
                key={status}
                className={`px-2 py-2 rounded text-center ${STATUS_HEADER_BG[status]}`}
              >
                <span className={`text-xs font-semibold ${STATUS_TEXT[status]}`}>
                  {STATUS_LABELS[status]}
                </span>
                <span className={`ml-1 text-xs ${STATUS_TEXT[status]}`}>
                  ({statusCounts[status]})
                </span>
              </div>
            ))}
          </div>

          {grouped.map((group) => (
            <ProjectGroup
              key={group.workingDir}
              group={group}
              onSelect={onSelect}
            />
          ))}
        </div>
      </div>

      <div className="sm:hidden">
        {grouped.map((group) => (
          <ProjectGroup
            key={group.workingDir}
            group={group}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
});
