import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { useAppStore } from '../store/app.ts';
import { useIssueStore } from '../store/issues.ts';
import { useToastStore } from '../store/toast.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { ProcessReport } from '../components/ProcessReport.tsx';
import { updateIssueStatus, addComment } from '../api/issues.ts';
import { formatDateTime, formatRelative } from '../utils/date.ts';
import { AGENT_TYPE_LABELS, STATUS_LABELS } from '../utils/status.ts';
import type { IssueStatus } from '../types/issue.ts';

const ALL_STATUSES: IssueStatus[] = ['pending', 'assigned', 'review', 'suspended', 'backlog', 'closed'];
import { useTranslatedTitle, useTranslatedTitles } from '../hooks/useTranslatedTitle.ts';

export function IssueDetailPage() {
  const { selectedIssueId, setSelectedIssueId, issueReportTabPending, clearIssueReportTabPending } = useAppStore();
  const { selectedIssue: issue, selectedComments: comments, childIssues, detailLoading, loadIssueDetail, loadIssues } = useIssueStore();
  const { addToast } = useToastStore();
  const [commentText, setCommentText] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const issueTitle = useTranslatedTitle(issue?.title ?? '');
  const childTitles = useTranslatedTitles(childIssues.map((c) => c.title));
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'detail' | 'report'>('detail');

  useEffect(() => {
    setActiveTab('detail');
  }, [selectedIssueId]);

  useEffect(() => {
    if (issueReportTabPending && issue && issue.agentType === 'pm' && issue.status === 'closed') {
      setActiveTab('report');
      clearIssueReportTabPending();
    }
  }, [issueReportTabPending, issue, clearIssueReportTabPending]);

  useEffect(() => {
    if (selectedIssueId) {
      loadIssueDetail(selectedIssueId);
    }
  }, [selectedIssueId, loadIssueDetail]);

  if (!selectedIssueId) return null;

  if (detailLoading && !issue) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-5 h-5 border-2 border-(--color-accent) border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-(--color-text-tertiary)">
        <p>Issue not found</p>
        <button onClick={() => setSelectedIssueId(null)} className="mt-2 text-(--color-accent) hover:underline text-sm">
          Back to list
        </button>
      </div>
    );
  }

  const handleApprove = async () => {
    setActionLoading(true);
    try {
      await updateIssueStatus(issue.id, 'closed' as IssueStatus);
      addToast(`Issue #${issue.id} closed`, 'success');
      loadIssueDetail(issue.id);
      loadIssues({ isBackground: true });
    } catch (e) {
      addToast(e instanceof Error ? e.message : 'Failed to close issue', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) return;
    setActionLoading(true);
    try {
      await addComment(issue.id, rejectReason);
      await updateIssueStatus(issue.id, 'pending' as IssueStatus);
      addToast(`Issue #${issue.id} rejected`, 'info');
      setShowRejectDialog(false);
      setRejectReason('');
      loadIssueDetail(issue.id);
      loadIssues({ isBackground: true });
    } catch (e) {
      addToast(e instanceof Error ? e.message : 'Failed to reject issue', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddComment = async () => {
    if (!commentText.trim()) return;
    try {
      await addComment(issue.id, commentText);
      setCommentText('');
      loadIssueDetail(issue.id);
      addToast('Comment added', 'success');
    } catch (e) {
      addToast(e instanceof Error ? e.message : 'Failed to add comment', 'error');
    }
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Main content */}
      <div className="flex-1 overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-(--color-background) z-10 border-b border-(--color-border)">
          <div className="flex items-center gap-3 px-6 py-3">
            <button
              onClick={() => setSelectedIssueId(null)}
              className="text-(--color-text-tertiary) hover:text-(--color-text-primary) transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <span className="text-[14px] text-(--color-text-tertiary) font-mono">#{issue.id}</span>
            <StatusBadge status={issue.status} size="md" />

            {/* Review actions */}
            {issue.status === 'review' && (
              <div className="flex items-center gap-2 ml-auto">
                <button
                  onClick={() => setShowRejectDialog(true)}
                  disabled={actionLoading}
                  className="px-3 py-1 rounded-md text-[14px] font-medium border border-red-500/30 text-red-400 hover:bg-red-500/10 disabled:opacity-40 transition-colors"
                >
                  Reject
                </button>
                <button
                  onClick={() => setShowApproveDialog(true)}
                  disabled={actionLoading}
                  className="px-3 py-1 rounded-md text-[14px] font-medium bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40 transition-colors"
                >
                  Approve
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Title */}
        <div className="px-6 pt-4 pb-2">
          <h2 className="text-lg font-semibold text-(--color-text-primary) leading-tight">
            {issueTitle}
          </h2>
        </div>

        {/* Tabs — show レポートタブ only for PM closed issues */}
        {issue.agentType === 'pm' && issue.status === 'closed' && (
          <div className="px-6 pb-0 border-b border-(--color-border)">
            <div className="flex gap-0">
              {(['detail', 'report'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 text-[13px] font-medium border-b-2 transition-colors ${
                    activeTab === tab
                      ? 'border-(--color-accent) text-(--color-accent)'
                      : 'border-transparent text-(--color-text-tertiary) hover:text-(--color-text-secondary)'
                  }`}
                >
                  {tab === 'detail' ? '詳細' : 'レポート'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Report tab content */}
        {activeTab === 'report' && issue.agentType === 'pm' && issue.status === 'closed' ? (
          <div className="px-6 pt-6">
            <ProcessReport issueId={issue.id} />
          </div>
        ) : (
          <>
        {/* Body */}
        <div className="px-6 pb-6">
          <div className="prose prose-sm max-w-none dark:prose-invert text-[14px] text-(--color-text-secondary)">
            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
              {issue.body || '_No description_'}
            </ReactMarkdown>
          </div>
        </div>

        {/* Child issues */}
        {childIssues.length > 0 && (
          <div className="px-6 pb-6">
            <h3 className="text-[13px] font-medium text-(--color-text-tertiary) uppercase tracking-wider mb-2">
              Child Issues ({childIssues.length})
            </h3>
            <div className="space-y-1">
              {childIssues.map((child) => (
                <button
                  key={child.id}
                  onClick={() => setSelectedIssueId(child.id)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-[14px] hover:bg-(--color-surface-hover) transition-colors text-left"
                >
                  <StatusBadge status={child.status} />
                  <span className="text-(--color-text-tertiary) font-mono text-[12px]">#{child.id}</span>
                  <span className="text-(--color-text-primary) truncate">{childTitles(child.title)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Comments */}
        <div className="px-6 pb-6">
          <h3 className="text-[13px] font-medium text-(--color-text-tertiary) uppercase tracking-wider mb-3">
            Activity ({comments.length})
          </h3>
          <div className="space-y-3">
            {comments.map((comment) => (
              <div key={comment.id} className="bg-(--color-surface) rounded-lg p-3 border border-(--color-border-subtle)">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-[12px] text-(--color-text-tertiary)">{formatRelative(comment.createdAt)}</span>
                </div>
                <div className="prose prose-sm max-w-none dark:prose-invert text-[14px] text-(--color-text-secondary)">
                  <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
                    {comment.body}
                  </ReactMarkdown>
                </div>
              </div>
            ))}
          </div>

          {/* Comment form */}
          {issue.status !== 'assigned' && (
            <div className="mt-4">
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                rows={3}
                className="w-full px-3 py-2 rounded-lg text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent) resize-none"
              />
              <div className="flex justify-end mt-2">
                <button
                  onClick={handleAddComment}
                  disabled={!commentText.trim()}
                  className="px-3 py-1 rounded-md text-[14px] font-medium btn-accent text-white disabled:opacity-40 transition-colors"
                >
                  Comment
                </button>
              </div>
            </div>
          )}
        </div>
          </>
        )}
      </div>

      {/* Sidebar metadata */}
      <div className="w-56 border-l border-(--color-border) bg-(--color-surface) overflow-y-auto shrink-0">
        <div className="p-4 space-y-4">
          <div>
            <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Status</label>
            <select
              value={issue.status}
              onChange={async (e) => {
                const newStatus = e.target.value as IssueStatus;
                if (newStatus === issue.status) return;
                setActionLoading(true);
                try {
                  await updateIssueStatus(issue.id, newStatus);
                  addToast(`#${issue.id} → ${STATUS_LABELS[newStatus]}`, 'success');
                  loadIssueDetail(issue.id);
                  loadIssues({ isBackground: true });
                } catch (err) {
                  addToast(err instanceof Error ? err.message : 'Failed to update status', 'error');
                } finally {
                  setActionLoading(false);
                }
              }}
              disabled={actionLoading}
              className="mt-1 w-full px-2 py-1 rounded-md text-[13px] bg-(--color-background) border border-(--color-border) text-(--color-text-primary) outline-none focus:border-(--color-accent) disabled:opacity-50"
            >
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Agent Type</label>
            <p className="text-[14px] text-(--color-text-primary) mt-1">
              {issue.agentType ? AGENT_TYPE_LABELS[issue.agentType] : '-'}
            </p>
          </div>
          <div>
            <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Working Dir</label>
            <p className="text-[13px] text-(--color-text-secondary) mt-1 font-mono break-all">
              {issue.workingDir}
            </p>
          </div>
          {issue.parentId && (
            <div>
              <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Parent</label>
              <button
                onClick={() => setSelectedIssueId(issue.parentId!)}
                className="text-[14px] text-(--color-accent) hover:underline mt-1 block"
              >
                #{issue.parentId}
              </button>
            </div>
          )}
          <div>
            <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Created</label>
            <p className="text-[13px] text-(--color-text-secondary) mt-1">{formatDateTime(issue.createdAt)}</p>
          </div>
          <div>
            <label className="text-[12px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">Updated</label>
            <p className="text-[13px] text-(--color-text-secondary) mt-1">{formatDateTime(issue.updatedAt)}</p>
          </div>
        </div>
      </div>

      {/* Approve dialog */}
      {showApproveDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setShowApproveDialog(false)}>
          <div className="absolute inset-0 bg-(--color-overlay) backdrop-blur-sm" />
          <div
            role="dialog"
            aria-label="Approve issue"
            className="relative bg-(--color-card) border border-(--color-border) rounded-xl p-6 w-full max-w-md shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-(--color-text-primary) mb-2">Approve Issue #{issue.id}?</h3>
            <p className="text-[14px] text-(--color-text-secondary) mb-4">
              This will close the issue and mark it as completed. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowApproveDialog(false)}
                className="px-3 py-1.5 rounded-md text-[14px] text-(--color-text-secondary) hover:bg-(--color-surface-hover) transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => { setShowApproveDialog(false); handleApprove(); }}
                disabled={actionLoading}
                className="px-3 py-1.5 rounded-md text-[14px] font-medium bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40 transition-colors"
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject dialog */}
      {showRejectDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setShowRejectDialog(false)}>
          <div className="absolute inset-0 bg-(--color-overlay) backdrop-blur-sm" />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-dialog-title"
            className="relative bg-(--color-card) border border-(--color-border) rounded-xl p-6 w-full max-w-md shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="reject-dialog-title" className="text-sm font-semibold text-(--color-text-primary) mb-3">Reject Issue #{issue.id}</h3>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection (required)..."
              rows={4}
              className="w-full px-3 py-2 rounded-lg text-[14px] bg-(--color-surface) border border-(--color-border) text-(--color-text-primary) placeholder-(--color-text-tertiary) outline-none focus:border-(--color-accent) resize-none"
              autoFocus
            />
            <div className="flex justify-end gap-2 mt-3">
              <button
                onClick={() => setShowRejectDialog(false)}
                className="px-3 py-1.5 rounded-md text-[14px] text-(--color-text-secondary) hover:bg-(--color-surface-hover) transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={!rejectReason.trim() || actionLoading}
                className="px-3 py-1.5 rounded-md text-[14px] font-medium bg-red-600 text-white hover:bg-red-500 disabled:opacity-40 transition-colors"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
