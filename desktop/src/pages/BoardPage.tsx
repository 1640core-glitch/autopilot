import { useEffect } from 'react';
import { useAppStore } from '../store/app.ts';
import { useIssueStore } from '../store/issues.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { formatRelative } from '../utils/date.ts';
import { STATUS_LABELS, getStatusColor } from '../utils/status.ts';
import type { Issue, IssueStatus } from '../types/issue.ts';

const BOARD_COLUMNS: IssueStatus[] = ['review', 'assigned', 'suspended', 'pending', 'backlog'];

export function BoardPage() {
  const { navigateToIssue } = useAppStore();
  const { issues, loadIssues, loading } = useIssueStore();

  useEffect(() => {
    loadIssues({ pageSize: 200 });
  }, [loadIssues]);

  const columnIssues = (status: IssueStatus): Issue[] =>
    issues.filter((i) => i.status === status);

  return (
    <div className="flex h-full overflow-hidden">
      {loading && issues.length === 0 ? (
        <div className="flex items-center justify-center w-full">
          <div className="w-5 h-5 border-2 border-(--color-accent) border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="flex gap-4 p-4 overflow-x-auto w-full">
          {BOARD_COLUMNS.map((status) => {
            const items = columnIssues(status);
            return (
              <div key={status} className="flex flex-col w-64 min-w-[256px] shrink-0">
                {/* Column header */}
                <div className="flex items-center gap-2 px-2 py-2 mb-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: getStatusColor(status) }}
                  />
                  <span className="text-[14px] font-medium text-(--color-text-primary)">
                    {STATUS_LABELS[status]}
                  </span>
                  <span className="text-[12px] text-(--color-text-tertiary) ml-auto">
                    {items.length}
                  </span>
                </div>

                {/* Cards */}
                <div className="flex-1 space-y-2 overflow-y-auto">
                  {items.map((issue) => (
                    <button
                      key={issue.id}
                      onClick={() => navigateToIssue(issue.id)}
                      className="w-full text-left p-3 rounded-lg bg-(--color-card) border border-(--color-border) hover:border-(--color-accent)/30 transition-colors"
                    >
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span className="text-[12px] text-(--color-text-tertiary) font-mono">
                          #{issue.id}
                        </span>
                        <StatusBadge status={issue.status} />
                      </div>
                      <p className="text-[14px] text-(--color-text-primary) line-clamp-2 leading-snug">
                        {issue.title}
                      </p>
                      <div className="flex items-center gap-2 mt-2 text-[12px] text-(--color-text-tertiary)">
                        {issue.agentType && <span>{issue.agentType}</span>}
                        <span className="ml-auto">{formatRelative(issue.updatedAt)}</span>
                      </div>
                    </button>
                  ))}
                  {items.length === 0 && (
                    <div className="text-center text-[13px] text-(--color-text-tertiary) py-8">
                      No issues
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
