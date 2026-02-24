import { useState, useEffect, useCallback, useRef } from 'react';
import type { Issue, IssueComment } from '../types/issue';
import { fetchIssue, fetchComments } from '../api/issues';

interface UseIssueDetailResult {
  issue: Issue | null;
  comments: IssueComment[];
  loading: boolean;
  error: string | null;
  setIssue: React.Dispatch<React.SetStateAction<Issue | null>>;
  setComments: React.Dispatch<React.SetStateAction<IssueComment[]>>;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
  reloadData: () => Promise<void>;
}

export function useIssueDetail(issueId: string, refreshTrigger?: number): UseIssueDetailResult {
  const [issue, setIssue] = useState<Issue | null>(null);
  const [comments, setComments] = useState<IssueComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isInitialLoad = useRef(true);
  const prevIssueId = useRef(issueId);

  const loadData = useCallback(async (isBackground = false) => {
    if (!isBackground) {
      setLoading(true);
    }
    setError(null);
    try {
      const [issueData, commentsData] = await Promise.all([
        fetchIssue(issueId),
        fetchComments(issueId),
      ]);
      if (!issueData) {
        setError('Issue not found');
        return;
      }
      setIssue(issueData);
      setComments(commentsData);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load issue');
    } finally {
      setLoading(false);
    }
  }, [issueId]);

  useEffect(() => {
    const issueIdChanged = prevIssueId.current !== issueId;
    prevIssueId.current = issueId;
    const isBackground = !isInitialLoad.current && !issueIdChanged;
    loadData(isBackground);
    isInitialLoad.current = false;
  }, [loadData, refreshTrigger]);

  return {
    issue,
    comments,
    loading,
    error,
    setIssue,
    setComments,
    setError,
    reloadData: loadData,
  };
}
