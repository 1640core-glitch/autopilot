import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import type { IssueComment } from '../types/issue';
import remarkGfm from 'remark-gfm';
import { formatDateTime } from '../utils/date';

interface Props {
  comments: IssueComment[];
}

export function CommentList({ comments }: Props) {
  if (comments.length === 0) {
    return (
      <div className="text-center py-8 text-secondary">
        No comments yet
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {comments.map((comment) => (
        <div
          key={comment.id}
          className="p-4 rounded-lg border border-border bg-muted/50"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-secondary">
              #{comment.id}
            </span>
            <span className="text-xs text-secondary">
              {formatDateTime(comment.createdAt)}
            </span>
          </div>
          <div className="text-sm break-words prose prose-sm dark:prose-invert max-w-none prose-headings:text-foreground prose-p:text-foreground prose-strong:text-foreground prose-code:text-accent prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none prose-pre:bg-muted prose-pre:border prose-pre:border-border prose-a:text-primary prose-a:no-underline hover:prose-a:underline prose-li:text-foreground prose-ul:my-2 prose-ol:my-2 prose-li:my-0">
            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
              {comment.body}
            </ReactMarkdown>
          </div>
        </div>
      ))}
    </div>
  );
}
