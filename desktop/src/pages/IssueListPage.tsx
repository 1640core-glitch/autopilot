import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../store/app.ts';
import { useIssueStore } from '../store/issues.ts';
import { useSettingsStore } from '../store/settings.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { formatRelative } from '../utils/date.ts';
import { STATUS_LABELS } from '../utils/status.ts';
import type { IssueStatus } from '../types/issue.ts';
import { useTranslatedTitles } from '../hooks/useTranslatedTitle.ts';

const STATUSES: (IssueStatus | null)[] = [null, 'review', 'assigned', 'pending', 'suspended', 'backlog', 'closed'];

type SortColumn = 'id' | 'project' | 'status' | 'type' | 'updated';
type SortDirection = 'asc' | 'desc';

const STATUS_ORDER: Record<IssueStatus, number> = {
  assigned: 0,
  review: 1,
  pending: 2,
  suspended: 3,
  backlog: 4,
  closed: 5,
};

export function IssueListPage() {
  const { searchQuery, setSearchQuery, selectedStatus, setSelectedStatus, setSelectedIssueId, filterProjectId, setFilterProjectId } = useAppStore();
  const { issues, total, loading, error, changedIds, page, pageSize, loadIssues, setPage, setPageSize, workingDirConflicts } = useIssueStore();
  const { projects } = useSettingsStore();

  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [sortColumn, setSortColumn] = useState<SortColumn>('id');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [groupByProject, setGroupByProject] = useState(false);
  const issueTitles = useMemo(() => issues.map((i) => i.title), [issues]);
  const t = useTranslatedTitles(issueTitles);

  const getProjectName = useCallback((workingDir: string | null | undefined): string => {
    if (!workingDir) return '-';
    const match = projects.find((p) => workingDir === p.path || workingDir.startsWith(p.path + '/'));
    return match ? match.name : (workingDir.split('/').pop() ?? workingDir);
  }, [projects]);

  const handleSortClick = useCallback((column: SortColumn) => {
    setSortColumn((prev) => {
      if (prev === column) {
        setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
        return prev;
      }
      setSortDirection('asc');
      return column;
    });
  }, []);

  const filterProject = useMemo(() => projects.find((p) => p.id === filterProjectId), [projects, filterProjectId]);

  const sortedIssues = useMemo(() => {
    let filtered = issues;
    if (filterProject) {
      filtered = issues.filter((i) => i.workingDir === filterProject.path || i.workingDir?.startsWith(filterProject.path + '/'));
    }
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      let cmp = 0;
      switch (sortColumn) {
        case 'id':
          cmp = Number(a.id) - Number(b.id);
          break;
        case 'project': {
          const pa = getProjectName(a.workingDir);
          const pb = getProjectName(b.workingDir);
          cmp = pa.localeCompare(pb, 'ja');
          break;
        }
        case 'status': {
          const sa = STATUS_ORDER[a.status as IssueStatus] ?? 99;
          const sb = STATUS_ORDER[b.status as IssueStatus] ?? 99;
          cmp = sa - sb;
          break;
        }
        case 'type': {
          const ta = a.agentType ?? '';
          const tb = b.agentType ?? '';
          cmp = ta.localeCompare(tb);
          break;
        }
        case 'updated':
          cmp = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });
    return sorted;
  }, [issues, sortColumn, sortDirection, getProjectName]);

  const groupedIssues = useMemo(() => {
    if (!groupByProject) return null;
    const groups = new Map<string, typeof sortedIssues>();
    for (const issue of sortedIssues) {
      const name = getProjectName(issue.workingDir);
      const group = groups.get(name);
      if (group) group.push(issue);
      else groups.set(name, [issue]);
    }
    return groups;
  }, [groupByProject, sortedIssues, getProjectName]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    loadIssues({ search: debouncedSearch, status: selectedStatus });
  }, [loadIssues, debouncedSearch, selectedStatus, page, pageSize]);

  useEffect(() => {
    setFocusedIndex(-1);
  }, [issues]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (issues.length === 0) return;
    if (e.key === 'j') {
      e.preventDefault();
      setFocusedIndex((prev) => Math.min(prev + 1, issues.length - 1));
    } else if (e.key === 'k') {
      e.preventDefault();
      setFocusedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && focusedIndex >= 0) {
      e.preventDefault();
      setSelectedIssueId(issues[focusedIndex].id);
    }
  }, [issues, focusedIndex, setSelectedIssueId]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="flex flex-col h-full" onKeyDown={handleKeyDown} tabIndex={0}>
      {/* Filters bar */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-(--color-border)">
        {/* Status filters */}
        <div className="flex items-center gap-1" role="group" aria-label="Filter by status">
          {STATUSES.map((s) => (
            <button
              key={s ?? 'all'}
              onClick={() => setSelectedStatus(s)}
              aria-pressed={selectedStatus === s}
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
        {filterProject && (
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-(--color-accent)/10 border border-(--color-accent)/30">
            <span className="text-[13px] text-(--color-accent) font-medium">{filterProject.name}</span>
            <button
              onClick={() => setFilterProjectId(null)}
              className="text-[12px] text-(--color-accent) hover:text-(--color-text-primary) transition-colors"
              title="フィルタ解除"
            >
              ×
            </button>
          </div>
        )}
        <div className="flex-1" />
        {/* Group toggle */}
        <button
          onClick={() => setGroupByProject((v) => !v)}
          className={`px-2 py-0.5 rounded text-[13px] transition-colors ${
            groupByProject
              ? 'bg-(--color-accent) text-white'
              : 'text-(--color-text-secondary) hover:bg-(--color-surface-hover)'
          }`}
        >
          プロジェクト別
        </button>
        {/* Search */}
        <div className="relative">
          <input
            aria-label="Search issues"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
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
                <th className="text-left text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider px-4 py-2 w-16">
                  <button onClick={() => handleSortClick('id')} className="flex items-center gap-0.5 hover:text-(--color-text-primary) transition-colors">
                    ID{sortColumn === 'id' && <span className="ml-0.5">{sortDirection === 'asc' ? '↑' : '↓'}</span>}
                  </button>
                </th>
                <th className="text-left text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider px-4 py-2 w-32">
                  <button onClick={() => handleSortClick('project')} className="flex items-center gap-0.5 hover:text-(--color-text-primary) transition-colors">
                    プロジェクト{sortColumn === 'project' && <span className="ml-0.5">{sortDirection === 'asc' ? '↑' : '↓'}</span>}
                  </button>
                </th>
                <th className="text-left text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider px-4 py-2">Title</th>
                <th className="text-left text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider px-4 py-2 w-24">
                  <button onClick={() => handleSortClick('status')} className="flex items-center gap-0.5 hover:text-(--color-text-primary) transition-colors">
                    Status{sortColumn === 'status' && <span className="ml-0.5">{sortDirection === 'asc' ? '↑' : '↓'}</span>}
                  </button>
                </th>
                <th className="text-left text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider px-4 py-2 w-32">
                  <button onClick={() => handleSortClick('type')} className="flex items-center gap-0.5 hover:text-(--color-text-primary) transition-colors">
                    Type{sortColumn === 'type' && <span className="ml-0.5">{sortDirection === 'asc' ? '↑' : '↓'}</span>}
                  </button>
                </th>
                <th className="text-left text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider px-4 py-2 w-28">
                  <button onClick={() => handleSortClick('updated')} className="flex items-center gap-0.5 hover:text-(--color-text-primary) transition-colors">
                    Updated{sortColumn === 'updated' && <span className="ml-0.5">{sortDirection === 'asc' ? '↑' : '↓'}</span>}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {groupedIssues ? (
                Array.from(groupedIssues.entries()).map(([projectName, groupIssues]) => (
                  <>
                    <tr key={`group-${projectName}`}>
                      <td colSpan={6} className="px-4 py-2 bg-(--color-surface) border-b border-(--color-border)">
                        <span className="text-[13px] font-semibold text-(--color-text-secondary)">{projectName}</span>
                        <span className="ml-2 text-[12px] text-(--color-text-tertiary)">{groupIssues.length}件</span>
                      </td>
                    </tr>
                    {groupIssues.map((issue) => (
                      <tr
                        key={issue.id}
                        onClick={() => setSelectedIssueId(issue.id)}
                        className={`border-b border-(--color-border-subtle) cursor-pointer transition-colors hover:bg-(--color-surface-hover) ${changedIds.has(issue.id) ? 'status-changed' : ''}`}
                      >
                        <td className="px-4 py-2 text-[14px] text-(--color-text-tertiary) font-mono">{issue.id}</td>
                        <td className="px-4 py-2 text-[13px] text-(--color-text-tertiary) max-w-[8rem] truncate">{getProjectName(issue.workingDir)}</td>
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-1.5">
                            {(workingDirConflicts.get(issue.workingDir) ?? 0) >= 2 && (
                              <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" className="text-amber-400 shrink-0" aria-label={`${workingDirConflicts.get(issue.workingDir)} active issues share this working directory`}>
                                <path d="M8 1L1 14h14L8 1zm0 2.5l5.5 9.5h-11L8 3.5zM7.25 7v3h1.5V7h-1.5zm0 4v1.5h1.5V11h-1.5z"/>
                              </svg>
                            )}
                            <span className="text-[14px] text-(--color-text-primary) line-clamp-1">{t(issue.title)}</span>
                          </div>
                          {issue.workingDir && <span className="text-[12px] text-(--color-text-tertiary) ml-2">{issue.workingDir.split('/').pop()}</span>}
                        </td>
                        <td className="px-4 py-2"><StatusBadge status={issue.status} /></td>
                        <td className="px-4 py-2 text-[13px] text-(--color-text-tertiary)">{issue.agentType ?? '-'}</td>
                        <td className="px-4 py-2 text-[13px] text-(--color-text-tertiary)">{formatRelative(issue.updatedAt)}</td>
                      </tr>
                    ))}
                  </>
                ))
              ) : (
                sortedIssues.map((issue, index) => (
                  <tr
                    key={issue.id}
                    onClick={() => setSelectedIssueId(issue.id)}
                    className={`border-b border-(--color-border-subtle) cursor-pointer transition-colors hover:bg-(--color-surface-hover) ${
                      index === focusedIndex ? 'bg-(--color-surface-hover) outline outline-1 outline-(--color-accent)/40' : ''
                    } ${changedIds.has(issue.id) ? 'status-changed' : ''}`}
                  >
                    <td className="px-4 py-2 text-[14px] text-(--color-text-tertiary) font-mono">{issue.id}</td>
                    <td className="px-4 py-2 text-[13px] text-(--color-text-tertiary) max-w-[8rem] truncate">{getProjectName(issue.workingDir)}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-1.5">
                        {(workingDirConflicts.get(issue.workingDir) ?? 0) >= 2 && (
                          <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" className="text-amber-400 shrink-0" aria-label={`${workingDirConflicts.get(issue.workingDir)} active issues share this working directory`}>
                            <path d="M8 1L1 14h14L8 1zm0 2.5l5.5 9.5h-11L8 3.5zM7.25 7v3h1.5V7h-1.5zm0 4v1.5h1.5V11h-1.5z"/>
                          </svg>
                        )}
                        <span className="text-[14px] text-(--color-text-primary) line-clamp-1">{t(issue.title)}</span>
                      </div>
                      {issue.workingDir && <span className="text-[12px] text-(--color-text-tertiary) ml-2">{issue.workingDir.split('/').pop()}</span>}
                    </td>
                    <td className="px-4 py-2"><StatusBadge status={issue.status} /></td>
                    <td className="px-4 py-2 text-[13px] text-(--color-text-tertiary)">{issue.agentType ?? '-'}</td>
                    <td className="px-4 py-2 text-[13px] text-(--color-text-tertiary)">{formatRelative(issue.updatedAt)}</td>
                  </tr>
                ))
              )}
              {sortedIssues.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-(--color-text-tertiary)">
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
