import { fetch } from '@tauri-apps/plugin-http';
import { useSettingsStore } from '../store/settings.ts';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  affected?: number;
  lastId?: string;
}

function getApiUrl(): string {
  return useSettingsStore.getState().apiUrl;
}

function getAuthHeader(): string | null {
  const { apiUser, apiPass } = useSettingsStore.getState();
  if (apiUser && apiPass) {
    return 'Basic ' + btoa(`${apiUser}:${apiPass}`);
  }
  return null;
}

export async function executeQuery<T = Record<string, string>[]>(
  sql: string
): Promise<ApiResponse<T>> {
  const apiUrl = getApiUrl();
  if (!apiUrl) {
    throw new Error('API URL not configured. Go to Settings to set it up.');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/x-www-form-urlencoded',
  };

  const auth = getAuthHeader();
  if (auth) {
    headers['Authorization'] = auth;
  }

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers,
    body: `sql=${encodeURIComponent(sql)}`,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error((error as { error?: string }).error || 'Request failed');
  }

  return response.json() as Promise<ApiResponse<T>>;
}

export function escapeString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');
}
