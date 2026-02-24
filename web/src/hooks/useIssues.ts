import { useState, useCallback, useRef } from 'react';
import { fetchIssues } from '../api/issues';
import type { Issue, IssueStatus } from '../types/issue';

const HIGHLIGHT_DURATION = 3000;

// ステータスの優先順位（APIのORDER BY FIELD順と一致）
const STATUS_ORDER: Record<IssueStatus, number> = {
  review: 0,
  assigned: 1,
  suspended: 2,
  pending: 3,
  backlog: 4,
  closed: 5,
};

// APIと同じソート順を適用（ステータス順 → updated_at 降順）
function sortIssues(issues: Issue[]): Issue[] {
  return [...issues].sort((a, b) => {
    const statusDiff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    if (statusDiff !== 0) return statusDiff;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

interface UseIssuesParams {
  pageRef: React.RefObject<number>;
  pageSizeRef: React.RefObject<number>;
  searchRef: React.RefObject<string>;
  statusRef: React.RefObject<IssueStatus | null>;
  setTotal: (total: number) => void;
}

interface UseIssuesResult {
  issues: Issue[];
  boardIssues: Issue[];
  loading: boolean;
  error: string | null;
  changedIds: Set<string>;
  loadIssues: (isBackground?: boolean) => void;
  loadIssuesWithPagination: (
    targetPage: number,
    targetPageSize: number,
    search: string,
    status: IssueStatus | null,
    isBackground?: boolean,
    skipLoading?: boolean
  ) => Promise<void>;
}

export function useIssues({
  pageRef,
  pageSizeRef,
  searchRef,
  statusRef,
  setTotal,
}: UseIssuesParams): UseIssuesResult {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [boardIssues, setBoardIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [changedIds, setChangedIds] = useState<Set<string>>(new Set());

  const prevIssuesRef = useRef<Map<string, string>>(new Map());

  const loadIssuesWithPagination = useCallback(
    async (
      targetPage: number,
      targetPageSize: number,
      search: string,
      status: IssueStatus | null,
      isBackground = false,
      skipLoading = false
    ) => {
      if (!isBackground && !skipLoading) {
        setLoading(true);
      }
      setError(null);
      try {
        const hasFilters = search || status !== null;
        if (isBackground && !hasFilters) {
          const { issues: data } = await fetchIssues({
            statuses: ['pending', 'assigned', 'suspended', 'review', 'backlog'],
          });

          if (prevIssuesRef.current.size > 0) {
            const changed = new Set<string>();
            for (const issue of data) {
              const prevStatus = prevIssuesRef.current.get(issue.id);
              if (prevStatus !== undefined && prevStatus !== issue.status) {
                changed.add(issue.id);
              }
            }
            if (changed.size > 0) {
              setChangedIds(changed);
              setTimeout(() => setChangedIds(new Set()), HIGHLIGHT_DURATION);
            }
          }

          const statusMap = new Map<string, string>();
          for (const issue of data) {
            statusMap.set(issue.id, issue.status);
          }
          prevIssuesRef.current = statusMap;

          setIssues((currentIssues) => {
            const currentIds = new Set(currentIssues.map((i) => i.id));
            const newIds = new Set(data.map((i) => i.id));
            const remainingCurrent = currentIssues.filter(
              (i) => i.status === 'closed' || newIds.has(i.id)
            );
            const newIssues = data.filter((i) => !currentIds.has(i.id));
            const updatedCurrent = remainingCurrent.map((i) => {
              const updated = data.find((d) => d.id === i.id);
              return updated ?? i;
            });
            return sortIssues([...updatedCurrent, ...newIssues]);
          });
          setBoardIssues(sortIssues(data));
        } else {
          const offset = (targetPage - 1) * targetPageSize;
          const [pagedResult, allResult] = await Promise.all([
            fetchIssues({
              limit: targetPageSize,
              offset,
              search: search || undefined,
              statuses: status !== null ? [status] : undefined,
            }),
            fetchIssues(),
          ]);

          setTotal(pagedResult.total);
          setIssues(pagedResult.issues);
          setBoardIssues(allResult.issues);

          const statusMap = new Map<string, string>();
          for (const issue of allResult.issues) {
            statusMap.set(issue.id, issue.status);
          }
          prevIssuesRef.current = statusMap;
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load issues');
      } finally {
        if (!isBackground && !skipLoading) {
          setLoading(false);
        }
      }
    },
    [setTotal]
  );

  const loadIssues = useCallback(
    (isBackground = false) => {
      return loadIssuesWithPagination(
        pageRef.current,
        pageSizeRef.current,
        searchRef.current,
        statusRef.current,
        isBackground
      );
    },
    [loadIssuesWithPagination, pageRef, pageSizeRef, searchRef, statusRef]
  );

  return {
    issues,
    boardIssues,
    loading,
    error,
    changedIds,
    loadIssues,
    loadIssuesWithPagination,
  };
}
