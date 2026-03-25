import { useEffect, useRef } from 'react';
import { isPermissionGranted, requestPermission, sendNotification, registerActionTypes, onAction } from '@tauri-apps/plugin-notification';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { TopBar } from './components/TopBar.tsx';
import { CommandPalette } from './components/CommandPalette.tsx';
import { IssueFormModal } from './components/IssueForm.tsx';
import { ToastContainer } from './components/Toast.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { ChatPage } from './pages/ChatPage.tsx';
import { IssueListPage } from './pages/IssueListPage.tsx';
import { IssueDetailPage } from './pages/IssueDetailPage.tsx';
import { BoardPage } from './pages/BoardPage.tsx';
import { TreePage } from './pages/TreePage.tsx';
import { WorkerStatusPage } from './pages/WorkerStatusPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { ProjectsPage } from './pages/ProjectsPage.tsx';
import { useAppStore } from './store/app.ts';
import { useIssueStore } from './store/issues.ts';
import { useSettingsStore } from './store/settings.ts';

function PageContent() {
  const { activePage, selectedIssueId } = useAppStore();

  // Show detail page when an issue is selected (on the issues page)
  if (selectedIssueId && activePage === 'issues') {
    return <IssueDetailPage />;
  }

  switch (activePage) {
    case 'dashboard':
      return <DashboardPage />;
    case 'chat':
      return <ChatPage />;
    case 'issues':
      return <IssueListPage />;
    case 'board':
      return <BoardPage />;
    case 'tree':
      return <TreePage />;
    case 'projects':
      return <ProjectsPage />;
    case 'workers':
      return <WorkerStatusPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <IssueListPage />;
  }
}

export function App() {
  const {
    setActivePage,
    setShowCommandPalette,
    setShowIssueForm,
    setSelectedIssueId,
    showCommandPalette,
    showIssueForm,
    selectedIssueId,
  } = useAppStore();
  const { loadIssues, changedIds, issues } = useIssueStore();
  const { autoRefresh, refreshInterval, notificationsEnabled } = useSettingsStore();
  const refreshTimerRef = useRef<number | null>(null);
  const pendingReviewIdsRef = useRef<string[]>([]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore when typing in inputs
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
        if (e.key === 'Escape') {
          (target as HTMLInputElement).blur();
        }
        return;
      }

      // Cmd+K: Command palette
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowCommandPalette(true);
        return;
      }

      // Escape: close modals/deselect
      if (e.key === 'Escape') {
        if (showCommandPalette) {
          setShowCommandPalette(false);
        } else if (showIssueForm) {
          setShowIssueForm(false);
        } else if (selectedIssueId) {
          setSelectedIssueId(null);
        }
        return;
      }

      // Navigation shortcuts (only when no modals open)
      if (showCommandPalette || showIssueForm) return;

      switch (e.key) {
        case 'd': setActivePage('dashboard'); break;
        case 'h': setActivePage('chat'); break;
        case 'i': setActivePage('issues'); break;
        case 'b': setActivePage('board'); break;
        case 't': setActivePage('tree'); break;
        case 'p': setActivePage('projects'); break;
        case 'w': setActivePage('workers'); break;
        case ',': setActivePage('settings'); break;
        case 'c': setShowIssueForm(true); break;
        case 'r': loadIssues({ isBackground: true }); break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    setActivePage,
    setShowCommandPalette,
    setShowIssueForm,
    setSelectedIssueId,
    showCommandPalette,
    showIssueForm,
    selectedIssueId,
    loadIssues,
  ]);

  // Auto refresh
  useEffect(() => {
    if (refreshTimerRef.current) {
      clearInterval(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
    if (autoRefresh) {
      refreshTimerRef.current = window.setInterval(() => {
        loadIssues({ isBackground: true });
      }, refreshInterval * 1000);
    }
    return () => {
      if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
    };
  }, [autoRefresh, refreshInterval, loadIssues]);

  // Setup notification action listener
  useEffect(() => {
    let unlisten: (() => void) | null = null;

    async function setup() {
      try {
        await registerActionTypes([{
          id: 'hellas-review',
          actions: [{ id: 'open', title: 'Open', foreground: true }],
        }]);
        const listener = await onAction(() => {
          const issueId = pendingReviewIdsRef.current[0];
          setActivePage('issues');
          if (issueId) setSelectedIssueId(issueId);
        });
        unlisten = () => listener.unregister();
      } catch { /* not in Tauri context */ }
    }

    setup();
    return () => { unlisten?.(); };
  }, [setActivePage, setSelectedIssueId]);

  // Send notifications when issues change to review
  useEffect(() => {
    if (changedIds.size === 0 || !notificationsEnabled) return;

    const reviewIssues = issues.filter(
      (issue) => changedIds.has(issue.id) && issue.status === 'review',
    );
    if (reviewIssues.length === 0) return;

    pendingReviewIdsRef.current = reviewIssues.map((i) => i.id);

    async function notify() {
      try {
        let granted = await isPermissionGranted();
        if (!granted) {
          const permission = await requestPermission();
          granted = permission === 'granted';
        }
        if (!granted) return;

        for (const issue of reviewIssues) {
          sendNotification({
            title: 'Review Ready',
            body: `#${issue.id} ${issue.title}`,
            actionTypeId: 'hellas-review',
          });
        }
      } catch { /* not in Tauri context */ }
    }

    notify();
  }, [changedIds, issues, notificationsEnabled]);

  // Initial load
  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  return (
    <div className="flex h-screen overflow-hidden bg-(--color-background) text-(--color-foreground)">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <TopBar />
        <main className="flex-1 overflow-hidden">
          <ErrorBoundary>
            <PageContent />
          </ErrorBoundary>
        </main>
      </div>

      {/* Modals */}
      <CommandPalette />
      <IssueFormModal />
      <ToastContainer />
    </div>
  );
}
