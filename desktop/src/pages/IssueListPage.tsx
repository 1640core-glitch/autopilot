import { useEffect, useState } from 'react';
import { useAppStore } from '../store/app.ts';
import { useIssueStore } from '../store/issues.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { formatRelative } from '../utils/date.ts';
import { STATUS_LABELS } from '../utils/status.ts';
import type { IssueStatus } from '../types/issue.ts';

const STATUSES: (IssueStatus | null)[] = [null, 'review', 'assigned', 'pending', 'suspended', 'backlog', 'closed'];

export function IssueListPage() {
  const { searchQuery, setSearchQuery, selectedStatus, setSelectedStatus, setSelectedIssueId } = useAppStore();
  const { issues, total, loading, error, changedIds, page, pageSize, loadIssues, setPage, setPageSize } = useIssueStore();

  const [inputValue, setInputValue] = useState(searchQuery);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(inputValue);
    }, 300);
    return () => clearTimeout(timer);
  }, [inputValue, setSearchQuery]);

  useEffect(() => {
    loadIssues({ search: searchQuery, status: selectedStatus });
  }, [loadIssues, searchQuery, selectedStatus, page, pageSize]);

  useEffect(() => {
    setFocusedIndex(-1);
  }, [issues]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'j' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setFocusedIndex(prev => Math.min(prev + 1, issues.length - 1));
      } else if (e.key === 'k' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setFocusedIndex(prev => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        if (focusedIndex >= 0 && focusedIndex < issues.length) {
          setSelectedIssueId(issues[focusedIndex].id);
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [issues, focusedIndex, setSelectedIssueId]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="flex flex-col h-full">
      {/* Filters bar */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-(--color-border)">
        {/* Status filters */}
        <div className="flex items-center gap-1">
          {STATUSES.map((s) => (
            <button
              key={s ?? 'all'}
              onClick={() => setSelectedStatus(s)}
              className={`px-2 py-0.5 rounded text-[13px] transition-colors ${
                selectedStatus === s
                  ? 'bg-(--color-accent) text-white'
                  : 'text-(--color-text-secondary) hover:bg-(--color-surface-hover)'
              }`}
            >
              {s === null ? 'All' : STATUS_LABELS[s]}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        {/* Search */}
        <div className="relative">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Filter issues..."
            className="w-48 px-2.5 py-1 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent)"
          />
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mx-4 mt-2 px-3 py-2 rounded-md bg-red-500/10 border border-red-500/20 text-red-400 text-[14px]">
          {error}
          <button onClick={() => loadIssues()} className="ml-2 underline">Retry</button>
        </div>
      )}

      {/* Table */}
      <div className="flex-1 overflow-auto">
        {loading && issues.length === 0 ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-5 h-5 border-2 border-(--color-accent) border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <table className="w-full">
            <thead className="sticky top-0 bg-(--color-background) z-10">
              <tr className="border-b border-(--color-border)">
                <th className="text-left text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider px-4 py-2 w-16">ID</th>
                <th className="text-left text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider px-4 py-2">Title</th>
                <th className="text-left text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider px-4 py-2 w-24">Status</th>
                <th className="text-left text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider px-4 py-2 w-32">Type</th>
                <th className="text-left text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider px-4 py-2 w-28">Updated</th>
              </tr>
            </thead>
            <tbody>
              {issues.map((issue, index) => (
                <tr
                  key={issue.id}
                  onClick={() => setSelectedIssueId(issue.id)}
                  className={`border-b border-(--color-border-subtle) cursor-pointer transition-colors hover:bg-(--color-surface-hover) ${
                    changedIds.has(issue.id) ? 'status-changed' : ''
                  } ${index === focusedIndex ? 'bg-(--color-surface-hover)' : ''}`}
                >
                  <td className="px-4 py-2 text-[14px] text-(--color-text-tertiary) font-mono">
                    {issue.id}
                  </td>
                  <td className="px-4 py-2">
                    <span className="text-[14px] text-(--color-text-primary) line-clamp-1">
                      {issue.title}
                    </span>
                    {issue.workingDir && (
                      <span className="text-[12px] text-(--color-text-tertiary) ml-2">
                        {issue.workingDir.split('/').pop()}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2">
                    <StatusBadge status={issue.status} />
                  </td>
                  <td className="px-4 py-2 text-[13px] text-(--color-text-tertiary)">
                    {issue.agentType ?? '-'}
                  </td>
                  <td className="px-4 py-2 text-[13px] text-(--color-text-tertiary)">
                    {formatRelative(issue.updatedAt)}
                  </td>
                </tr>
              ))}
              {issues.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-sm text-(--color-text-tertiary)">
                    No issues found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-2 border-t border-(--color-border) text-[13px] text-(--color-text-secondary)">
          <div className="flex items-center gap-2">
            <span>{total} issues</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="bg-(--color-surface) border border-(--color-border) rounded px-1 py-0.5 text-[13px] text-(--color-text-primary)"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <span>per page</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page <= 1}
              className="px-2 py-0.5 rounded hover:bg-(--color-surface-hover) disabled:opacity-30"
            >
              Prev
            </button>
            <span className="px-2">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              className="px-2 py-0.5 rounded hover:bg-(--color-surface-hover) disabled:opacity-30"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
