import { executeQuery, escapeString } from './client';
import type { Issue, IssueComment, IssueStatus } from '../types/issue';
import { mapDbIssue, mapDbComment } from '../types/issue';

interface FetchIssuesParams {
  limit?: number;
  offset?: number;
  since?: string;
  search?: string;
  statuses?: IssueStatus[];
}

interface FetchIssuesResult {
  issues: Issue[];
  total: number;
}

export async function fetchIssues(params?: FetchIssuesParams): Promise<FetchIssuesResult> {
  const columns = 'id, title, status, working_dir, created_at, updated_at';
  const orderBy = "ORDER BY CASE status WHEN 'review' THEN 1 WHEN 'assigned' THEN 2 WHEN 'suspended' THEN 3 WHEN 'pending' THEN 4 WHEN 'backlog' THEN 5 WHEN 'closed' THEN 6 END, updated_at DESC";

  if (params?.since) {
    const whereClause = `WHERE updated_at > '${escapeString(params.since)}'`;
    const result = await executeQuery<Record<string, string>[]>(
      `SELECT ${columns} FROM issues ${whereClause} ${orderBy}`
    );
    if (!result.success || !result.data) {
      throw new Error('Failed to fetch issues');
    }
    const issues = result.data.map((row) => ({
      ...mapDbIssue(row),
      body: row.body ?? '',
    }));
    return { issues, total: issues.length };
  }

  const conditions: string[] = [];

  if (params?.search) {
    conditions.push(`(title LIKE '%${escapeString(params.search)}%' OR body LIKE '%${escapeString(params.search)}%' OR CAST(id AS CHAR) LIKE '%${escapeString(params.search)}%')`);
  }

  if (params?.statuses && params.statuses.length > 0) {
    const statusList = params.statuses.map(s => `'${escapeString(s)}'`).join(', ');
    conditions.push(`status IN (${statusList})`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await executeQuery<Record<string, string>[]>(
    `SELECT COUNT(*) as cnt FROM issues ${whereClause}`
  );
  if (!countResult.success || !countResult.data) {
    throw new Error('Failed to fetch issue count');
  }
  const total = Number(countResult.data[0].cnt);

  let limitClause = '';
  if (params?.limit !== undefined) {
    limitClause = ` LIMIT ${params.limit}`;
    if (params?.offset !== undefined) {
      limitClause += ` OFFSET ${params.offset}`;
    }
  }

  const result = await executeQuery<Record<string, string>[]>(
    `SELECT ${columns} FROM issues ${whereClause} ${orderBy}${limitClause}`
  );
  if (!result.success || !result.data) {
    throw new Error('Failed to fetch issues');
  }
  const issues = result.data.map((row) => ({
    ...mapDbIssue(row),
    body: row.body ?? '',
  }));
  return { issues, total };
}

export async function fetchIssue(id: string): Promise<Issue | null> {
  const result = await executeQuery<Record<string, string>[]>(
    `SELECT * FROM issues WHERE id = ${id}`
  );
  if (!result.success || !result.data || result.data.length === 0) {
    return null;
  }
  return mapDbIssue(result.data[0]);
}

export async function fetchComments(issueId: string): Promise<IssueComment[]> {
  const result = await executeQuery<Record<string, string>[]>(
    `SELECT * FROM issue_comments WHERE issue_id = ${issueId} ORDER BY created_at ASC`
  );
  if (!result.success || !result.data) {
    throw new Error('Failed to fetch comments');
  }
  return result.data.map(mapDbComment);
}

export async function updateIssueStatus(id: string, status: IssueStatus): Promise<void> {
  const result = await executeQuery(
    `UPDATE issues SET status = '${escapeString(status)}' WHERE id = ${id}`
  );
  if (!result.success) {
    throw new Error('Failed to update issue status');
  }
}

export async function addComment(issueId: string, body: string): Promise<string> {
  const result = await executeQuery(
    `INSERT INTO issue_comments (issue_id, body) VALUES (${issueId}, '${escapeString(body)}')`
  );
  if (!result.success) {
    throw new Error('Failed to add comment');
  }
  return result.lastId || '';
}

interface CreateParams {
  title: string;
  body: string;
  workingDir: string;
  status?: IssueStatus;
}

export async function createIssue(params: CreateParams): Promise<string> {
  const status = params.status ?? 'pending';
  const result = await executeQuery(
    `INSERT INTO issues (title, body, working_dir, status) VALUES ('${escapeString(params.title)}', '${escapeString(params.body)}', '${escapeString(params.workingDir)}', '${escapeString(status)}')`
  );
  if (!result.success) {
    throw new Error('Failed to create issue');
  }
  return result.lastId || '';
}


