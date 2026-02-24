import { useState, memo } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';
import type { IssueStatus } from '../types/issue';
import { updateIssueStatus, addComment, fetchComments } from '../api/issues';
import { StatusDropdown } from './StatusDropdown';
import { CommentList } from './CommentList';
import { CommentForm } from './CommentForm';
import { useIssueDetail } from '../hooks/useIssueDetail';
import { formatDateTime } from '../utils/date';


interface Props {
  issueId: string;
  onClose: () => void;
  onStatusChange?: () => void;
  refreshTrigger?: number;
}

export const IssueDetail = memo(function IssueDetail({ issueId, onClose, onStatusChange, refreshTrigger }: Props) {
  const {
    issue,
    comments,
    loading,
    error,
    setIssue,
    setComments,
    setError,
  } = useIssueDetail(issueId, refreshTrigger);
  const [updating, setUpdating] = useState(false);

  async function handleStatusChange(status: IssueStatus) {
    if (!issue || updating) return;
    setUpdating(true);
    try {
      await updateIssueStatus(issue.id, status);
      setIssue({ ...issue, status });
      onStatusChange?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  }

  async function handleAddComment(body: string) {
    await addComment(issueId, body);
    const newComments = await fetchComments(issueId);
    setComments(newComments);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl max-h-[90vh] mx-4 bg-card rounded-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold truncate">
            {loading ? 'Loading...' : issue ? `#${issue.id} ${issue.title}` : 'Issue'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {error && (
            <div className="p-4 rounded-lg bg-error/10 text-error text-sm">
              {error}
            </div>
          )}

          {!loading && issue && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-4">
                <StatusDropdown
                  value={issue.status}
                  onChange={handleStatusChange}
                  disabled={updating}
                />
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-medium text-secondary">Description</h3>
                <div className="p-4 rounded-lg border border-border bg-muted/30 text-sm break-words prose prose-sm dark:prose-invert max-w-none prose-headings:text-foreground prose-p:text-foreground prose-strong:text-foreground prose-code:text-accent prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none prose-pre:bg-muted prose-pre:border prose-pre:border-border prose-a:text-primary prose-a:no-underline hover:prose-a:underline prose-li:text-foreground prose-ul:my-2 prose-ol:my-2 prose-li:my-0">
                  {issue.body ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
                      {issue.body}
                    </ReactMarkdown>
                  ) : (
                    'No description'
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-secondary">Working Directory:</span>
                  <div className="mt-1 font-mono text-xs truncate">
                    {issue.workingDir || '-'}
                  </div>
                </div>
                <div>
                  <span className="text-secondary">Created:</span>
                  <div className="mt-1">{formatDateTime(issue.createdAt)}</div>
                </div>
              </div>

              <div className="pt-4 border-t border-border">
                <h3 className="text-sm font-medium text-secondary mb-4">
                  Comments ({comments.length})
                </h3>
                <CommentList comments={comments} />
              </div>

              <div className="pt-4 border-t border-border">
                <h3 className="text-sm font-medium text-secondary mb-3">
                  Add Comment
                </h3>
                <CommentForm onSubmit={handleAddComment} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
