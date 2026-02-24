import type { FormEvent } from 'react';
import { useState } from 'react';
import { createIssue } from '../api/issues';
import type { IssueStatus } from '../types/issue';
import { StatusDropdown } from './StatusDropdown';

interface Props {
  onClose: () => void;
  onCreate: () => void;
}

export function IssueForm({ onClose, onCreate }: Props) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [workingDir, setWorkingDir] = useState('');
  const [status, setStatus] = useState<IssueStatus>('pending');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      await createIssue({
        title: title.trim(),
        body: body.trim(),
        workingDir: workingDir.trim(),
        status,
      });

      onCreate();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create issue');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[90vh] mx-4 bg-card rounded-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold">New Issue</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="p-4 rounded-lg bg-error/10 text-error text-sm mb-6">
              {error}
            </div>
          )}

          <div className="space-y-6">
            {/* Title - only for new issue */}
            <div className="space-y-2">
              <label htmlFor="title" className="block text-sm font-medium">
                Title <span className="text-error">*</span>
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Issue title"
                disabled={submitting}
                className="w-full px-3 py-2 rounded-lg border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <StatusDropdown
                value={status}
                onChange={setStatus}
                disabled={submitting}
              />
            </div>

            {/* Description - same style as edit screen */}
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-secondary">Description</h3>
              <textarea
                id="body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Issue description..."
                disabled={submitting}
                rows={5}
                className="w-full px-4 py-3 rounded-lg border border-border bg-muted/30 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>

            {/* Working Directory - same style as edit screen */}
            <div className="space-y-2">
              <span className="text-sm text-secondary">Working Directory</span>
              <input
                id="workingDir"
                type="text"
                value={workingDir}
                onChange={(e) => setWorkingDir(e.target.value)}
                placeholder="D:/git/project"
                disabled={submitting}
                className="w-full px-3 py-2 rounded-lg border border-border bg-card text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>

          </div>

          <div className="flex justify-end gap-3 pt-6">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-muted text-sm font-medium hover:bg-border disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim() || submitting}
              className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Creating...' : 'Create Issue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
