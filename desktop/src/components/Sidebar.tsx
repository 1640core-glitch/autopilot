import { useAppStore, type Page } from '../store/app.ts';
import { useSettingsStore } from '../store/settings.ts';

const NAV_ITEMS: { id: Page; label: string; icon: string; shortcut: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '\u25A0', shortcut: 'D' },
  { id: 'chat', label: 'Chat', icon: '\u2709', shortcut: 'H' },
  { id: 'issues', label: 'Issues', icon: '\u25CB', shortcut: 'I' },
  { id: 'board', label: 'Board', icon: '\u2630', shortcut: 'B' },
  { id: 'tree', label: 'Tree', icon: '\u2442', shortcut: 'T' },
  { id: 'workers', label: 'Workers', icon: '⚡', shortcut: 'W' },
  { id: 'settings', label: 'Settings', icon: '\u2699', shortcut: ',' },
];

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
      <nav className="flex-1 py-2 px-2 space-y-0.5">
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
              <span className="w-4 text-center text-sm opacity-70">{item.icon}</span>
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
          <span className="w-4 text-center text-sm opacity-70">
            {theme === 'dark' ? '\u263E' : theme === 'light' ? '\u2600' : '\u2728'}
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
