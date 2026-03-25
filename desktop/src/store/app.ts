import { create } from 'zustand';
import type { IssueStatus } from '../types/issue.ts';

export type Page = 'dashboard' | 'issues' | 'board' | 'tree' | 'projects' | 'chat' | 'workers' | 'settings';

interface AppState {
  activePage: Page;
  selectedIssueId: string | null;
  showIssueForm: boolean;
  showCommandPalette: boolean;
  searchQuery: string;
  selectedStatus: IssueStatus | null;
  sidebarCollapsed: boolean;
  setActivePage: (page: Page) => void;
  setSelectedIssueId: (id: string | null) => void;
  navigateToIssue: (id: string) => void;
  setShowIssueForm: (show: boolean) => void;
  setShowCommandPalette: (show: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSelectedStatus: (status: IssueStatus | null) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>()((set) => ({
  activePage: 'issues',
  selectedIssueId: null,
  showIssueForm: false,
  showCommandPalette: false,
  searchQuery: '',
  selectedStatus: null,
  sidebarCollapsed: false,
  setActivePage: (activePage) => set({ activePage, selectedIssueId: null }),
  setSelectedIssueId: (selectedIssueId) => set({ selectedIssueId }),
  navigateToIssue: (id) => set({ activePage: 'issues', selectedIssueId: id }),
  setShowIssueForm: (showIssueForm) => set({ showIssueForm }),
  setShowCommandPalette: (showCommandPalette) => set({ showCommandPalette }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedStatus: (selectedStatus) => set({ selectedStatus }),
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
}));
