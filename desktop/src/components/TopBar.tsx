import { useAppStore } from '../store/app.ts';
import { useIssueStore } from '../store/issues.ts';

const PAGE_TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  chat: 'Chat',
  issues: 'Issues',
  board: 'Board',
  tree: 'Tree',
  settings: 'Settings',
  workers: 'Workers',
};

export function TopBar() {
  const { activePage, setShowIssueForm, setShowCommandPalette } = useAppStore();
  const { loading, loadIssues } = useIssueStore();

  return (
    <header className="flex items-center h-12 px-4 border-b border-(--color-border) bg-(--color-background)">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <h1 className="text-sm font-medium text-(--color-text-primary) truncate">
          {PAGE_TITLES[activePage] ?? activePage}
        </h1>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5">
        {/* Search / Command Palette trigger */}
        <button
          onClick={() => setShowCommandPalette(true)}
          className="flex items-center gap-2 px-2.5 py-1 rounded-md text-[14px] text-(--color-text-tertiary) bg-(--color-surface) hover:bg-(--color-surface-hover) border border-(--color-border) transition-colors"
        >
          <span>Search...</span>
          <kbd className="text-[11px] font-mono bg-(--color-surface-hover) px-1 py-0.5 rounded">
            {'\u2318'}K
          </kbd>
        </button>

        {/* Refresh */}
        <button
          onClick={() => loadIssues({ isBackground: true })}
          disabled={loading}
          className="p-1.5 rounded-md text-(--color-text-secondary) hover:bg-(--color-surface-hover) hover:text-(--color-text-primary) disabled:opacity-40 transition-colors"
          title="Refresh"
        >
          <svg
            className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </button>

        {/* New Issue */}
        <button
          onClick={() => setShowIssueForm(true)}
          className="flex items-center gap-1.5 px-3 py-1 rounded-md text-[14px] font-medium text-white bg-(--color-accent) hover:bg-(--color-accent-hover) transition-colors"
        >
          <span>+</span>
          <span>New Issue</span>
        </button>
      </div>
    </header>
  );
}
