import type { ReactNode } from 'react';
import { useAppStore, type Page } from '../store/app.ts';
import { useSettingsStore } from '../store/settings.ts';

const NAV_ITEMS: { id: Page; label: string; icon: ReactNode; shortcut: string }[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="5.5" height="5.5" rx="0.5"/>
        <rect x="8.5" y="2" width="5.5" height="5.5" rx="0.5"/>
        <rect x="2" y="8.5" width="5.5" height="5.5" rx="0.5"/>
        <rect x="8.5" y="8.5" width="5.5" height="5.5" rx="0.5"/>
      </svg>
    ),
    shortcut: 'D',
  },
  {
    id: 'chat',
    label: 'Chat',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="1.5" y="3.5" width="13" height="9" rx="1"/>
        <path d="M1.5 5L8 9.5L14.5 5"/>
      </svg>
    ),
    shortcut: 'H',
  },
  {
    id: 'issues',
    label: 'Issues',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="8" cy="8" r="6"/>
        <path d="M8 5v3.5M8 10.5v.5"/>
      </svg>
    ),
    shortcut: 'I',
  },
  {
    id: 'board',
    label: 'Board',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="3" height="9" rx="0.5"/>
        <rect x="6.5" y="3" width="3" height="5.5" rx="0.5"/>
        <rect x="11" y="3" width="3" height="7.5" rx="0.5"/>
      </svg>
    ),
    shortcut: 'B',
  },
  {
    id: 'tree',
    label: 'Tree',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="4" cy="4" r="1.5"/>
        <circle cx="4" cy="12" r="1.5"/>
        <circle cx="12" cy="8" r="1.5"/>
        <path d="M4 5.5V10.5M4 8H10.5"/>
      </svg>
    ),
    shortcut: 'T',
  },
  {
    id: 'workers',
    label: 'Workers',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 2L5 8H8.5L7 14L11 8H7.5L9 2z"/>
      </svg>
    ),
    shortcut: 'W',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="8" cy="8" r="2.5"/>
        <path d="M8 5.5V2M10.2 6.75L11.5 6M10.2 9.25L11.5 10M8 10.5V13M5.8 9.25L4.5 10M5.8 6.75L4.5 6"/>
      </svg>
    ),
    shortcut: ',',
  },
];

const ICON_MOON = (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 8.5A6 6 0 1 1 7.5 2 4.7 4.7 0 0 0 14 8.5z"/>
  </svg>
);

const ICON_SUN = (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="8" cy="8" r="2.5"/>
    <path d="M8 5.5V2M8 10.5V14M5.5 8H2M10.5 8H14M6.2 6.2L4.8 4.8M9.8 9.8L11.2 11.2M9.8 6.2L11.2 4.8M6.2 9.8L4.8 11.2"/>
  </svg>
);

const ICON_SPARKLES = (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 2L9.5 6.5L14 8L9.5 9.5L8 14L6.5 9.5L2 8L6.5 6.5Z"/>
  </svg>
);

export function Sidebar() {
  const { activePage, setActivePage, sidebarCollapsed } = useAppStore();
  const { theme, toggleTheme } = useSettingsStore();

  return (
    <aside
      className={`flex flex-col h-full bg-(--color-sidebar) border-r border-(--color-border) transition-all duration-200 ${
        sidebarCollapsed ? 'w-14' : 'w-56'
      }`}
    >
      {/* Logo */}
      <div className="flex items-center h-12 px-4 border-b border-(--color-border)">
        {!sidebarCollapsed && (
          <span className="text-sm font-semibold tracking-wide text-(--color-text-primary)">
            Hellas
          </span>
        )}
        {sidebarCollapsed && (
          <span className="text-sm font-bold text-(--color-accent) mx-auto">H</span>
        )}
      </div>

      {/* Navigation */}
      <nav role="navigation" aria-label="Main navigation" className="flex-1 py-2 px-2 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[14px] transition-colors ${
                active
                  ? 'bg-(--color-sidebar-active) text-(--color-text-primary) font-medium'
                  : 'text-(--color-text-secondary) hover:bg-(--color-sidebar-hover) hover:text-(--color-text-primary)'
              }`}
              title={sidebarCollapsed ? item.label : undefined}
            >
              <span className="w-4 flex items-center justify-center opacity-70">{item.icon}</span>
              {!sidebarCollapsed && (
                <>
                  <span className="flex-1 text-left">{item.label}</span>
                  <kbd className="text-[11px] text-(--color-text-tertiary) font-mono">
                    {item.shortcut}
                  </kbd>
                </>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="px-2 py-2 border-t border-(--color-border) space-y-0.5">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[14px] text-(--color-text-secondary) hover:bg-(--color-sidebar-hover) hover:text-(--color-text-primary) transition-colors"
        >
          <span className="w-4 flex items-center justify-center opacity-70">
            {theme === 'dark' ? ICON_MOON : theme === 'light' ? ICON_SUN : ICON_SPARKLES}
          </span>
          {!sidebarCollapsed && (
            <span className="flex-1 text-left">
              {theme === 'dark' ? 'Light mode' : theme === 'light' ? 'Gradient mode' : 'Dark mode'}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
