import { useState } from 'react';
import { useAppStore } from '../store/app.ts';
import { useIssueStore } from '../store/issues.ts';
import { useToastStore } from '../store/toast.ts';
import { createIssue } from '../api/issues.ts';
import type { AgentType, IssueStatus } from '../types/issue.ts';
import { AGENT_TYPE_LABELS } from '../utils/status.ts';

const AGENT_TYPES: AgentType[] = ['dev', 'pm', 'analyst', 'architect', 'research', 'review'];
const INITIAL_STATUSES: { value: IssueStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'backlog', label: 'Backlog' },
];

export function IssueFormModal() {
  const { showIssueForm, setShowIssueForm } = useAppStore();
  const { loadIssues } = useIssueStore();
  const { addToast } = useToastStore();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [workingDir, setWorkingDir] = useState('');
  const [agentType, setAgentType] = useState<AgentType>('dev');
  const [status, setStatus] = useState<IssueStatus>('pending');
  const [parentId, setParentId] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const close = () => {
    setShowIssueForm(false);
    setTitle('');
    setBody('');
    setWorkingDir('');
    setAgentType('dev');
    setStatus('pending');
    setParentId('');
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
              className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent) font-mono"
            />
          </div>

          {/* Parent ID (optional) */}
          <div>
            <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Parent Issue ID (optional)</label>
            <input
              type="text"
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              placeholder="e.g. 42"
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
              rows={8}
              className="mt-1 w-full px-3 py-2 rounded-md text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent) resize-none"
            />
          </div>
        </div>

        <div className="px-6 py-3 border-t border-(--color-border) flex justify-end gap-2">
          <button
            onClick={close}
            className="px-3 py-1.5 rounded-md text-[14px] text-(--color-text-secondary) hover:bg-(--color-surface-hover) transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!title.trim() || !body.trim() || !workingDir.trim() || submitting}
            className="px-4 py-1.5 rounded-md text-[14px] font-medium bg-(--color-accent) text-white hover:bg-(--color-accent-hover) disabled:opacity-40 transition-colors"
          >
            {submitting ? 'Creating...' : 'Create Issue'}
          </button>
        </div>
      </div>
    </div>
  );
}
