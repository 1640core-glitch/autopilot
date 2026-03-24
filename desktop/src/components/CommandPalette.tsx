import { useState, useEffect, useCallback, useRef } from 'react';
import { useAppStore, type Page } from '../store/app.ts';
import { useIssueStore } from '../store/issues.ts';
import type { Issue } from '../types/issue.ts';
import { getStatusColor, STATUS_ICONS } from '../utils/status.ts';
import type { IssueStatus } from '../types/issue.ts';

interface Command {
  id: string;
  label: string;
  section: string;
  action: () => void;
  icon?: string;
  issueStatus?: IssueStatus;
}

export function CommandPalette() {
  const { showCommandPalette, setShowCommandPalette, setActivePage, navigateToIssue, setShowIssueForm } = useAppStore();
  const { issues } = useIssueStore();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands: Command[] = [
    { id: 'nav-dashboard', label: 'Go to Dashboard', section: 'Navigation', icon: '\u25A0', action: () => { setActivePage('dashboard' as Page); close(); } },
    { id: 'nav-chat', label: 'Go to Chat', section: 'Navigation', icon: '\u2709', action: () => { setActivePage('chat' as Page); close(); } },
    { id: 'nav-issues', label: 'Go to Issues', section: 'Navigation', icon: '\u25CB', action: () => { setActivePage('issues' as Page); close(); } },
    { id: 'nav-board', label: 'Go to Board', section: 'Navigation', icon: '\u2630', action: () => { setActivePage('board' as Page); close(); } },
    { id: 'nav-tree', label: 'Go to Tree', section: 'Navigation', icon: '\u2442', action: () => { setActivePage('tree' as Page); close(); } },
    { id: 'nav-settings', label: 'Go to Settings', section: 'Navigation', icon: '\u2699', action: () => { setActivePage('settings' as Page); close(); } },
    { id: 'action-new', label: 'Create new issue', section: 'Actions', icon: '+', action: () => { setShowIssueForm(true); close(); } },
  ];

  // Add issue results
  const issueCommands: Command[] = query.length > 0
    ? issues
        .filter((i: Issue) => i.title.toLowerCase().includes(query.toLowerCase()) || i.id === query)
        .slice(0, 8)
        .map((i: Issue) => ({
          id: `issue-${i.id}`,
          label: `#${i.id} ${i.title}`,
          section: 'Issues',
          icon: STATUS_ICONS[i.status],
          issueStatus: i.status,
          action: () => {
            navigateToIssue(i.id);
            close();
          },
        }))
    : [];

  const allCommands = [...issueCommands, ...commands].filter(
    (c) => query.length === 0 || c.label.toLowerCase().includes(query.toLowerCase())
  );

  const close = useCallback(() => {
    setShowCommandPalette(false);
    setQuery('');
    setSelectedIndex(0);
  }, [setShowCommandPalette]);

  useEffect(() => {
    if (showCommandPalette) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [showCommandPalette]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, allCommands.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        allCommands[selectedIndex]?.action();
      } else if (e.key === 'Escape') {
        close();
      }
    },
    [allCommands, selectedIndex, close]
  );

  if (!showCommandPalette) return null;

  // Group by section
  const sections = new Map<string, Command[]>();
  for (const cmd of allCommands) {
    const list = sections.get(cmd.section) ?? [];
    list.push(cmd);
    sections.set(cmd.section, list);
  }

  let flatIndex = 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]" onClick={close}>
      <div className="absolute inset-0 bg-(--color-overlay)" />
      <div
        role="dialog"
        aria-label="Command palette"
        className="relative w-full max-w-lg bg-(--color-card) border border-(--color-border) rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center border-b border-(--color-border) px-4">
          <svg className="w-4 h-4 text-(--color-text-tertiary) mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command or search..."
            className="flex-1 py-3 bg-transparent text-sm text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none"
          />
        </div>
        <div className="max-h-80 overflow-y-auto py-1">
          {allCommands.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-(--color-text-tertiary)">
              No results found
            </div>
          )}
          {[...sections.entries()].map(([section, cmds]) => (
            <div key={section}>
              <div className="px-4 py-1.5 text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">
                {section}
              </div>
              {cmds.map((cmd) => {
                const idx = flatIndex++;
                return (
                  <button
                    key={cmd.id}
                    onClick={cmd.action}
                    className={`w-full flex items-center gap-2.5 px-4 py-2 text-[14px] transition-colors ${
                      idx === selectedIndex
                        ? 'bg-(--color-surface-hover) text-(--color-text-primary)'
                        : 'text-(--color-text-secondary) hover:bg-(--color-surface)'
                    }`}
                  >
                    {cmd.icon && (
                      <span
                        className="w-4 text-center text-sm"
                        style={cmd.issueStatus
                          ? { color: getStatusColor(cmd.issueStatus) }
                          : undefined}
                      >
                        {cmd.icon}
                      </span>
                    )}
                    <span className="flex-1 text-left truncate">{cmd.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
