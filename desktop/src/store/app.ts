import { create } from 'zustand';
import type { IssueStatus } from '../types/issue.ts';

export type Page = 'dashboard' | 'issues' | 'board' | 'tree' | 'projects' | 'chat' | 'workers' | 'settings';

interface AppState {
  activePage: Page;
  selectedIssueId: string | null;
  issueReportTabPending: boolean;
  showIssueForm: boolean;
  showCommandPalette: boolean;
  searchQuery: string;
  selectedStatus: IssueStatus | null;
  filterProjectId: string | null;
  sidebarCollapsed: boolean;
  setActivePage: (page: Page) => void;
  setSelectedIssueId: (id: string | null) => void;
  navigateToIssue: (id: string) => void;
  navigateToIssueReport: (id: string) => void;
  clearIssueReportTabPending: () => void;
  navigateToProjectIssues: (projectId: string) => void;
  setShowIssueForm: (show: boolean) => void;
  setShowCommandPalette: (show: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSelectedStatus: (status: IssueStatus | null) => void;
  setFilterProjectId: (id: string | null) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>()((set) => ({
  activePage: 'issues',
  selectedIssueId: null,
  issueReportTabPending: false,
  showIssueForm: false,
  showCommandPalette: false,
  searchQuery: '',
  selectedStatus: null,
  filterProjectId: null,
  sidebarCollapsed: false,
  setActivePage: (activePage) => set({ activePage, selectedIssueId: null, filterProjectId: null }),
  setSelectedIssueId: (selectedIssueId) => set({ selectedIssueId }),
  navigateToIssue: (id) => set({ activePage: 'issues', selectedIssueId: id, issueReportTabPending: false }),
  navigateToIssueReport: (id) => set({ activePage: 'issues', selectedIssueId: id, issueReportTabPending: true }),
  clearIssueReportTabPending: () => set({ issueReportTabPending: false }),
  navigateToProjectIssues: (projectId) => set({ activePage: 'issues', selectedIssueId: null, filterProjectId: projectId }),
  setShowIssueForm: (showIssueForm) => set({ showIssueForm }),
  setShowCommandPalette: (showCommandPalette) => set({ showCommandPalette }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedStatus: (selectedStatus) => set({ selectedStatus }),
  setFilterProjectId: (filterProjectId) => set({ filterProjectId }),
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
}));
