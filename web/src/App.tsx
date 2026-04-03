import { useState, useEffect, useCallback, useRef } from 'react';
import { useTheme } from './hooks/useTheme';
import { useAutoRefresh } from './hooks/useAutoRefresh';
import { usePagination } from './hooks/usePagination';
import { useIssueFilter } from './hooks/useIssueFilter';
import { useIssues } from './hooks/useIssues';
import { IssueList } from './components/IssueList';
import { IssueDetail } from './components/IssueDetail';
import { IssueForm } from './components/IssueForm';
import { IssueBoard } from './components/IssueBoard';
import { LearningReport } from './LearningReport';

const REFRESH_INTERVAL = 15;

function App() {
  const { theme, toggle } = useTheme();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showLearning, setShowLearning] = useState(false);

  const {
    page,
    pageSize,
    total,
    pageRef,
    pageSizeRef,
    setPage,
    setPageSize,
    setTotal,
    resetPage,
  } = usePagination();

  const {
    searchQuery,
    debouncedSearch,
    selectedStatus,
    searchRef,
    statusRef,
    setSearchQuery,
    setSelectedStatus,
  } = useIssueFilter();

  const {
    issues,
    boardIssues,
    loading,
    error,
    changedIds,
    loadIssues,
    loadIssuesWithPagination,
  } = useIssues({
    pageRef,
    pageSizeRef,
    searchRef,
    statusRef,
    setTotal,
  });

  const loadIssuesRef = useRef<(isBackground?: boolean) => void>(() => {});

  useEffect(() => {
    loadIssuesRef.current = (isBackground = false) => loadIssues(isBackground);
  }, [loadIssues]);

  const isInitialMount = useRef(true);

  useEffect(() => {
    loadIssuesWithPagination(page, pageSize, debouncedSearch, selectedStatus);
  }, []);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    resetPage();
    loadIssuesWithPagination(1, pageSize, debouncedSearch, selectedStatus, false, true);
  }, [debouncedSearch, selectedStatus, loadIssuesWithPagination, pageSize, resetPage]);

  const handleBackgroundRefresh = useCallback(() => {
    loadIssuesRef.current(true);
  }, []);

  const { autoRefresh, countdown, refreshTrigger, toggleAutoRefresh } = useAutoRefresh(
    handleBackgroundRefresh,
    REFRESH_INTERVAL
  );

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
    loadIssuesWithPagination(newPage, pageSizeRef.current, searchRef.current, statusRef.current, false, true);
  }, [loadIssuesWithPagination, setPage, pageSizeRef, searchRef, statusRef]);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    resetPage();
    loadIssuesWithPagination(1, newSize, searchRef.current, statusRef.current);
  }, [loadIssuesWithPagination, setPageSize, resetPage, searchRef, statusRef]);

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
  }, [setSearchQuery]);

  const handleStatusFilterChange = useCallback((status: typeof selectedStatus) => {
    setSelectedStatus(status);
  }, [setSelectedStatus]);

  return (
    <div className="min-h-screen bg-(--color-background) text-(--color-foreground)">
      <header className="p-4 border-b border-(--color-border)">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-3">
          <h1 className="text-xl font-bold whitespace-nowrap">Tasks Dashboard</h1>
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <button
              onClick={() => setShowLearning(true)}
              className="px-3 py-2 rounded-lg bg-(--color-muted) hover:bg-(--color-border) transition-colors flex-shrink-0 whitespace-nowrap"
            >
              Learning
            </button>
            <button
              onClick={() => setShowForm(true)}
              className="px-3 py-2 rounded-lg bg-(--color-accent) text-white hover:opacity-90 transition-colors flex-shrink-0 whitespace-nowrap"
            >
              New Issue
            </button>
            <button
              onClick={() => loadIssues()}
              disabled={loading}
              className="px-3 py-2 rounded-lg bg-(--color-primary) text-white hover:bg-(--color-primary-hover) disabled:opacity-50 transition-colors flex-shrink-0 whitespace-nowrap"
            >
              Refresh
            </button>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={toggleAutoRefresh}
                className={`px-3 py-2 rounded-lg transition-colors whitespace-nowrap ${
                  autoRefresh
                    ? 'bg-(--color-success) text-white'
                    : 'bg-(--color-muted) hover:bg-(--color-border)'
                }`}
              >
                Auto {autoRefresh ? 'ON' : 'OFF'}
              </button>
              {autoRefresh && (
                <span className="text-sm text-(--color-muted-foreground) whitespace-nowrap">
                  {countdown}s
                </span>
              )}
            </div>
            <button
              onClick={toggle}
              className="px-3 py-2 rounded-lg bg-(--color-muted) hover:bg-(--color-border) transition-colors flex-shrink-0 whitespace-nowrap"
            >
              {theme === 'dark' ? 'Light' : theme === 'light' ? 'Gradient' : 'Dark'}
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto p-4">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-4 border-(--color-primary) border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {error && (
          <div className="p-4 rounded-lg bg-(--color-error)/10 text-(--color-error) text-sm mb-4">
            {error}
            <button
              onClick={() => loadIssues()}
              className="ml-2 underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <div className="space-y-6">
            <IssueBoard issues={boardIssues} onSelect={setSelectedId} refreshTrigger={refreshTrigger} />
            <IssueList
              issues={issues}
              onSelect={setSelectedId}
              changedIds={changedIds}
              total={total}
              page={page}
              pageSize={pageSize}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              searchQuery={searchQuery}
              onSearchChange={handleSearchChange}
              selectedStatus={selectedStatus}
              onStatusFilterChange={handleStatusFilterChange}
            />
          </div>
        )}

        {selectedId && (
          <IssueDetail
            issueId={selectedId}
            onClose={() => setSelectedId(null)}
            onStatusChange={loadIssues}
            refreshTrigger={refreshTrigger}
          />
        )}

        {showForm && (
          <IssueForm
            onClose={() => setShowForm(false)}
            onCreate={loadIssues}
          />
        )}

        {showLearning && (
          <LearningReport onClose={() => setShowLearning(false)} />
        )}
      </main>
    </div>
  );
}

export default App;
