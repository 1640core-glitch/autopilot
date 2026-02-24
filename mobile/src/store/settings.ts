import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

interface SettingsState {
  apiUrl: string;
  apiUser: string;
  apiPass: string;
  defaultWorkingDir: string;
  loaded: boolean;
  setApiUrl: (url: string) => void;
  setApiUser: (user: string) => void;
  setApiPass: (pass: string) => void;
  setDefaultWorkingDir: (dir: string) => void;
  loadSettings: () => Promise<void>;
  saveSettings: () => Promise<void>;
}

const KEYS = {
  apiUrl: 'hellas_api_url',
  apiUser: 'hellas_api_user',
  apiPass: 'hellas_api_pass',
  defaultWorkingDir: 'hellas_default_working_dir',
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  apiUrl: 'https://001.tasks.dddev.dev/api.php',
  apiUser: '',
  apiPass: '',
  defaultWorkingDir: '/Users/nakamuratsubasa/Desktop/hellas-main',
  loaded: false,

  setApiUrl: (url) => set({ apiUrl: url }),
  setApiUser: (user) => set({ apiUser: user }),
  setApiPass: (pass) => set({ apiPass: pass }),
  setDefaultWorkingDir: (dir) => set({ defaultWorkingDir: dir }),

  loadSettings: async () => {
    const [apiUrl, apiUser, apiPass, defaultWorkingDir] = await Promise.all([
      SecureStore.getItemAsync(KEYS.apiUrl),
      SecureStore.getItemAsync(KEYS.apiUser),
      SecureStore.getItemAsync(KEYS.apiPass),
      SecureStore.getItemAsync(KEYS.defaultWorkingDir),
    ]);
    set({
      apiUrl: apiUrl || 'https://001.tasks.dddev.dev/api.php',
      apiUser: apiUser || '',
      apiPass: apiPass || '',
      defaultWorkingDir: defaultWorkingDir || '/Users/nakamuratsubasa/Desktop/hellas-main',
      loaded: true,
    });
  },

  saveSettings: async () => {
    const { apiUrl, apiUser, apiPass, defaultWorkingDir } = get();
    await Promise.all([
      SecureStore.setItemAsync(KEYS.apiUrl, apiUrl),
      SecureStore.setItemAsync(KEYS.apiUser, apiUser),
      SecureStore.setItemAsync(KEYS.apiPass, apiPass),
      SecureStore.setItemAsync(KEYS.defaultWorkingDir, defaultWorkingDir),
    ]);
  },
}));
