import { create } from 'zustand';
import type { Issue, IssueComment, IssueStatus } from '../types/issue.ts';
import { fetchIssues, fetchIssue, fetchComments, fetchChildIssues } from '../api/issues.ts';
import { STATUS_ORDER } from '../utils/status.ts';

function sortIssues(issues: Issue[]): Issue[] {
  return [...issues].sort((a, b) => {
    const statusDiff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    if (statusDiff !== 0) return statusDiff;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

interface IssueStore {
  issues: Issue[];
  total: number;
  loading: boolean;
  error: string | null;
  changedIds: Set<string>;
  page: number;
  pageSize: number;

  // Detail
  selectedIssue: Issue | null;
  selectedComments: IssueComment[];
  childIssues: Issue[];
  detailLoading: boolean;

  // Dashboard
  allIssues: Issue[];
  allIssuesLoading: boolean;

  // Actions
  loadIssues: (params?: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: IssueStatus | null;
    isBackground?: boolean;
  }) => Promise<void>;
  loadAllIssues: () => Promise<void>;
  loadIssueDetail: (id: string) => Promise<void>;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  clearDetail: () => void;
}

const prevStatuses = new Map<string, string>();

export const useIssueStore = create<IssueStore>()((set, get) => ({
  issues: [],
  total: 0,
  loading: false,
  error: null,
  changedIds: new Set<string>(),
  page: 1,
  pageSize: 25,

  selectedIssue: null,
  selectedComments: [],
  childIssues: [],
  detailLoading: false,

  allIssues: [],
  allIssuesLoading: false,

  loadIssues: async (params) => {
    const state = get();
    const page = params?.page ?? state.page;
    const pageSize = params?.pageSize ?? state.pageSize;
    const isBackground = params?.isBackground ?? false;

    if (!isBackground) set({ loading: true });
    set({ error: null });

    try {
      const offset = (page - 1) * pageSize;
      const result = await fetchIssues({
        limit: pageSize,
        offset,
        search: params?.search || undefined,
        statuses: params?.status ? [params.status] : undefined,
      });

      // Detect changed statuses
      if (isBackground && prevStatuses.size > 0) {
        const changed = new Set<string>();
        for (const issue of result.issues) {
          const prev = prevStatuses.get(issue.id);
          if (prev !== undefined && prev !== issue.status) {
            changed.add(issue.id);
          }
        }
        if (changed.size > 0) {
          set({ changedIds: changed });
          setTimeout(() => set({ changedIds: new Set() }), 3000);
        }
      }

      for (const issue of result.issues) {
        prevStatuses.set(issue.id, issue.status);
      }

      set({
        issues: sortIssues(result.issues),
        total: result.total,
        loading: false,
        page,
        pageSize,
      });
    } catch (e) {
      set({
        error: e instanceof Error ? e.message : 'Failed to load issues',
        loading: false,
      });
    }
  },

  loadAllIssues: async () => {
    set({ allIssuesLoading: true });
    try {
      const result = await fetchIssues({ limit: 500 });
      set({ allIssues: result.issues, allIssuesLoading: false });
    } catch {
      set({ allIssuesLoading: false });
    }
  },

  loadIssueDetail: async (id: string) => {
    set({ detailLoading: true });
    try {
      const [issue, comments, children] = await Promise.all([
        fetchIssue(id),
        fetchComments(id),
        fetchChildIssues(id),
      ]);
      set({
        selectedIssue: issue,
        selectedComments: comments,
        childIssues: children,
        detailLoading: false,
      });
    } catch {
      set({ detailLoading: false });
    }
  },

  setPage: (page) => set({ page }),
  setPageSize: (pageSize) => set({ pageSize, page: 1 }),
  clearDetail: () => set({ selectedIssue: null, selectedComments: [], childIssues: [] }),
}));
