import { useState, useRef, useEffect, useCallback } from 'react';
import { useAppStore } from '../store/app.ts';
import { useIssueStore } from '../store/issues.ts';
import { useToastStore } from '../store/toast.ts';
import { useChatStore } from '../store/chat.ts';
import type { Message } from '../store/chat.ts';
import { createIssue, fetchIssues, fetchIssue } from '../api/issues.ts';
import { sendMessage, buildMessages } from '../api/claude.ts';
import type { Issue, AgentType, IssueStatus } from '../types/issue.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { formatRelative } from '../utils/date.ts';
import { AGENT_TYPE_ICONS } from '../utils/status.ts';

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

function formatSessionTime(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'たった今';
  if (diffMin < 60) return `${diffMin}分前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}時間前`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay}日前`;
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function ChatPage() {
  const { navigateToIssue } = useAppStore();
  const { loadIssues } = useIssueStore();
  const { addToast } = useToastStore();
  const chatStore = useChatStore();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [workingDir, setWorkingDir] = useState('/Users/nakamuratsubasa/Desktop/hellas-main');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const activeSession = chatStore.getActiveSession();
  const messages = activeSession ? [SYSTEM_GREETING, ...activeSession.messages] : [SYSTEM_GREETING];
  const nextId = useRef(
    messages.reduce((max, m) => Math.max(max, m.id), 0) + 1
  );

  const [recentIssues, setRecentIssues] = useState<Issue[]>([]);
  const [activityOpen, setActivityOpen] = useState(true);
  const [sessionPanelOpen, setSessionPanelOpen] = useState(true);

  const trackedIssues = useRef<Map<string, IssueStatus>>(new Map());

  useEffect(() => {
    chatStore.migrateFromLegacy();
    if (!chatStore.activeSessionId && chatStore.sessions.length === 0) {
      chatStore.createSession();
    } else if (!chatStore.activeSessionId && chatStore.sessions.length > 0) {
      chatStore.switchSession(chatStore.sessions[0].id);
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [chatStore.activeSessionId]);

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
              content: `#${issueId} ${statusLabel(prevStatus)} → ${statusLabel(issue.status)}`,
              issueId,
              statusType: 'updated',
            };
            chatStore.addMessage(statusMsg);
            addToast(`Issue #${issueId}: ${statusLabel(issue.status)}`, 'info');
          }
        } catch {
          // ignore
        }
      }
    };

    const interval = setInterval(poll, 8000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [addToast, chatStore.activeSessionId]);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || sending) return;

    const userMsg: Message = { id: nextId.current++, role: 'user', content: text };
    chatStore.addMessage(userMsg);
    setInput('');
    setSending(true);

    try {
      const currentSession = chatStore.getActiveSession();
      const allMessages = currentSession ? [...currentSession.messages, userMsg] : [userMsg];
      const chatHistory = allMessages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

      const claudeMessages = buildMessages(chatHistory);
      const result = await sendMessage(claudeMessages);

      if (result.issueCreate) {
        const { title, body, agent_type } = result.issueCreate;
        const agentType = (agent_type as AgentType) || 'dev';

        const issueId = await createIssue({
          title,
          body,
          workingDir,
          agentType,
          status: 'pending',
        });

        trackedIssues.current.set(issueId, 'pending');

        const responseText = result.text
          ? `${result.text}\n\n`
          : '';
        const assistantMsg: Message = {
          id: nextId.current++,
          role: 'assistant',
          content: `${responseText}イシュー **#${issueId}** を作成しました！\n\n- **タイトル**: ${title}\n- **タイプ**: ${AGENT_TYPE_ICONS[agentType]} ${agentType}\n- **ステータス**: pending\n\nワーカーが自動で取得して実行します。ステータスが変わるとここに通知されます。`,
          issueId,
          statusType: 'created',
        };
        chatStore.addMessage(assistantMsg);
        addToast(`Issue #${issueId} created`, 'success');
        loadIssues({ isBackground: true });

        const freshIssues = await fetchIssues({ limit: 8, offset: 0 });
        setRecentIssues(freshIssues.issues);
      } else {
        const assistantMsg: Message = {
          id: nextId.current++,
          role: 'assistant',
          content: result.text,
        };
        chatStore.addMessage(assistantMsg);
      }
    } catch (e) {
      const errorMsg: Message = {
        id: nextId.current++,
        role: 'assistant',
        content: `エラーが発生しました: ${e instanceof Error ? e.message : String(e)}`,
        statusType: 'error',
      };
      chatStore.addMessage(errorMsg);
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [input, sending, workingDir, addToast, loadIssues, chatStore]);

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

  const handleNewSession = () => {
    chatStore.createSession();
    trackedIssues.current.clear();
  };

  const handleDeleteSession = (id: string) => {
    chatStore.deleteSession(id);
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
      <div
        className={`border-r border-(--color-border) bg-(--color-background) transition-all duration-200 flex flex-col ${
          sessionPanelOpen ? 'w-52' : 'w-10'
        }`}
      >
        <button
          onClick={() => setSessionPanelOpen((v) => !v)}
          className="flex items-center gap-1 px-3 h-10 text-[12px] text-(--color-text-tertiary) hover:text-(--color-text-primary) transition-colors shrink-0 border-b border-(--color-border)"
          title={sessionPanelOpen ? 'パネルを閉じる' : 'セッション一覧を表示'}
        >
          <span className="text-sm">{sessionPanelOpen ? '◀' : '▶'}</span>
          {sessionPanelOpen && <span className="uppercase tracking-wider font-medium">Chats</span>}
        </button>

        {sessionPanelOpen && (
          <>
            <button
              onClick={handleNewSession}
              className="mx-2 mt-2 mb-1 px-3 py-1.5 rounded-md text-[13px] font-medium bg-(--color-accent) text-white hover:bg-(--color-accent-hover) transition-colors"
            >
              + 新規チャット
            </button>
            <div className="flex-1 overflow-y-auto px-1 py-1 space-y-0.5">
              {chatStore.sessions.map((session) => (
                <div
                  key={session.id}
                  className={`group relative w-full text-left px-2 py-1.5 rounded-md transition-colors cursor-pointer ${
                    session.id === chatStore.activeSessionId
                      ? 'bg-(--color-surface) border border-(--color-accent)/30'
                      : 'hover:bg-(--color-surface-hover) border border-transparent'
                  }`}
                  onClick={() => {
                    chatStore.switchSession(session.id);
                    trackedIssues.current.clear();
                  }}
                >
                  <p className="text-[13px] text-(--color-text-primary) truncate pr-5">
                    {session.title}
                  </p>
                  <p className="text-[11px] text-(--color-text-tertiary) mt-0.5">
                    {formatSessionTime(session.updatedAt)}
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSession(session.id);
                    }}
                    className="absolute top-1.5 right-1.5 w-5 h-5 rounded flex items-center justify-center text-[11px] text-(--color-text-tertiary) hover:text-red-400 hover:bg-(--color-surface) opacity-0 group-hover:opacity-100 transition-opacity"
                    title="削除"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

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
          <span className="text-sm">{activityOpen ? '▶' : '◀'}</span>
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
