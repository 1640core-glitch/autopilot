import { useState, useRef, useEffect, useCallback } from 'react';
import { useAppStore } from '../store/app.ts';
import { useIssueStore } from '../store/issues.ts';
import { useToastStore } from '../store/toast.ts';
import { createIssue, fetchIssues, fetchIssue } from '../api/issues.ts';
import type { Issue, AgentType, IssueStatus } from '../types/issue.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { formatRelative } from '../utils/date.ts';
import { AGENT_TYPE_ICONS } from '../utils/status.ts';

interface Message {
  id: number;
  role: 'user' | 'assistant' | 'status';
  content: string;
  issueId?: string;
  statusType?: 'created' | 'updated' | 'error';
}

const SYSTEM_GREETING: Message = {
  id: 0,
  role: 'assistant',
  content:
    'Hellas へようこそ！やりたいことを教えてください。自動でイシューを作成します。',
};

const SUGGESTION_CHIPS = [
  { label: 'バグ修正', text: 'バグを直して: ' },
  { label: 'リファクタ', text: 'リファクタリングして: ' },
  { label: '機能追加', text: '新機能を追加して: ' },
  { label: '調査', text: '調査して: ' },
  { label: 'レビュー', text: 'コードレビューして: ' },
  { label: 'ドキュメント', text: 'ドキュメントを整理して: ' },
];

const STORAGE_KEY = 'hellas-chat-history';
const MAX_SAVED_MESSAGES = 100;

function loadSavedMessages(): Message[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as Message[]).filter(
      (m: Message) => m.id !== 0
    );
  } catch {
    return [];
  }
}

function saveMessages(messages: Message[]) {
  const toSave = messages
    .filter((m) => m.id !== 0)
    .slice(-MAX_SAVED_MESSAGES);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
}

function parseRequest(text: string): {
  title: string;
  body: string;
  agentType: AgentType;
} {
  const trimmed = text.trim();

  let agentType: AgentType = 'dev';
  const lower = trimmed.toLowerCase();
  if (/調査|分析|確認|チェック|investigate|analyze/.test(lower)) {
    agentType = 'analyst';
  } else if (/設計|アーキテクチャ|design|architect/.test(lower)) {
    agentType = 'architect';
  } else if (/リサーチ|調べ|research|search/.test(lower)) {
    agentType = 'research';
  } else if (/レビュー|review/.test(lower)) {
    agentType = 'review';
  } else if (/分割|管理|タスク|plan|split|manage/.test(lower)) {
    agentType = 'pm';
  }

  const firstLine = trimmed.split('\n')[0];
  const title = firstLine.length > 80 ? firstLine.slice(0, 77) + '...' : firstLine;

  const body = `ユーザーリクエスト:\n${trimmed}\n\nゴール:\n上記リクエストを実現すること。完了したら結果をコメントで報告すること。`;

  return { title, body, agentType };
}

function statusLabel(status: IssueStatus): string {
  const map: Record<IssueStatus, string> = {
    pending: 'Pending',
    assigned: 'Assigned',
    suspended: 'Suspended',
    review: 'Review',
    backlog: 'Backlog',
    closed: 'Closed',
  };
  return map[status] ?? status;
}

export function ChatPage() {
  const { navigateToIssue } = useAppStore();
  const { loadIssues } = useIssueStore();
  const { addToast } = useToastStore();
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = loadSavedMessages();
    return [SYSTEM_GREETING, ...saved];
  });
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [workingDir, setWorkingDir] = useState('/Users/nakamuratsubasa/Desktop/hellas-main');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nextId = useRef(
    messages.reduce((max, m) => Math.max(max, m.id), 0) + 1
  );

  const [recentIssues, setRecentIssues] = useState<Issue[]>([]);
  const [activityOpen, setActivityOpen] = useState(true);

  const trackedIssues = useRef<Map<string, IssueStatus>>(new Map());

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    saveMessages(messages);
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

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

  useEffect(() => {
    if (trackedIssues.current.size === 0) return;
    let cancelled = false;

    const poll = async () => {
      const entries = Array.from(trackedIssues.current.entries());
      for (const [issueId, prevStatus] of entries) {
        try {
          const issue = await fetchIssue(issueId);
          if (cancelled || !issue) continue;
          if (issue.status !== prevStatus) {
            trackedIssues.current.set(issueId, issue.status);
            const statusMsg: Message = {
              id: nextId.current++,
              role: 'status',
              content: `#${issueId} ${statusLabel(prevStatus)} \u2192 ${statusLabel(issue.status)}`,
              issueId,
              statusType: 'updated',
            };
            setMessages((prev) => [...prev, statusMsg]);
            addToast(`Issue #${issueId}: ${statusLabel(issue.status)}`, 'info');
          }
        } catch {
          // ignore
        }
      }
    };

    const interval = setInterval(poll, 8000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [addToast]);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || sending) return;

    const userMsg: Message = { id: nextId.current++, role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const { title, body, agentType } = parseRequest(text);

      const issueId = await createIssue({
        title,
        body,
        workingDir,
        agentType,
        status: 'pending',
      });

      trackedIssues.current.set(issueId, 'pending');

      const assistantMsg: Message = {
        id: nextId.current++,
        role: 'assistant',
        content: `イシュー **#${issueId}** を作成しました！\n\n- **タイトル**: ${title}\n- **タイプ**: ${AGENT_TYPE_ICONS[agentType]} ${agentType}\n- **ステータス**: pending\n\nワーカーが自動で取得して実行します。ステータスが変わるとここに通知されます。`,
        issueId,
        statusType: 'created',
      };
      setMessages((prev) => [...prev, assistantMsg]);
      addToast(`Issue #${issueId} created`, 'success');
      loadIssues({ isBackground: true });

      const result = await fetchIssues({ limit: 8, offset: 0 });
      setRecentIssues(result.issues);
    } catch (e) {
      const errorMsg: Message = {
        id: nextId.current++,
        role: 'assistant',
        content: `エラーが発生しました: ${e instanceof Error ? e.message : 'Unknown error'}\n\nSettings で API URL が正しく設定されているか確認してください。`,
        statusType: 'error',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [input, sending, workingDir, addToast, loadIssues]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleChipClick = (text: string) => {
    setInput(text);
    inputRef.current?.focus();
  };

  const activeIssues = recentIssues.filter(
    (issue) => issue.status === 'assigned' || issue.status === 'review' || issue.status === 'pending'
  );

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
      <div className="flex flex-col flex-1 min-w-0">
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="max-w-2xl mx-auto space-y-3">
            {activeIssues.length > 0 && (
              <div className="bg-(--color-surface) border border-(--color-border) rounded-lg p-3">
                <h3 className="text-[12px] font-medium text-(--color-text-secondary) mb-2">進行中のタスク</h3>
                <div className="space-y-1">
                  {activeIssues.map((issue) => (
                    <button
                      key={issue.id}
                      onClick={() => navigateToIssue(issue.id)}
                      className="w-full flex items-center gap-2 px-2 py-1 rounded-md text-left hover:bg-(--color-surface-hover) transition-colors"
                    >
                      <span className="shrink-0 text-[13px]">
                        {issue.status === 'assigned' && <span className="inline-block animate-spin">⟳</span>}
                        {issue.status === 'review' && '👁'}
                        {issue.status === 'pending' && '🕐'}
                      </span>
                      <span className="text-[12px] text-(--color-text-tertiary) font-mono shrink-0">#{issue.id}</span>
                      <span className="text-[13px] text-(--color-text-primary) truncate min-w-0 flex-1">{issue.title}</span>
                      <span className="shrink-0"><StatusBadge status={issue.status} size="sm" /></span>
                    </button>
                  ))}
                </div>
              </div>
            )}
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
                      <button
                        onClick={() => navigateToIssue(msg.issueId!)}
                        className="mt-2 block text-[13px] underline opacity-80 hover:opacity-100"
                      >
                        #{msg.issueId} を表示 →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2 justify-start">
                {SUGGESTION_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    onClick={() => handleChipClick(chip.text)}
                    className="px-3 py-1.5 rounded-full text-[13px] bg-(--color-surface) border border-(--color-border) text-(--color-text-secondary) hover:border-(--color-accent)/50 hover:text-(--color-text-primary) transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="bg-(--color-surface) border border-(--color-border) rounded-xl px-4 py-2.5 text-[14px] text-(--color-text-tertiary)">
                  <span className="inline-flex gap-1">
                    <span className="animate-bounce" style={{ animationDelay: '0ms' }}>.</span>
                    <span className="animate-bounce" style={{ animationDelay: '150ms' }}>.</span>
                    <span className="animate-bounce" style={{ animationDelay: '300ms' }}>.</span>
                  </span>
                  {' '}イシューを作成中...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="border-t border-(--color-border) bg-(--color-background) px-6 py-3">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[12px] text-(--color-text-tertiary)">Working Dir:</span>
              <input
                type="text"
                value={workingDir}
                onChange={(e) => setWorkingDir(e.target.value)}
                className="flex-1 px-2 py-0.5 rounded text-[12px] font-mono bg-(--color-surface) border border-(--color-border) text-(--color-text-secondary) outline-none focus:border-(--color-accent)"
              />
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
                className="self-end px-4 py-2 rounded-lg text-[14px] font-medium bg-(--color-accent) text-white hover:bg-(--color-accent-hover) disabled:opacity-40 transition-colors"
              >
                送信
              </button>
            </div>
          </div>
        </div>
      </div>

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
          {activityOpen && <span className="uppercase tracking-wider font-medium">Activity</span>}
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
                    {issue.title}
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
