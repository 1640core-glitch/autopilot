import { useEffect, useRef, useState, useCallback } from 'react';
import { useSettingsStore } from '../store/settings.ts';
import { fetchIssuesByAgentTypes } from '../api/issues.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { formatRelative } from '../utils/date.ts';
import type { Issue } from '../types/issue.ts';

const PM_AGENT_TYPES = ['pm'];
const DEV_AGENT_TYPES = ['dev', 'dev_frontend', 'analyst', 'architect', 'research', 'review'];

function isToday(dateStr: string): boolean {
  const date = new Date(dateStr);
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

interface ColumnData {
  working: Issue[];
  queue: Issue[];
  suspended: Issue[];
  review: Issue[];
  completedTodayCount: number;
}

function categorizeIssues(issues: Issue[]): ColumnData {
  const working: Issue[] = [];
  const queue: Issue[] = [];
  const suspended: Issue[] = [];
  const review: Issue[] = [];
  let completedTodayCount = 0;

  for (const issue of issues) {
    switch (issue.status) {
      case 'assigned':
        working.push(issue);
        break;
      case 'pending':
        queue.push(issue);
        break;
      case 'suspended':
        suspended.push(issue);
        break;
      case 'review':
        review.push(issue);
        break;
      case 'closed':
        if (isToday(issue.updatedAt)) {
          completedTodayCount++;
        }
        break;
    }
  }

  return { working, queue, suspended, review, completedTodayCount };
}

function IssueItem({ issue }: { issue: Issue }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-md text-left">
      <StatusBadge status={issue.status} />
      <span className="text-[12px] text-(--color-text-tertiary) font-mono">#{issue.id}</span>
      <span className="text-[14px] text-(--color-text-primary) truncate flex-1">{issue.title}</span>
      <span className="text-[12px] text-(--color-text-tertiary)">{formatRelative(issue.updatedAt)}</span>
    </div>
  );
}

function IssueSection({ title, issues, indicator }: { title: string; issues: Issue[]; indicator?: React.ReactNode }) {
  return (
    <div className="p-4 rounded-lg bg-(--color-card) border border-(--color-border)">
      <div className="flex items-center gap-2 mb-2">
        {indicator}
        <h4 className="text-[13px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">
          {title}
        </h4>
        <span className="text-[12px] text-(--color-text-tertiary) font-mono">({issues.length})</span>
      </div>
      {issues.length === 0 ? (
        <p className="text-[14px] text-(--color-text-tertiary) py-1">None</p>
      ) : (
        <div className="space-y-1">
          {issues.map((issue) => (
            <IssueItem key={issue.id} issue={issue} />
          ))}
        </div>
      )}
    </div>
  );
}

function WorkerColumn({ title, data }: { title: string; data: ColumnData }) {
  return (
    <div className="space-y-4">
      <h3 className="text-[15px] font-bold text-(--color-text-primary)">{title}</h3>
      <IssueSection
        title="Working"
        issues={data.working}
        indicator={<span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />}
      />
      <IssueSection title="Queue" issues={data.queue} />
      <IssueSection title="Suspended" issues={data.suspended} />
      <IssueSection title="Review" issues={data.review} />
      <div className="p-4 rounded-lg bg-(--color-card) border border-(--color-border)">
        <div className="flex items-center gap-2">
          <h4 className="text-[13px] font-medium text-(--color-text-tertiary) uppercase tracking-wider">
            Completed Today
          </h4>
          <span className="text-[12px] text-(--color-text-tertiary) font-mono">({data.completedTodayCount})</span>
        </div>
      </div>
    </div>
  );
}

export function WorkerStatusPage() {
  const [pmData, setPmData] = useState<ColumnData | null>(null);
  const [devData, setDevData] = useState<ColumnData | null>(null);
  const [loading, setLoading] = useState(true);
  const { autoRefresh, refreshInterval } = useSettingsStore();
  const refreshTimerRef = useRef<number | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [pmIssues, devIssues] = await Promise.all([
        fetchIssuesByAgentTypes(PM_AGENT_TYPES),
        fetchIssuesByAgentTypes(DEV_AGENT_TYPES),
      ]);
      setPmData(categorizeIssues(pmIssues));
      setDevData(categorizeIssues(devIssues));
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (refreshTimerRef.current) {
      clearInterval(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
    if (autoRefresh) {
      refreshTimerRef.current = window.setInterval(() => {
        loadData();
      }, refreshInterval * 1000);
    }
    return () => {
      if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
    };
  }, [autoRefresh, refreshInterval, loadData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-5 h-5 border-2 border-(--color-accent) border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 overflow-y-auto h-full space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-bold text-(--color-text-primary)">Worker Status</h2>
        <button
          onClick={() => { setLoading(true); loadData(); }}
          className="px-4 py-2 rounded-md text-[14px] text-(--color-text-secondary) bg-(--color-surface) hover:bg-(--color-surface-hover) border border-(--color-border) transition-colors"
        >
          Refresh
        </button>
      </div>
      <div className="grid grid-cols-2 gap-6">
        {pmData && <WorkerColumn title="PM Worker" data={pmData} />}
        {devData && <WorkerColumn title="Dev Worker" data={devData} />}
      </div>
    </div>
  );
}
