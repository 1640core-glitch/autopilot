import { useState } from 'react';
import { useSettingsStore } from '../store/settings.ts';
import { useToastStore } from '../store/toast.ts';
import { invoke } from '@tauri-apps/api/core';

interface WorkerStatus {
  running: boolean;
  pid: number | null;
  startedAt: string | null;
  issuesProcessed: number;
}

export function SettingsPage() {
  const settings = useSettingsStore();
  const { addToast } = useToastStore();
  const [workerStatus, setWorkerStatus] = useState<WorkerStatus | null>(null);
  const [workerLogs, setWorkerLogs] = useState<string[]>([]);

  const checkWorkerStatus = async () => {
    try {
      const status = await invoke<WorkerStatus>('get_worker_status');
      setWorkerStatus(status);
      const logs = await invoke<string[]>('get_worker_logs', { limit: 50 });
      setWorkerLogs(logs);
    } catch {
      // Not in Tauri context
    }
  };

  const handleStartWorker = async () => {
    try {
      await invoke('start_worker', {
        workerPath: settings.workerPath,
        apiUrl: settings.apiUrl,
        apiUser: settings.apiUser,
        apiPass: settings.apiPass,
      });
      addToast('Worker started', 'success');
      checkWorkerStatus();
    } catch (e) {
      addToast(`Failed to start worker: ${e}`, 'error');
    }
  };

  const handleStopWorker = async () => {
    try {
      await invoke('stop_worker');
      addToast('Worker stopped', 'info');
      checkWorkerStatus();
    } catch (e) {
      addToast(`Failed to stop worker: ${e}`, 'error');
    }
  };

  return (
    <div className="p-6 overflow-y-auto h-full max-w-2xl space-y-8">
      {/* API Settings */}
      <section>
        <h2 className="text-sm font-semibold text-(--color-text-primary) mb-4">API Configuration</h2>
        <div className="space-y-3">
          <div>
            <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">API URL</label>
            <input
              type="text"
              value={settings.apiUrl}
              onChange={(e) => settings.setApiUrl(e.target.value)}
              placeholder="https://your-server.com/api.php"
              className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent) font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Username</label>
              <input
                type="text"
                value={settings.apiUser}
                onChange={(e) => settings.setApiUser(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) outline-none focus:border-(--color-accent)"
              />
            </div>
            <div>
              <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Password</label>
              <input
                type="password"
                value={settings.apiPass}
                onChange={(e) => settings.setApiPass(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) outline-none focus:border-(--color-accent)"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Anthropic API */}
      <section>
        <h2 className="text-sm font-semibold text-(--color-text-primary) mb-4">Anthropic API</h2>
        <div>
          <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">API Key</label>
          <input
            type="password"
            value={settings.anthropicApiKey}
            onChange={(e) => settings.setAnthropicApiKey(e.target.value)}
            placeholder="sk-ant-..."
            className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent) font-mono"
          />
          <p className="mt-1 text-[12px] text-(--color-text-tertiary)">
            Claude APIを使った会話型イシュー作成に必要です。未設定時は従来の自動解析が使われます。
          </p>
        </div>
      </section>

      {/* Theme */}
      <section>
        <h2 className="text-sm font-semibold text-(--color-text-primary) mb-4">Appearance</h2>
        <div className="flex items-center gap-3">
          <button
            onClick={() => settings.setTheme('dark')}
            className={`px-4 py-2 rounded-md text-[14px] border transition-colors ${
              settings.theme === 'dark'
                ? 'bg-(--color-accent) text-white border-transparent'
                : 'bg-(--color-surface) text-(--color-text-secondary) border-(--color-border) hover:bg-(--color-surface-hover)'
            }`}
          >
            Dark
          </button>
          <button
            onClick={() => settings.setTheme('light')}
            className={`px-4 py-2 rounded-md text-[14px] border transition-colors ${
              settings.theme === 'light'
                ? 'bg-(--color-accent) text-white border-transparent'
                : 'bg-(--color-surface) text-(--color-text-secondary) border-(--color-border) hover:bg-(--color-surface-hover)'
            }`}
          >
            Light
          </button>
          <button
            onClick={() => settings.setTheme('gradient')}
            className={`px-4 py-2 rounded-md text-[14px] border transition-colors ${
              settings.theme === 'gradient'
                ? 'bg-(--color-accent) text-white border-transparent'
                : 'bg-(--color-surface) text-(--color-text-secondary) border-(--color-border) hover:bg-(--color-surface-hover)'
            }`}
          >
            Gradient
          </button>
        </div>
      </section>

      {/* Auto refresh */}
      <section>
        <h2 className="text-sm font-semibold text-(--color-text-primary) mb-4">Auto Refresh</h2>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoRefresh}
              onChange={(e) => settings.setAutoRefresh(e.target.checked)}
              className="w-4 h-4 rounded accent-(--color-accent)"
            />
            <span className="text-[14px] text-(--color-text-primary)">Enable auto refresh</span>
          </label>
          <div className="flex items-center gap-2">
            <span className="text-[13px] text-(--color-text-tertiary)">Interval:</span>
            <select
              value={settings.refreshInterval}
              onChange={(e) => settings.setRefreshInterval(Number(e.target.value))}
              className="bg-(--color-surface) border border-(--color-border) rounded px-2 py-1 text-[13px] text-(--color-text-primary)"
            >
              <option value={5}>5s</option>
              <option value={10}>10s</option>
              <option value={15}>15s</option>
              <option value={30}>30s</option>
              <option value={60}>60s</option>
            </select>
          </div>
        </div>
      </section>

      {/* Worker Management */}
      <section>
        <h2 className="text-sm font-semibold text-(--color-text-primary) mb-4">Worker Management</h2>
        <div className="space-y-3">
          <div>
            <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Worker Script Path</label>
            <input
              type="text"
              value={settings.workerPath}
              onChange={(e) => settings.setWorkerPath(e.target.value)}
              placeholder="/path/to/hellas/worker/worker.py"
              className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent) font-mono"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleStartWorker}
              disabled={!settings.workerPath || !settings.apiUrl}
              className="px-3 py-1.5 rounded-md text-[14px] font-medium bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40 transition-colors"
            >
              Start Worker
            </button>
            <button
              onClick={handleStopWorker}
              className="px-3 py-1.5 rounded-md text-[14px] font-medium bg-red-600 text-white hover:bg-red-500 transition-colors"
            >
              Stop Worker
            </button>
            <button
              onClick={checkWorkerStatus}
              className="px-3 py-1.5 rounded-md text-[14px] text-(--color-text-secondary) bg-(--color-surface) border border-(--color-border) hover:bg-(--color-surface-hover) transition-colors"
            >
              Check Status
            </button>
          </div>

          {workerStatus && (
            <div className="p-3 rounded-lg bg-(--color-surface) border border-(--color-border) text-[14px]">
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`w-2 h-2 rounded-full ${workerStatus.running ? 'bg-emerald-400' : 'bg-gray-500'}`}
                />
                <span className="text-(--color-text-primary)">
                  {workerStatus.running ? 'Running' : 'Stopped'}
                </span>
                {workerStatus.pid && (
                  <span className="text-(--color-text-tertiary) font-mono">PID: {workerStatus.pid}</span>
                )}
              </div>
            </div>
          )}

          {/* Log viewer */}
          {workerLogs.length > 0 && (
            <div className="mt-2">
              <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Logs</label>
              <pre className="mt-1 p-3 rounded-lg bg-(--color-surface) border border-(--color-border) text-[12px] font-mono text-(--color-text-secondary) max-h-48 overflow-auto">
                {workerLogs.join('\n')}
              </pre>
            </div>
          )}
        </div>
      </section>

      {/* Keyboard shortcuts */}
      <section>
        <h2 className="text-sm font-semibold text-(--color-text-primary) mb-4">Keyboard Shortcuts</h2>
        <div className="space-y-1 text-[14px]">
          {[
            ['\u2318 + K', 'Command palette'],
            ['D', 'Go to Dashboard'],
            ['I', 'Go to Issues'],
            ['B', 'Go to Board'],
            ['T', 'Go to Tree'],
            [',', 'Go to Settings'],
            ['C', 'Create new issue'],
            ['R', 'Refresh'],
            ['Esc', 'Close dialog / Deselect'],
          ].map(([key, desc]) => (
            <div key={key} className="flex items-center justify-between py-1">
              <span className="text-(--color-text-secondary)">{desc}</span>
              <kbd className="text-[12px] font-mono bg-(--color-surface) border border-(--color-border) px-1.5 py-0.5 rounded text-(--color-text-tertiary)">
                {key}
              </kbd>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
