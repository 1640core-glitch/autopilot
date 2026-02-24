import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  apiUrl: string;
  workerPath: string;
  apiUser: string;
  apiPass: string;
  anthropicApiKey: string;
  theme: 'dark' | 'light' | 'gradient';
  autoRefresh: boolean;
  refreshInterval: number;
  setApiUrl: (url: string) => void;
  setWorkerPath: (path: string) => void;
  setApiUser: (user: string) => void;
  setApiPass: (pass: string) => void;
  setAnthropicApiKey: (key: string) => void;
  setTheme: (theme: 'dark' | 'light' | 'gradient') => void;
  toggleTheme: () => void;
  setAutoRefresh: (enabled: boolean) => void;
  setRefreshInterval: (interval: number) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      apiUrl: 'https://001.tasks.dddev.dev/api.php',
      workerPath: '',
      apiUser: 'test',
      apiPass: '9bdkRzYEo9VTeCWpmyZN5kZA',
      anthropicApiKey: '',
      theme: 'dark',
      autoRefresh: true,
      refreshInterval: 15,
      setApiUrl: (apiUrl) => set({ apiUrl }),
      setWorkerPath: (workerPath) => set({ workerPath }),
      setApiUser: (apiUser) => set({ apiUser }),
      setApiPass: (apiPass) => set({ apiPass }),
      setAnthropicApiKey: (anthropicApiKey) => set({ anthropicApiKey }),
      setTheme: (theme) => {
        document.documentElement.classList.remove('dark', 'gradient');
        if (theme === 'dark') document.documentElement.classList.add('dark');
        if (theme === 'gradient') document.documentElement.classList.add('gradient');
        set({ theme });
      },
      toggleTheme: () =>
        set((state) => {
          const order: Array<'dark' | 'light' | 'gradient'> = ['dark', 'light', 'gradient'];
          const next = order[(order.indexOf(state.theme) + 1) % order.length];
          document.documentElement.classList.remove('dark', 'gradient');
          if (next === 'dark') document.documentElement.classList.add('dark');
          if (next === 'gradient') document.documentElement.classList.add('gradient');
          return { theme: next };
        }),
      setAutoRefresh: (autoRefresh) => set({ autoRefresh }),
      setRefreshInterval: (refreshInterval) => set({ refreshInterval }),
    }),
    {
      name: 'hellas-settings',
      merge: (persisted, current) => {
        const p = persisted as Partial<SettingsState> | undefined;
        const merged = { ...current, ...p };
        // If persisted had empty apiUrl, fill with defaults
        if (!merged.apiUrl) {
          merged.apiUrl = 'https://001.tasks.dddev.dev/api.php';
          merged.apiUser = 'test';
          merged.apiPass = '9bdkRzYEo9VTeCWpmyZN5kZA';
        }
        return merged;
      },
    }
  )
);
