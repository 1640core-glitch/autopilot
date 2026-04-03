import { useState, useEffect, useCallback } from 'react';
import { executeQuery } from './api/client';
import { formatDateTime } from './utils/date';

const API_URL = import.meta.env.VITE_API_URL || '';

interface ReflectionEntry {
  id: number;
  issue_id: number;
  summary: string;
  root_cause_type: string;
  severity: 'high' | 'medium' | 'low';
  affected_agent: string;
  recurring: boolean;
  prompt_suggestion: string;
  timestamp: string;
}

interface ReflectionsData {
  version: number;
  entries: ReflectionEntry[];
}

interface ReflectionIssue {
  id: string;
  title: string;
  body: string;
  created_at: string;
}

interface AppliedRecord {
  id: string;
  issue_id: string;
  reflection_ids: string;
  applied_at: string;
}

interface WeeklyRejectStat {
  week: string;
  total: number;
  rejected: number;
}

const SEVERITY_COLORS: Record<string, string> = {
  high: 'text-red-500',
  medium: 'text-amber-500',
  low: 'text-green-500',
};

const SEVERITY_BG: Record<string, string> = {
  high: 'bg-red-500/20',
  medium: 'bg-amber-500/20',
  low: 'bg-green-500/20',
};

interface Props {
  onClose: () => void;
}

export function LearningReport({ onClose }: Props) {
  const [activeSection, setActiveSection] = useState<'knowledge' | 'history' | 'trend' | 'applied'>('knowledge');

  const [reflections, setReflections] = useState<ReflectionEntry[]>([]);
  const [reflectionsLoading, setReflectionsLoading] = useState(true);
  const [reflectionsError, setReflectionsError] = useState<string | null>(null);
  const [agentFilter, setAgentFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');

  const [historyIssues, setHistoryIssues] = useState<ReflectionIssue[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyPage, setHistoryPage] = useState(20);

  const [weeklyStats, setWeeklyStats] = useState<WeeklyRejectStat[]>([]);
  const [trendLoading, setTrendLoading] = useState(false);

  const [appliedRecords, setAppliedRecords] = useState<AppliedRecord[]>([]);
  const [appliedLoading, setAppliedLoading] = useState(false);

  const loadReflections = useCallback(async () => {
    setReflectionsLoading(true);
    setReflectionsError(null);
    try {
      const res = await fetch(API_URL, { method: 'GET', credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch reflections');
      const data: ReflectionsData = await res.json();
      const validated = (data.entries ?? []).filter(
        (e) =>
          e.id !== undefined &&
          e.id !== null &&
          e.issue_id !== undefined &&
          e.issue_id !== null &&
          e.severity !== undefined &&
          e.severity !== null &&
          e.affected_agent !== undefined &&
          e.affected_agent !== null
      );
      setReflections(validated);
    } catch {
      setReflectionsError('reflections.json の取得に失敗しました');
      setReflections([]);
    } finally {
      setReflectionsLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const result = await executeQuery<Record<string, string>[]>(
        "SELECT id, title, body, created_at FROM issues WHERE agent_type='reflection' ORDER BY id DESC"
      );
      if (result.success && result.data) {
        setHistoryIssues(result.data as unknown as ReflectionIssue[]);
        setHistoryPage(20);
      }
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const loadTrend = useCallback(async () => {
    setTrendLoading(true);
    try {
      const result = await executeQuery<Record<string, string>[]>(
        "SELECT strftime('%Y-W%W', created_at) as week, COUNT(*) as total, SUM(CASE WHEN status='closed' AND body LIKE '%reject%' THEN 1 ELSE 0 END) as rejected FROM issues WHERE created_at >= date('now', '-12 weeks') GROUP BY week ORDER BY week ASC"
      );
      if (result.success && result.data) {
        setWeeklyStats(
          result.data.map((r) => ({
            week: r.week,
            total: Number(r.total),
            rejected: Number(r.rejected),
          }))
        );
      }
    } finally {
      setTrendLoading(false);
    }
  }, []);

  const loadApplied = useCallback(async () => {
    setAppliedLoading(true);
    try {
      const result = await executeQuery<Record<string, string>[]>(
        'SELECT id, issue_id, reflection_ids, applied_at FROM issue_reflections_applied ORDER BY id DESC LIMIT 100'
      );
      if (result.success && result.data) {
        setAppliedRecords(result.data as unknown as AppliedRecord[]);
      }
    } finally {
      setAppliedLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReflections();
  }, [loadReflections]);

  useEffect(() => {
    if (activeSection === 'history') loadHistory();
    if (activeSection === 'trend') loadTrend();
    if (activeSection === 'applied') loadApplied();
  }, [activeSection, loadHistory, loadTrend, loadApplied]);

  const filteredReflections = reflections.filter((e) => {
    if (agentFilter && e.affected_agent !== agentFilter) return false;
    if (severityFilter && e.severity !== severityFilter) return false;
    return true;
  });

  const agents = Array.from(new Set(reflections.map((e) => e.affected_agent).filter(Boolean)));

  const maxTotal = weeklyStats.reduce((m, s) => Math.max(m, s.total), 1);

  const SECTIONS = [
    { key: 'knowledge', label: '知識ベース' },
    { key: 'history', label: '学習履歴' },
    { key: 'trend', label: '改善トレンド' },
    { key: 'applied', label: '適用教訓' },
  ] as const;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-(--color-background) rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        <header className="flex items-center justify-between p-4 border-b border-(--color-border)">
          <h2 className="text-lg font-bold">Learning Report</h2>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-(--color-muted) hover:bg-(--color-border) transition-colors"
          >
            閉じる
          </button>
        </header>

        <nav className="flex gap-1 p-3 border-b border-(--color-border)">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              onClick={() => setActiveSection(s.key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeSection === s.key
                  ? 'bg-(--color-primary) text-white'
                  : 'bg-(--color-muted) hover:bg-(--color-border)'
              }`}
            >
              {s.label}
            </button>
          ))}
        </nav>

        <div className="flex-1 overflow-y-auto p-4">
          {activeSection === 'knowledge' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="text-sm text-(--color-muted-foreground)">
                  エントリ数: <span className="font-bold text-(--color-foreground)">{reflections.length}</span>
                  {(agentFilter || severityFilter) && (
                    <span className="ml-1">（フィルタ後: {filteredReflections.length}）</span>
                  )}
                </div>
                <select
                  value={agentFilter}
                  onChange={(e) => setAgentFilter(e.target.value)}
                  className="text-sm px-2 py-1 rounded border border-(--color-border) bg-(--color-background)"
                >
                  <option value="">全エージェント</option>
                  {agents.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="text-sm px-2 py-1 rounded border border-(--color-border) bg-(--color-background)"
                >
                  <option value="">全 severity</option>
                  <option value="high">high</option>
                  <option value="medium">medium</option>
                  <option value="low">low</option>
                </select>
              </div>

              {reflectionsLoading && (
                <div className="flex justify-center py-8">
                  <div className="w-6 h-6 border-2 border-(--color-primary) border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              {reflectionsError && (
                <div className="p-3 rounded bg-(--color-error)/10 text-(--color-error) text-sm">{reflectionsError}</div>
              )}
              {!reflectionsLoading && !reflectionsError && filteredReflections.length === 0 && (
                <p className="text-sm text-(--color-muted-foreground) py-4 text-center">エントリなし</p>
              )}
              {filteredReflections.map((entry) => (
                <div key={entry.id} className="p-3 rounded-lg border border-(--color-border) space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${SEVERITY_BG[entry.severity]} ${SEVERITY_COLORS[entry.severity]}`}>
                      {entry.severity}
                    </span>
                    {entry.recurring && (
                      <span className="text-xs px-2 py-0.5 rounded bg-orange-500/20 text-orange-500 font-medium">recurring</span>
                    )}
                    <span className="text-xs text-(--color-muted-foreground)">{entry.root_cause_type}</span>
                    <span className="text-xs text-(--color-muted-foreground)">agent: {entry.affected_agent}</span>
                    <span className="text-xs text-(--color-muted-foreground)">issue #{entry.issue_id}</span>
                  </div>
                  <p className="text-sm">{entry.summary}</p>
                  <p className="text-xs text-(--color-muted-foreground)">改善提案: {entry.prompt_suggestion}</p>
                </div>
              ))}
            </div>
          )}

          {activeSection === 'history' && (
            <div className="space-y-3">
              {historyLoading && (
                <div className="flex justify-center py-8">
                  <div className="w-6 h-6 border-2 border-(--color-primary) border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              {!historyLoading && historyIssues.length === 0 && (
                <p className="text-sm text-(--color-muted-foreground) py-4 text-center">振り返りイシューなし</p>
              )}
              {historyIssues.slice(0, historyPage).map((issue) => (
                <div key={issue.id} className="p-3 rounded-lg border border-(--color-border) space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">#{issue.id} {issue.title}</span>
                    <span className="text-xs text-(--color-muted-foreground) whitespace-nowrap">{formatDateTime(issue.created_at)}</span>
                  </div>
                  {issue.body && (
                    <p className="text-xs text-(--color-muted-foreground) line-clamp-2">{issue.body}</p>
                  )}
                </div>
              ))}
              {!historyLoading && historyIssues.length > historyPage && (
                <div className="flex justify-center pt-2">
                  <button
                    onClick={() => setHistoryPage((p) => p + 20)}
                    className="px-4 py-2 rounded-lg text-sm bg-(--color-muted) hover:bg-(--color-border) transition-colors"
                  >
                    もっと見る ({historyIssues.length - historyPage} 件)
                  </button>
                </div>
              )}
            </div>
          )}

          {activeSection === 'trend' && (
            <div className="space-y-4">
              <p className="text-sm text-(--color-muted-foreground)">週次 reject 率（直近12週）</p>
              {trendLoading && (
                <div className="flex justify-center py-8">
                  <div className="w-6 h-6 border-2 border-(--color-primary) border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              {!trendLoading && weeklyStats.length === 0 && (
                <p className="text-sm text-(--color-muted-foreground) py-4 text-center">データなし</p>
              )}
              {weeklyStats.map((stat) => {
                const rejectRate = stat.total > 0 ? stat.rejected / stat.total : 0;
                const barWidth = Math.round((stat.total / maxTotal) * 100);
                return (
                  <div key={stat.week} className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-(--color-muted-foreground)">
                      <span>{stat.week}</span>
                      <span>{stat.rejected}/{stat.total} ({Math.round(rejectRate * 100)}%)</span>
                    </div>
                    <div className="h-5 bg-(--color-muted) rounded overflow-hidden">
                      <div
                        className="h-full bg-(--color-primary) rounded"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeSection === 'applied' && (
            <div className="space-y-3">
              {appliedLoading && (
                <div className="flex justify-center py-8">
                  <div className="w-6 h-6 border-2 border-(--color-primary) border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              {!appliedLoading && appliedRecords.length === 0 && (
                <p className="text-sm text-(--color-muted-foreground) py-4 text-center">適用教訓記録なし</p>
              )}
              {appliedRecords.map((record) => (
                <div key={record.id} className="p-3 rounded-lg border border-(--color-border) space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">Issue #{record.issue_id}</span>
                    <span className="text-xs text-(--color-muted-foreground) whitespace-nowrap">{formatDateTime(record.applied_at)}</span>
                  </div>
                  <p className="text-xs text-(--color-muted-foreground)">適用 reflection IDs: {record.reflection_ids}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
