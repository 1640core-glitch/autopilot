import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useAppStore } from '../store/app.ts';
import { useIssueStore } from '../store/issues.ts';
import { useToastStore } from '../store/toast.ts';
import { useChatStore } from '../store/chat.ts';
import type { Message } from '../store/chat.ts';
import { createIssue, fetchIssues, fetchIssue, fetchComments, fetchChildIssues } from '../api/issues.ts';
import { sendMessage, extractIssueParams, INSTANT_DELEGATION_RESPONSE } from '../api/claude.ts';
import type { Issue, IssueStatus } from '../types/issue.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { formatRelative } from '../utils/date.ts';
import { AGENT_TYPE_ICONS } from '../utils/status.ts';
import { useSettingsStore } from '../store/settings.ts';
import { useTranslatedTitles } from '../hooks/useTranslatedTitle.ts';

const SYSTEM_GREETING: Message = {
  id: 0,
  role: 'assistant',
  content:
    'Hellas へようこそ！やりたいことを教えてください。会話しながらイシューを作成します。',
};

function statusLabel(status: IssueStatus): string {
  const map: Record<IssueStatus, string> = {
    pending: '未着手',
    assigned: '作業中',
    suspended: '一時停止',
    review: 'レビュー待ち',
    backlog: '保留',
    closed: '完了',
  };
  return map[status] ?? status;
}

interface ChildIssueState {
  id: string;
  status: IssueStatus;
  title: string;
  activity?: string;
  agentType?: string;
}

interface TrackedIssueData {
  status: IssueStatus;
  activity?: string;
  children: ChildIssueState[];
}

export function ChatPage() {
  const { navigateToIssue, navigateToIssueReport } = useAppStore();
  const { loadIssues } = useIssueStore();
  const { addToast } = useToastStore();
  const {
    sessions,
    activeSessionId,
    createSession,
    switchSession,
    deleteSession,
    addMessage,
    getActiveSession,
    migrateFromLegacy,
  } = useChatStore();

  const { projects, activeProjectId, setActiveProject } = useSettingsStore();
  const activeProject = projects.find((p) => p.id === activeProjectId);
  const workingDir = activeProject?.path ?? '';

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [directMode, setDirectMode] = useState(false);
  const [instantMode, setInstantMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nextId = useRef(1);

  const [recentIssues, setRecentIssues] = useState<Issue[]>([]);
  const [activityOpen, setActivityOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(true);
  const recentTitles = useMemo(() => recentIssues.map((i) => i.title), [recentIssues]);
  const t = useTranslatedTitles(recentTitles);

  const trackedIssues = useRef<Map<string, TrackedIssueData>>(new Map());
  const [liveTrackedIssues, setLiveTrackedIssues] = useState<Record<string, TrackedIssueData>>({});
  const childrenAnnouncedFor = useRef<Set<string>>(new Set());

  // Migrate legacy localStorage on first mount
  useEffect(() => {
    migrateFromLegacy();
  }, [migrateFromLegacy]);

  // Ensure there's always an active session
  useEffect(() => {
    if (!activeSessionId && sessions.length === 0) {
      createSession(activeProjectId ?? undefined);
    } else if (!activeSessionId && sessions.length > 0) {
      switchSession(sessions[0].id);
    }
  }, [activeSessionId, sessions, createSession, switchSession, activeProjectId]);

  const activeSession = getActiveSession();
  const messages: Message[] = activeSession
    ? [SYSTEM_GREETING, ...activeSession.messages]
    : [SYSTEM_GREETING];

  // Keep nextId in sync with messages
  useEffect(() => {
    const maxId = messages.reduce((max, m) => Math.max(max, m.id), 0);
    if (nextId.current <= maxId) {
      nextId.current = maxId + 1;
    }
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [activeSessionId]);

  // Load recent issues
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const result = await fetchIssues({ limit: 8, offset: 0 });
        if (!cancelled) setRecentIssues(result.issues);
      } catch {
        // ignore
      }
    };
    load();
    const interval = setInterval(load, 10000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  // Poll tracked issues for status changes (dynamic interval: 3s active / 15s all-closed)
  useEffect(() => {
    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout>;
    const abortController = new AbortController();
    const { signal } = abortController;

    const poll = async () => {
      if (cancelled || signal.aborted) return;

      const entries = Array.from(trackedIssues.current.entries());
      for (const [issueId, prevData] of entries) {
        try {
          const [issue, children] = await Promise.all([
            fetchIssue(issueId),
            fetchChildIssues(issueId),
          ]);
          if (cancelled || signal.aborted) return;
          if (!issue) continue;

          const newChildren: ChildIssueState[] = children.map((c) => ({
            id: c.id,
            status: c.status,
            title: c.title,
            activity: c.activity,
            agentType: c.agentType,
          }));

          if (newChildren.length > 0 && !childrenAnnouncedFor.current.has(issueId)) {
            childrenAnnouncedFor.current.add(issueId);
            const decomposeMsg: Message = {
              id: nextId.current++,
              role: 'status',
              content: `#${issueId} を ${newChildren.length} のサブタスクに分解しました`,
              issueId,
              statusType: 'updated',
            };
            addMessage(decomposeMsg);
          }

          if (issue.status !== prevData.status) {
            trackedIssues.current.set(issueId, {
              status: issue.status,
              activity: issue.activity,
              children: newChildren,
            });
            const statusMsg: Message = {
              id: nextId.current++,
              role: 'status',
              content: `#${issueId} ${statusLabel(prevData.status)} \u2192 ${statusLabel(issue.status)}`,
              issueId,
              statusType: 'updated',
            };
            addMessage(statusMsg);
            addToast(`イシュー #${issueId}: ${statusLabel(issue.status)}`, 'info');

            if (issue.status === 'closed') {
              try {
                const comments = await fetchComments(issueId);
                if (cancelled || signal.aborted) return;
                if (comments.length > 0) {
                  const lastComment = comments[comments.length - 1];
                  const completionMsg: Message = {
                    id: nextId.current++,
                    role: 'assistant',
                    content: lastComment.body,
                    issueId,
                    agentType: issue.agentType,
                  };
                  addMessage(completionMsg);
                }
              } catch {
                // ignore
              }
              trackedIssues.current.delete(issueId);
            }
          } else {
            trackedIssues.current.set(issueId, {
              status: issue.status,
              activity: issue.activity,
              children: newChildren,
            });
          }
        } catch {
          // ignore
        }
      }

      const next = Object.fromEntries(trackedIssues.current.entries());
      setLiveTrackedIssues((prev) => {
        if (JSON.stringify(prev) === JSON.stringify(next)) return prev;
        return next;
      });

      if (!cancelled && !signal.aborted) {
        const hasActive = Array.from(trackedIssues.current.values()).some(
          (data) => data.status !== 'closed'
        );
        const delay = hasActive && trackedIssues.current.size > 0 ? 3000 : 15000;
        if (import.meta.env.DEV) {
          console.debug(`[poll] next interval: ${delay}ms (tracked: ${trackedIssues.current.size})`);
        }
        timeoutId = setTimeout(poll, delay);
      }
    };

    const initialDelay = trackedIssues.current.size > 0 ? 3000 : 15000;
    timeoutId = setTimeout(poll, initialDelay);
    return () => { cancelled = true; abortController.abort(); clearTimeout(timeoutId); };
  }, [addToast, addMessage, setLiveTrackedIssues]);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || sending) return;

    const userMsg: Message = { id: nextId.current++, role: 'user', content: text };
    addMessage(userMsg);
    setInput('');
    setSending(true);

    try {
      if (instantMode) {
        if (!workingDir) {
          addMessage({ id: nextId.current++, role: 'assistant', content: 'プロジェクトが選択されていません。左サイドバーからプロジェクトを選択してください。' });
          return;
        }

        const params = extractIssueParams(text);

        if (!params.title) {
          addMessage({ id: nextId.current++, role: 'assistant', content: 'タスクの内容を入力してください。' });
          return;
        }

        addMessage({ id: nextId.current++, role: 'assistant', content: `${params.title} を ${params.agent_type} タイプで作成します` });

        const issueId = await createIssue({
          title: params.title,
          body: params.body,
          workingDir,
          agentType: params.agent_type as import('../types/issue.ts').AgentType,
          status: 'pending',
        });

        trackedIssues.current.set(issueId, { status: 'pending', activity: undefined, children: [] });
        setLiveTrackedIssues((prev) => ({ ...prev, [issueId]: { status: 'pending', activity: undefined, children: [] } }));

        const assistantMsg: Message = {
          id: nextId.current++,
          role: 'assistant',
          content: INSTANT_DELEGATION_RESPONSE,
        };
        addMessage(assistantMsg);

        const statusMsg: Message = {
          id: nextId.current++,
          role: 'status',
          content: `#${issueId} を作成しました — ${AGENT_TYPE_ICONS[params.agent_type as import('../types/issue.ts').AgentType] ?? ''} ${params.agent_type} / pending`,
          issueId,
          statusType: 'created',
        };
        addMessage(statusMsg);
        addToast(`イシュー #${issueId} を作成しました`, 'success');
        loadIssues({ isBackground: true });

        const issuesResult = await fetchIssues({ limit: 8, offset: 0 });
        setRecentIssues(issuesResult.issues);
        return;
      }

      // Build conversation history for Claude (user + assistant only)
      const session = getActiveSession();
      const history = session
        ? [...session.messages, userMsg]
            .filter((m) => m.role === 'user' || m.role === 'assistant')
            .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }))
        : [{ role: 'user' as const, content: text }];

      const result = await sendMessage(history, { directMode });

      // Show Claude's text response
      if (result.text) {
        const assistantMsg: Message = {
          id: nextId.current++,
          role: 'assistant',
          content: result.text,
        };
        addMessage(assistantMsg);
      }

      // If Claude decided to create an issue
      if (result.issueCreate) {
        const { title, body, agent_type } = result.issueCreate;
        const agentType = agent_type ?? 'dev';

        const issueId = await createIssue({
          title,
          body,
          workingDir,
          agentType: agentType as import('../types/issue.ts').AgentType,
          status: 'pending',
        });

        trackedIssues.current.set(issueId, { status: 'pending', activity: undefined, children: [] });
        setLiveTrackedIssues((prev) => ({ ...prev, [issueId]: { status: 'pending', activity: undefined, children: [] } }));

        const statusMsg: Message = {
          id: nextId.current++,
          role: 'status',
          content: `#${issueId} を作成しました — ${AGENT_TYPE_ICONS[agentType as import('../types/issue.ts').AgentType] ?? ''} ${agentType} / pending`,
          issueId,
          statusType: 'created',
        };
        addMessage(statusMsg);
        addToast(`イシュー #${issueId} を作成しました`, 'success');
        loadIssues({ isBackground: true });

        const issuesResult = await fetchIssues({ limit: 8, offset: 0 });
        setRecentIssues(issuesResult.issues);
      }
    } catch (e) {
      const errorMsg: Message = {
        id: nextId.current++,
        role: 'assistant',
        content: `エラーが発生しました: ${e instanceof Error ? e.message : '不明なエラー'}\n\n設定画面で API キーと API URL が正しく設定されているか確認してください。`,
        statusType: 'error',
      };
      addMessage(errorMsg);
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [input, sending, directMode, instantMode, workingDir, addToast, loadIssues, addMessage, getActiveSession, setLiveTrackedIssues]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleNewSession = () => {
    createSession(activeProjectId ?? undefined);
  };

  // Group sessions by project
  const groupedSessions = useMemo(() => {
    const groups = new Map<string, typeof sessions>();
    for (const session of sessions) {
      const key = session.projectId ?? '__uncategorized__';
      const group = groups.get(key);
      if (group) {
        group.push(session);
      } else {
        groups.set(key, [session]);
      }
    }
    return groups;
  }, [sessions]);

  const renderMessageContent = (msg: Message) => {
    return msg.content.split('\n').map((line, i, arr) => (
      <span key={i}>
        {line.split(/(\*\*[^*]+\*\*)/).map((part, j) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={j} className="font-semibold">{part.slice(2, -2)}</strong>
          ) : (
            <span key={j}>{part}</span>
          )
        )}
        {i < arr.length - 1 && <br />}
      </span>
    ));
  };

  return (
    <div className="flex h-full">
      {/* Left panel — Session history grouped by project */}
      <div
        className={`border-r border-(--color-border) bg-(--color-background) transition-all duration-200 flex flex-col ${
          historyOpen ? 'w-56' : 'w-10'
        }`}
      >
        <button
          onClick={() => setHistoryOpen((v) => !v)}
          className="flex items-center gap-1 px-3 h-10 text-[12px] text-(--color-text-tertiary) hover:text-(--color-text-primary) transition-colors shrink-0 border-b border-(--color-border)"
          title={historyOpen ? 'パネルを閉じる' : '履歴を表示'}
        >
          <span className="text-sm">{historyOpen ? '\u25C0' : '\u25B6'}</span>
          {historyOpen && <span className="tracking-wider font-medium">チャット履歴</span>}
        </button>

        {historyOpen && (
          <div className="flex-1 overflow-y-auto flex flex-col">
            <div className="px-2 py-2">
              <button
                onClick={handleNewSession}
                className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[13px] text-(--color-accent) hover:bg-(--color-surface-hover) transition-colors"
              >
                <span className="text-sm">+</span>
                新規チャット
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-3">
              {Array.from(groupedSessions.entries()).map(([key, groupSessions]) => {
                const project = projects.find((p) => p.id === key);
                const label = key === '__uncategorized__' ? '未分類' : (project?.name ?? '不明');
                return (
                  <div key={key}>
                    <p className="text-[11px] font-medium text-(--color-text-tertiary) px-2 mb-1 uppercase tracking-wider">
                      {label}
                    </p>
                    <div className="space-y-0.5">
                      {groupSessions.map((session) => (
                        <div
                          key={session.id}
                          className={`group flex items-center gap-1 rounded-md transition-colors ${
                            session.id === activeSessionId
                              ? 'bg-(--color-surface) border border-(--color-accent)/30'
                              : 'hover:bg-(--color-surface-hover)'
                          }`}
                        >
                          <button
                            onClick={() => switchSession(session.id)}
                            className="flex-1 text-left px-2 py-1.5 min-w-0"
                          >
                            <p className="text-[13px] text-(--color-text-primary) truncate">
                              {session.title}
                            </p>
                            <p className="text-[11px] text-(--color-text-tertiary)">
                              {formatRelative(new Date(session.updatedAt).toISOString())}
                            </p>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteSession(session.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 px-1.5 py-1 text-[12px] text-(--color-text-tertiary) hover:text-red-400 transition-opacity shrink-0"
                            title="削除"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Main chat area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Chat area header — session title + delete button */}
        {activeSession && (
          <div className="flex items-center justify-between px-6 h-10 border-b border-(--color-border) shrink-0">
            <span className="text-[13px] font-medium text-(--color-text-secondary) truncate">
              {activeSession.title}
            </span>
            <button
              onClick={() => {
                if (window.confirm(`「${activeSession.title}」を削除しますか？`)) {
                  deleteSession(activeSession.id);
                }
              }}
              className="flex items-center gap-1 px-2 py-1 rounded text-[12px] text-(--color-text-tertiary) hover:text-red-400 hover:bg-(--color-surface-hover) transition-colors shrink-0"
              title="このチャットを削除"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
              </svg>
              削除
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="max-w-2xl mx-auto space-y-3">
            {messages.map((msg) => {
              if (msg.role === 'status') {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <button
                      onClick={() => msg.issueId && navigateToIssue(msg.issueId)}
                      className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[12px] bg-(--color-surface) border border-(--color-border) text-(--color-text-secondary) hover:border-(--color-accent)/50 transition-colors"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                      {msg.content}
                    </button>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-xl px-4 py-2.5 text-[14px] leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-(--color-accent) text-white'
                        : 'bg-(--color-surface) border border-(--color-border) text-(--color-text-primary)'
                    }`}
                  >
                    {renderMessageContent(msg)}
                    {msg.issueId && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          onClick={() => navigateToIssue(msg.issueId!)}
                          className="text-[13px] underline opacity-80 hover:opacity-100"
                        >
                          #{msg.issueId} を表示 →
                        </button>
                        {msg.agentType === 'pm' && (
                          <button
                            onClick={() => navigateToIssueReport(msg.issueId!)}
                            className="text-[13px] px-2 py-0.5 rounded-md bg-(--color-accent) text-white opacity-90 hover:opacity-100 font-medium"
                          >
                            レポートを見る
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="bg-(--color-surface) border border-(--color-border) rounded-xl px-4 py-2.5 text-[14px] text-(--color-text-tertiary)">
                  <span className="inline-flex gap-1">
                    <span className="animate-bounce" style={{ animationDelay: '0ms' }}>.</span>
                    <span className="animate-bounce" style={{ animationDelay: '150ms' }}>.</span>
                    <span className="animate-bounce" style={{ animationDelay: '300ms' }}>.</span>
                  </span>
                  {directMode || instantMode ? ' イシュー作成中...' : ' 考え中...'}
                </div>
              </div>
            )}
            {Object.keys(liveTrackedIssues).some((id) => liveTrackedIssues[id].status !== 'closed') && (
              <div className="flex justify-center">
                <div className="px-4 py-3 rounded-lg bg-(--color-surface) border border-(--color-border) text-[12px] font-mono min-w-64">
                  {Object.entries(liveTrackedIssues)
                    .filter(([, data]) => data.status !== 'closed')
                    .map(([issueId, data]) => (
                      <div key={issueId} className="mb-2 last:mb-0">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse inline-block shrink-0" />
                          <button
                            onClick={() => navigateToIssue(issueId)}
                            className="text-(--color-accent) hover:underline"
                          >
                            #{issueId}
                          </button>
                          <span className="text-(--color-text-secondary)">{statusLabel(data.status)}</span>
                        </div>
                        {data.activity && (
                          <div className="ml-4 text-(--color-text-tertiary) mt-0.5">
                            {data.activity}
                          </div>
                        )}
                        {data.children.map((child, i) => {
                          const isLast = i === data.children.length - 1;
                          return (
                            <div key={child.id} className="ml-4 flex items-center gap-1 mt-0.5">
                              <span className="text-(--color-text-tertiary)">{isLast ? '└' : '├'}</span>
                              <button
                                onClick={() => navigateToIssue(child.id)}
                                className="text-(--color-accent) hover:underline"
                              >
                                #{child.id}
                              </button>
                              <span className="text-(--color-text-tertiary)">
                                {child.agentType ?? (child.status ? statusLabel(child.status) : '不明')}
                                {child.activity ? ` / ${child.activity}` : ''}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="border-t border-(--color-border) bg-(--color-background) px-6 py-3">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[12px] text-(--color-text-tertiary)">プロジェクト:</span>
              <select
                value={activeProjectId ?? ''}
                onChange={(e) => setActiveProject(e.target.value)}
                className="flex-1 px-2 py-0.5 rounded text-[12px] bg-(--color-surface) border border-(--color-border) text-(--color-text-secondary) outline-none focus:border-(--color-accent)"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              {activeProject && (
                <span className="text-[11px] font-mono text-(--color-text-tertiary) truncate max-w-48" title={activeProject.path}>
                  {activeProject.path}
                </span>
              )}
              <div className="flex rounded overflow-hidden border border-(--color-border) text-[12px] font-medium shrink-0">
                <button
                  onClick={() => { setDirectMode(false); setInstantMode(false); }}
                  className={`px-2 py-0.5 transition-colors ${!directMode && !instantMode ? 'bg-(--color-accent) text-white' : 'bg-(--color-surface) text-(--color-text-tertiary) hover:text-(--color-text-secondary)'}`}
                  title="会話モード: Claudeが確認してからイシュー作成"
                >
                  会話
                </button>
                <button
                  onClick={() => { setDirectMode(true); setInstantMode(false); }}
                  className={`px-2 py-0.5 transition-colors border-x border-(--color-border) ${directMode && !instantMode ? 'bg-(--color-accent) text-white' : 'bg-(--color-surface) text-(--color-text-tertiary) hover:text-(--color-text-secondary)'}`}
                  title="即実行モード: 入力を即座にイシュー化"
                >
                  即実行
                </button>
                <button
                  onClick={() => { setDirectMode(false); setInstantMode(true); }}
                  className={`px-2 py-0.5 transition-colors ${instantMode ? 'bg-(--color-accent) text-white' : 'bg-(--color-surface) text-(--color-text-tertiary) hover:text-(--color-text-secondary)'}`}
                  title="即時委譲モード: Claude API呼び出しなしで即時イシュー作成"
                >
                  即時委譲
                </button>
              </div>
            </div>
            <div className="flex gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="やりたいことを入力... (Enter で送信、Shift+Enter で改行)"
                rows={2}
                className="flex-1 px-3 py-2 rounded-lg text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent) resize-none"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || sending}
                className="self-end px-4 py-2 rounded-lg text-[14px] font-medium btn-accent text-white disabled:opacity-40 transition-colors"
              >
                送信
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel — Activity (recent issues) */}
      <div
        className={`border-l border-(--color-border) bg-(--color-background) transition-all duration-200 flex flex-col ${
          activityOpen ? 'w-72' : 'w-10'
        }`}
      >
        <button
          onClick={() => setActivityOpen((v) => !v)}
          className="flex items-center gap-1 px-3 h-10 text-[12px] text-(--color-text-tertiary) hover:text-(--color-text-primary) transition-colors shrink-0 border-b border-(--color-border)"
          title={activityOpen ? 'パネルを閉じる' : 'アクティビティを表示'}
        >
          <span className="text-sm">{activityOpen ? '\u25B6' : '\u25C0'}</span>
          {activityOpen && <span className="tracking-wider font-medium">アクティビティ</span>}
        </button>

        {activityOpen && (
          <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
            {recentIssues.length === 0 ? (
              <p className="text-[12px] text-(--color-text-tertiary) px-2 py-4">
                イシューがありません
              </p>
            ) : (
              recentIssues.map((issue) => (
                <button
                  key={issue.id}
                  onClick={() => navigateToIssue(issue.id)}
                  className="w-full text-left px-2 py-1.5 rounded-md hover:bg-(--color-surface-hover) transition-colors group"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-(--color-text-tertiary) font-mono">#{issue.id}</span>
                    <StatusBadge status={issue.status} size="sm" />
                  </div>
                  <p className="text-[13px] text-(--color-text-primary) truncate mt-0.5 group-hover:text-(--color-accent)">
                    {t(issue.title)}
                  </p>
                  <p className="text-[11px] text-(--color-text-tertiary) mt-0.5">
                    {formatRelative(issue.updatedAt)}
                  </p>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
