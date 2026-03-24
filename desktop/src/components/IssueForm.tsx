import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useAppStore } from '../store/app.ts';
import { useIssueStore } from '../store/issues.ts';
import { useToastStore } from '../store/toast.ts';
import { useSettingsStore } from '../store/settings.ts';
import { createIssue, createIssues } from '../api/issues.ts';
import type { AgentType, IssueStatus } from '../types/issue.ts';
import { AGENT_TYPE_LABELS } from '../utils/status.ts';

const AGENT_TYPES: AgentType[] = ['dev', 'pm', 'analyst', 'architect', 'research', 'review'];
const INITIAL_STATUSES: { value: IssueStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'backlog', label: 'Backlog' },
];

const SPLIT_SYSTEM_PROMPT = `あなたはHellasプロジェクト管理システムのイシュー分割エキスパートです。

イシューの分割基準:
- 実装タスク: 変更ファイルが5ファイル以上になる場合は分割を推奨
- 調査タスク: 調査対象が10ファイル以上になる場合は分割を推奨

提供されたイシューのタイトルと内容を分析し、タスクが大きい場合にサブイシューへの分割案を提案してください。

必ず以下のJSON形式のみで応答してください（説明文なし）:
{"shouldSplit":true,"reason":"分割理由","subIssues":[{"title":"タイトル","body":"詳細"}]}

分割不要の場合:
{"shouldSplit":false,"reason":"理由","subIssues":[]}`;

interface SubIssueSuggestion {
  title: string;
  body: string;
}

interface SplitProposal {
  shouldSplit: boolean;
  reason: string;
  subIssues: SubIssueSuggestion[];
}

export function IssueFormModal() {
  const { showIssueForm, setShowIssueForm } = useAppStore();
  const { loadIssues, workingDirConflicts } = useIssueStore();
  const { addToast } = useToastStore();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [workingDir, setWorkingDir] = useState('');
  const [agentType, setAgentType] = useState<AgentType>('dev');
  const [status, setStatus] = useState<IssueStatus>('pending');
  const [parentId, setParentId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [splitting, setSplitting] = useState(false);
  const [splitProposal, setSplitProposal] = useState<SplitProposal | null>(null);
  const [approvingProposal, setApprovingProposal] = useState(false);

  if (!showIssueForm) return null;

  const handleSubmit = async () => {
    if (!title.trim() || !body.trim() || !workingDir.trim()) return;
    setSubmitting(true);
    try {
      const id = await createIssue({
        title: title.trim(),
        body: body.trim(),
        workingDir: workingDir.trim(),
        agentType,
        status,
        parentId: parentId || undefined,
      });
      addToast(`Issue #${id} created`, 'success');
      close();
      loadIssues();
    } catch (e) {
      addToast(e instanceof Error ? e.message : 'Failed to create issue', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSplitProposal = async () => {
    if (!title.trim() || !body.trim()) return;
    setSplitting(true);
    setSplitProposal(null);
    try {
      const apiKey = useSettingsStore.getState().anthropicApiKey;
      const messages = [{ role: 'user', content: `タイトル: ${title.trim()}\n\n内容:\n${body.trim()}` }];
      const response = await invoke<string>('claude_chat', {
        messages: JSON.stringify(messages),
        systemPrompt: SPLIT_SYSTEM_PROMPT,
        apiKey,
      });
      const proposal = JSON.parse(response) as SplitProposal;
      setSplitProposal(proposal);
    } catch (e) {
      addToast(e instanceof Error ? e.message : 'AI提案の取得に失敗しました', 'error');
    } finally {
      setSplitting(false);
    }
  };

  const handleApproveAndCreate = async () => {
    if (!splitProposal || !title.trim() || !body.trim() || !workingDir.trim()) return;
    setApprovingProposal(true);
    try {
      const newParentId = await createIssue({
        title: title.trim(),
        body: body.trim(),
        workingDir: workingDir.trim(),
        agentType: 'pm',
        status,
        parentId: parentId || undefined,
      });
      await createIssues(
        splitProposal.subIssues.map((sub) => ({
          title: sub.title,
          body: sub.body,
          workingDir: workingDir.trim(),
          agentType: 'dev' as AgentType,
          status: 'pending' as IssueStatus,
          parentId: newParentId,
        }))
      );
      addToast(`Issue #${newParentId} と ${splitProposal.subIssues.length} 件のサブイシューを作成しました`, 'success');
      close();
      loadIssues();
    } catch (e) {
      addToast(e instanceof Error ? e.message : 'イシューの作成に失敗しました', 'error');
    } finally {
      setApprovingProposal(false);
    }
  };

  const close = () => {
    setShowIssueForm(false);
    setTitle('');
    setBody('');
    setWorkingDir('');
    setAgentType('dev');
    setStatus('pending');
    setParentId('');
    setSplitProposal(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={close}>
      <div className="absolute inset-0 bg-(--color-overlay)" />
      <div
        className="relative bg-(--color-card) border border-(--color-border) rounded-xl w-full max-w-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-(--color-border)">
          <h2 className="text-sm font-semibold text-(--color-text-primary)">New Issue</h2>
        </div>

        <div className="px-6 py-4 space-y-4 max-h-[60vh] overflow-y-auto">
          {/* Title */}
          <div>
            <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Issue title"
              aria-label="Issue title"
              className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent)"
              autoFocus
            />
          </div>

          {/* Row: Agent Type + Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Agent Type</label>
              <select
                value={agentType}
                onChange={(e) => setAgentType(e.target.value as AgentType)}
                aria-label="Agent type"
                className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) outline-none focus:border-(--color-accent)"
              >
                {AGENT_TYPES.map((t) => (
                  <option key={t} value={t}>{AGENT_TYPE_LABELS[t]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Initial Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as IssueStatus)}
                aria-label="Initial status"
                className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) outline-none focus:border-(--color-accent)"
              >
                {INITIAL_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Working Directory */}
          <div>
            <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Working Directory</label>
            <input
              type="text"
              value={workingDir}
              onChange={(e) => setWorkingDir(e.target.value)}
              placeholder="/path/to/project"
              aria-label="Working directory"
              className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent) font-mono"
            />
            {workingDir.trim() && (workingDirConflicts.get(workingDir.trim()) ?? 0) >= 1 && (
              <p className="mt-1 flex items-center gap-1 text-[12px] text-amber-400">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8 1L1 14h14L8 1zm0 2.5l5.5 9.5h-11L8 3.5zM7.25 7v3h1.5V7h-1.5zm0 4v1.5h1.5V11h-1.5z"/>
                </svg>
                {workingDirConflicts.get(workingDir.trim())} active issue(s) already use this working directory
              </p>
            )}
          </div>

          {/* Parent ID (optional) */}
          <div>
            <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Parent Issue ID (optional)</label>
            <input
              type="text"
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              placeholder="e.g. 42"
              aria-label="Parent issue ID"
              className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent) font-mono"
            />
          </div>

          {/* Body */}
          <div>
            <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Description</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Describe the task, goal, and constraints..."
              aria-label="Issue description"
              rows={8}
              className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent) resize-none"
            />
          </div>

          {/* Split Proposal Preview */}
          {splitProposal && (
            <div className="border border-(--color-border) rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-(--color-surface) border-b border-(--color-border) flex items-center justify-between">
                <span className="text-[12px] font-semibold text-(--color-text-secondary) uppercase tracking-wider">AI分割提案</span>
                <button
                  onClick={() => setSplitProposal(null)}
                  className="text-(--color-text-tertiary) hover:text-(--color-text-primary) transition-colors"
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M3.72 3.72a.75.75 0 011.06 0L8 6.94l3.22-3.22a.75.75 0 111.06 1.06L9.06 8l3.22 3.22a.75.75 0 11-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 01-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 010-1.06z"/>
                  </svg>
                </button>
              </div>
              <div className="px-4 py-3 space-y-3">
                <p className="text-[13px] text-(--color-text-secondary)">{splitProposal.reason}</p>
                {splitProposal.shouldSplit && splitProposal.subIssues.map((sub, i) => (
                  <div key={i} className="border border-(--color-border) rounded-md px-3 py-2.5 bg-(--color-card)">
                    <p className="text-[13px] font-medium text-(--color-text-primary)">{sub.title}</p>
                    <p className="mt-1 text-[12px] text-(--color-text-tertiary) line-clamp-2">{sub.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-3 border-t border-(--color-border) flex justify-end gap-2">
          <button
            onClick={close}
            className="px-3 py-1.5 rounded-md text-[14px] text-(--color-text-secondary) hover:bg-(--color-surface-hover) transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSplitProposal}
            disabled={!title.trim() || !body.trim() || splitting || submitting || approvingProposal}
            className="px-3 py-1.5 rounded-md text-[14px] text-(--color-text-secondary) border border-(--color-border) hover:bg-(--color-surface-hover) disabled:opacity-40 transition-colors"
          >
            {splitting ? '分析中...' : 'AI分割提案'}
          </button>
          {splitProposal?.shouldSplit ? (
            <button
              onClick={handleApproveAndCreate}
              disabled={!workingDir.trim() || approvingProposal}
              className="px-4 py-1.5 rounded-md text-[14px] font-medium bg-(--color-accent) text-white hover:bg-(--color-accent-hover) disabled:opacity-40 transition-colors"
            >
              {approvingProposal ? '作成中...' : '承認して作成'}
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!title.trim() || !body.trim() || !workingDir.trim() || submitting}
              className="px-4 py-1.5 rounded-md text-[14px] font-medium bg-(--color-accent) text-white hover:bg-(--color-accent-hover) disabled:opacity-40 transition-colors"
            >
              {submitting ? 'Creating...' : 'Create Issue'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
