import { useEffect, useState } from 'react';
import { useAppStore } from '../store/app.ts';
import { useIssueStore } from '../store/issues.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { formatRelative } from '../utils/date.ts';
import { STATUS_LABELS, getStatusColor } from '../utils/status.ts';
import type { Issue, IssueStatus } from '../types/issue.ts';
import { fetchIssues } from '../api/issues.ts';

const STAT_STATUSES: IssueStatus[] = ['review', 'assigned', 'pending', 'suspended', 'backlog', 'closed'];

export function DashboardPage() {
  const { setActivePage, navigateToIssue } = useAppStore();
  const { loadIssues } = useIssueStore();
  const [allIssues, setAllIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const result = await fetchIssues({ limit: 500 });
        setAllIssues(result.issues);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const countByStatus = (status: IssueStatus) => allIssues.filter((i) => i.status === status).length;
  const reviewIssues = allIssues.filter((i) => i.status === 'review').slice(0, 5);
  const recentIssues = [...allIssues].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 8);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-5 h-5 border-2 border-(--color-accent) border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 overflow-y-auto h-full space-y-6">
      {/* Stats cards */}
      <div className="grid grid-cols-3 gap-3">
        {STAT_STATUSES.map((status) => (
          <button
            key={status}
            onClick={() => {
              setActivePage('issues');
            }}
            className="flex items-center gap-3 p-4 rounded-lg bg-(--color-card) border border-(--color-border) hover:border-(--color-accent)/30 transition-colors text-left"
          >
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: getStatusColor(status) }}
            />
            <div>
              <p className="text-xl font-semibold text-(--color-text-primary)">{countByStatus(status)}</p>
              <p className="text-[13px] text-(--color-text-tertiary)">{STATUS_LABELS[status]}</p>
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Needs review */}
        <div>
          <h3 className="text-[13px] font-medium text-(--color-text-tertiary) uppercase tracking-wider mb-3">
            Needs Review
          </h3>
          {reviewIssues.length === 0 ? (
            <p className="text-[14px] text-(--color-text-tertiary) py-4">No issues awaiting review</p>
          ) : (
            <div className="space-y-1">
              {reviewIssues.map((issue) => (
                <button
                  key={issue.id}
                  onClick={() => navigateToIssue(issue.id)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-md hover:bg-(--color-surface-hover) transition-colors text-left"
                >
                  <StatusBadge status={issue.status} />
                  <span className="text-[12px] text-(--color-text-tertiary) font-mono">#{issue.id}</span>
                  <span className="text-[14px] text-(--color-text-primary) truncate flex-1">{issue.title}</span>
                  <span className="text-[12px] text-(--color-text-tertiary)">{formatRelative(issue.updatedAt)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent activity */}
        <div>
          <h3 className="text-[13px] font-medium text-(--color-text-tertiary) uppercase tracking-wider mb-3">
            Recent Activity
          </h3>
          <div className="space-y-1">
            {recentIssues.map((issue) => (
              <button
                key={issue.id}
                onClick={() => navigateToIssue(issue.id)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-md hover:bg-(--color-surface-hover) transition-colors text-left"
              >
                <StatusBadge status={issue.status} />
                <span className="text-[12px] text-(--color-text-tertiary) font-mono">#{issue.id}</span>
                <span className="text-[14px] text-(--color-text-primary) truncate flex-1">{issue.title}</span>
                <span className="text-[12px] text-(--color-text-tertiary)">{formatRelative(issue.updatedAt)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div>
        <h3 className="text-[13px] font-medium text-(--color-text-tertiary) uppercase tracking-wider mb-3">
          Quick Actions
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => { useAppStore.getState().setShowIssueForm(true); }}
            className="px-4 py-2 rounded-md text-[14px] font-medium bg-(--color-accent) text-white hover:bg-(--color-accent-hover) transition-colors"
          >
            + New Issue
          </button>
          <button
            onClick={() => { loadIssues(); }}
            className="px-4 py-2 rounded-md text-[14px] text-(--color-text-secondary) bg-(--color-surface) hover:bg-(--color-surface-hover) border border-(--color-border) transition-colors"
          >
            Refresh All
          </button>
        </div>
      </div>
    </div>
  );
}
