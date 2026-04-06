import { useEffect, useState } from 'react';
import { fetchComments } from '../api/issues.ts';
import { AGENT_TYPE_LABELS } from '../utils/status.ts';
import { useAppStore } from '../store/app.ts';
import type { AgentType } from '../types/issue.ts';

interface ReportTreeNode {
  id: number;
  title: string;
  agent_type: AgentType;
  status: string;
  parent_id?: number;
  created_at: string;
  updated_at: string;
  duration_seconds: number;
  reject_count: number;
  last_comment_preview?: string;
  children: ReportTreeNode[];
}

interface ReportStats {
  total_issues: number;
  total_duration_seconds: number;
  total_rejects: number;
  reflections_applied: number;
  agents_used: Record<string, number>;
}

interface TimelineItem {
  id: number;
  agent_type: AgentType;
  start: string;
  end: string;
  status: string;
}

interface RejectItem {
  issue_id: number;
  reason_preview: string;
  rejected_at: string;
}

interface ReflectionItem {
  content?: string;
  severity?: string;
  affected_agent?: string;
}

interface ProcessReportData {
  root: { id: number; title: string; agent_type: AgentType; status: string };
  tree: ReportTreeNode[];
  stats: ReportStats;
  timeline: TimelineItem[];
  rejects: RejectItem[];
  reflections?: ReflectionItem[];
}

const AGENT_COLORS: Record<string, string> = {
  dev: '#60a5fa',
  pm: '#c084fc',
  architect: '#fb923c',
  research: '#34d399',
  analyst: '#fbbf24',
  review: '#f472b6',
  reflection: '#9ca3af',
};

function formatDurationHM(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}`;
}

function formatDurationShort(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h${m}m`;
  return `${m}m`;
}

function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function nodeBorderColor(node: ReportTreeNode): string {
  if (node.reject_count > 0) return '#f87171';
  if (node.status === 'closed') return '#4ade80';
  if (node.status === 'review') return '#60a5fa';
  return 'var(--color-border)';
}

function TreeCard({
  node,
  navigateToIssue,
}: {
  node: ReportTreeNode;
  navigateToIssue: (id: string) => void;
}) {
  const agentColor = AGENT_COLORS[node.agent_type] ?? '#9ca3af';
  const borderColor = nodeBorderColor(node);
  const agentLabel = AGENT_TYPE_LABELS[node.agent_type] ?? node.agent_type;

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <button
        onClick={() => navigateToIssue(String(node.id))}
        style={{
          border: `1.5px solid ${borderColor}`,
          borderRadius: 8,
          padding: '8px 12px',
          backgroundColor: 'var(--color-surface)',
          textAlign: 'left',
          cursor: 'pointer',
          minWidth: 180,
          maxWidth: 280,
        }}
        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--color-surface-hover)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--color-surface)'; }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
          <span style={{
            fontSize: 11,
            padding: '1px 6px',
            borderRadius: 4,
            backgroundColor: agentColor + '25',
            color: agentColor,
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}>
            {agentLabel}
          </span>
          <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)', fontFamily: 'monospace' }}>
            #{node.id}
          </span>
        </div>
        <p style={{
          fontSize: 13,
          color: 'var(--color-text-primary)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          margin: '0 0 4px',
        }}>
          {node.title}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>
            {formatDurationShort(node.duration_seconds)}
          </span>
          <span style={{
            fontSize: 11,
            padding: '1px 5px',
            borderRadius: 3,
            backgroundColor: borderColor + '20',
            color: borderColor,
            fontWeight: 500,
          }}>
            {node.status}
          </span>
          {node.reject_count > 0 && (
            <span style={{ fontSize: 11, color: '#f87171' }}>↩{node.reject_count}</span>
          )}
        </div>
      </button>

      {node.children.length > 0 && (
        <div style={{
          marginLeft: 20,
          paddingLeft: 20,
          borderLeft: '1px solid var(--color-border)',
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}>
          {node.children.map((child) => (
            <div key={child.id} style={{ position: 'relative' }}>
              <div style={{
                position: 'absolute',
                left: -21,
                top: 20,
                width: 20,
                height: 1,
                backgroundColor: 'var(--color-border)',
              }} />
              <TreeCard node={child} navigateToIssue={navigateToIssue} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SummaryCards({ stats }: { stats: ReportStats }) {
  const cards = [
    {
      label: '総イシュー数',
      value: String(stats.total_issues),
      icon: '📋',
      color: 'var(--color-info)',
    },
    {
      label: '総所要時間',
      value: formatDurationHM(stats.total_duration_seconds),
      icon: '⏱',
      color: 'var(--color-accent)',
    },
    {
      label: 'reject回数',
      value: String(stats.total_rejects),
      icon: '↩',
      color: stats.total_rejects > 0 ? '#fb923c' : '#4ade80',
    },
    {
      label: '学習適用件数',
      value: String(stats.reflections_applied),
      icon: '🎓',
      color: '#c084fc',
    },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
      {cards.map((card) => (
        <div key={card.label} style={{
          padding: '14px 16px',
          borderRadius: 10,
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 18 }}>{card.icon}</span>
            <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)', fontWeight: 500 }}>
              {card.label}
            </span>
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: card.color, fontVariantNumeric: 'tabular-nums' }}>
            {card.value}
          </div>
        </div>
      ))}
    </div>
  );
}

function FlowTree({ data }: { data: ProcessReportData }) {
  const { navigateToIssue } = useAppStore();

  const rootNode: ReportTreeNode = {
    id: data.root.id,
    title: data.root.title,
    agent_type: data.root.agent_type,
    status: data.root.status,
    created_at: '',
    updated_at: '',
    duration_seconds: data.stats.total_duration_seconds,
    reject_count: 0,
    children: data.tree,
  };

  return (
    <div style={{ overflowX: 'auto', paddingBottom: 8 }}>
      <TreeCard node={rootNode} navigateToIssue={navigateToIssue} />
    </div>
  );
}

function TimelineBar({ timeline }: { timeline: TimelineItem[] }) {
  if (timeline.length === 0) {
    return (
      <p style={{ fontSize: 13, color: 'var(--color-text-tertiary)', fontStyle: 'italic' }}>
        タイムラインデータなし
      </p>
    );
  }

  const sorted = [...timeline].sort(
    (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()
  );

  const t0 = new Date(sorted[0].start).getTime();
  const tEnd = Math.max(...sorted.map((i) => new Date(i.end).getTime()));
  const totalMs = tEnd - t0 || 1;

  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ minWidth: 500 }}>
        {sorted.map((item) => {
          const startMs = new Date(item.start).getTime();
          const endMs = new Date(item.end).getTime();
          const leftPct = ((startMs - t0) / totalMs) * 100;
          const widthPct = Math.max(((endMs - startMs) / totalMs) * 100, 1);
          const color = AGENT_COLORS[item.agent_type] ?? '#9ca3af';
          const agentLabel = AGENT_TYPE_LABELS[item.agent_type] ?? item.agent_type;

          return (
            <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{
                width: 72,
                fontSize: 11,
                color: 'var(--color-text-tertiary)',
                fontFamily: 'monospace',
                flexShrink: 0,
                textAlign: 'right',
              }}>
                #{item.id}
              </span>
              <div style={{ flex: 1, position: 'relative', height: 24, backgroundColor: 'var(--color-surface)', borderRadius: 4 }}>
                <div
                  title={`${agentLabel} #${item.id} (${formatDateShort(item.start)} ～ ${formatDateShort(item.end)})`}
                  style={{
                    position: 'absolute',
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                    height: '100%',
                    backgroundColor: color + 'cc',
                    borderRadius: 4,
                    display: 'flex',
                    alignItems: 'center',
                    paddingLeft: 6,
                    overflow: 'hidden',
                    border: `1px solid ${color}`,
                  }}
                >
                  <span style={{ fontSize: 11, color: '#fff', whiteSpace: 'nowrap', fontWeight: 500 }}>
                    {agentLabel}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
        <div style={{ display: 'flex', marginLeft: 80, marginTop: 4 }}>
          <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>
            {formatDateShort(sorted[0].start)}
          </span>
          <span style={{ flex: 1 }} />
          <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>
            {formatDateShort(new Date(tEnd).toISOString())}
          </span>
        </div>
      </div>
    </div>
  );
}

function RejectHistory({ rejects }: { rejects: RejectItem[] }) {
  if (rejects.length === 0) {
    return (
      <div style={{
        padding: '12px 16px',
        borderRadius: 8,
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}>
        <span style={{ color: '#4ade80', fontSize: 16 }}>✓</span>
        <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>差し戻しなし</span>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {rejects.map((reject, i) => (
        <div key={i} style={{
          padding: '10px 14px',
          borderRadius: 8,
          backgroundColor: 'var(--color-surface)',
          border: '1px solid #f87171aa',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{
              fontSize: 11,
              padding: '1px 6px',
              borderRadius: 4,
              backgroundColor: '#f8717120',
              color: '#f87171',
              fontFamily: 'monospace',
              fontWeight: 600,
            }}>
              #{reject.issue_id}
            </span>
            <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>
              {formatDateShort(reject.rejected_at)}
            </span>
            <span style={{ fontSize: 12, color: '#f87171', marginLeft: 'auto' }}>
              ↩ → 再実行 → ✓
            </span>
          </div>
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', margin: 0 }}>
            {reject.reason_preview}
          </p>
        </div>
      ))}
    </div>
  );
}

function AppliedLearnings({
  reflections,
  reflectionsApplied,
}: {
  reflections?: ReflectionItem[];
  reflectionsApplied: number;
}) {
  if (reflectionsApplied === 0) {
    return (
      <div style={{
        padding: '12px 16px',
        borderRadius: 8,
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}>
        <span style={{ fontSize: 13, color: 'var(--color-text-tertiary)' }}>
          学習データなし（初回実行）
        </span>
      </div>
    );
  }

  if (!reflections || reflections.length === 0) {
    return (
      <div style={{
        padding: '12px 16px',
        borderRadius: 8,
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
      }}>
        <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
          {reflectionsApplied}件の学習が適用されました
        </span>
      </div>
    );
  }

  const severityColor: Record<string, string> = {
    high: '#f87171',
    medium: '#fbbf24',
    low: '#60a5fa',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {reflections.map((r, i) => (
        <div key={i} style={{
          padding: '10px 14px',
          borderRadius: 8,
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            {r.severity && (
              <span style={{
                fontSize: 11,
                padding: '1px 6px',
                borderRadius: 4,
                backgroundColor: (severityColor[r.severity] ?? '#9ca3af') + '25',
                color: severityColor[r.severity] ?? '#9ca3af',
                fontWeight: 600,
              }}>
                {r.severity}
              </span>
            )}
            {r.affected_agent && (
              <span style={{
                fontSize: 11,
                padding: '1px 6px',
                borderRadius: 4,
                backgroundColor: (AGENT_COLORS[r.affected_agent] ?? '#9ca3af') + '25',
                color: AGENT_COLORS[r.affected_agent] ?? '#9ca3af',
                fontWeight: 500,
              }}>
                {AGENT_TYPE_LABELS[r.affected_agent as AgentType] ?? r.affected_agent}
              </span>
            )}
          </div>
          {r.content && (
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', margin: 0 }}>
              {r.content}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <h3 style={{
      fontSize: 13,
      fontWeight: 600,
      color: 'var(--color-text-tertiary)',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      marginBottom: 12,
      marginTop: 0,
    }}>
      {title}
    </h3>
  );
}

export function ProcessReport({ issueId }: { issueId: string }) {
  const [data, setData] = useState<ProcessReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const comments = await fetchComments(issueId);
        if (cancelled) return;
        const reportComment = comments.find((c) => c.body.startsWith('[PROCESS_REPORT_JSON]'));
        if (!reportComment) {
          setError('プロセスレポートデータが見つかりません。');
          setLoading(false);
          return;
        }
        const jsonStr = reportComment.body.replace('[PROCESS_REPORT_JSON]', '').trim();
        try {
          const parsed = JSON.parse(jsonStr) as ProcessReportData;
          setData(parsed);
        } catch {
          setError('レポートデータの解析に失敗しました。');
        }
        setLoading(false);
      } catch {
        if (!cancelled) {
          setError('コメントの取得に失敗しました。');
          setLoading(false);
        }
      }
    };

    load();
    return () => { cancelled = true; };
  }, [issueId]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
        <div style={{
          width: 20,
          height: 20,
          border: '2px solid var(--color-accent)',
          borderTopColor: 'transparent',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{
        padding: '24px',
        textAlign: 'center',
        color: 'var(--color-text-tertiary)',
        fontSize: 14,
      }}>
        {error ?? 'データがありません。'}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28, padding: '0 0 32px' }}>
      <section>
        <SectionHeader title="サマリ" />
        <SummaryCards stats={data.stats} />
      </section>

      <section>
        <SectionHeader title="実行フロー" />
        <FlowTree data={data} />
      </section>

      <section>
        <SectionHeader title="タイムライン" />
        <TimelineBar timeline={data.timeline} />
      </section>

      <section>
        <SectionHeader title="差し戻し履歴" />
        <RejectHistory rejects={data.rejects} />
      </section>

      <section>
        <SectionHeader title="適用された学習" />
        <AppliedLearnings
          reflections={data.reflections}
          reflectionsApplied={data.stats.reflections_applied}
        />
      </section>
    </div>
  );
}
