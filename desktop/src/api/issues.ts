import { executeQuery, escapeString } from './client.ts';
import type { Issue, IssueComment, IssueStatus, AgentType } from '../types/issue.ts';
import { mapDbIssue, mapDbComment } from '../types/issue.ts';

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
  const columns = 'id, title, body, status, working_dir, agent_type, parent_id, created_at, updated_at';
  const orderBy = "ORDER BY CASE status WHEN 'review' THEN 1 WHEN 'assigned' THEN 2 WHEN 'suspended' THEN 3 WHEN 'pending' THEN 4 WHEN 'backlog' THEN 5 WHEN 'closed' THEN 6 END, updated_at DESC";

  if (params?.since) {
    const whereClause = `WHERE updated_at > '${escapeString(params.since)}'`;
    const result = await executeQuery<Record<string, string>[]>(
      `SELECT ${columns} FROM issues ${whereClause} ${orderBy}`
    );
    if (!result.success || !result.data) {
      throw new Error('Failed to fetch issues');
    }
    const issues = result.data.map(mapDbIssue);
    return { issues, total: issues.length };
  }

  const conditions: string[] = [];

  if (params?.search) {
    conditions.push(`(title LIKE '%${escapeString(params.search)}%' OR body LIKE '%${escapeString(params.search)}%' OR CAST(id AS TEXT) LIKE '%${escapeString(params.search)}%')`);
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
  const issues = result.data.map(mapDbIssue);
  return { issues, total };
}

export async function fetchIssuesByAgentTypes(
  agentTypes: string[],
  statuses?: IssueStatus[]
): Promise<Issue[]> {
  const columns = 'id, title, body, status, working_dir, agent_type, parent_id, created_at, updated_at';
  const conditions: string[] = [];

  const agentList = agentTypes.map(a => `'${escapeString(a)}'`).join(', ');
  conditions.push(`agent_type IN (${agentList})`);

  if (statuses && statuses.length > 0) {
    const statusList = statuses.map(s => `'${escapeString(s)}'`).join(', ');
    conditions.push(`status IN (${statusList})`);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const result = await executeQuery<Record<string, string>[]>(
    `SELECT ${columns} FROM issues ${whereClause} ORDER BY updated_at DESC`
  );
  if (!result.success || !result.data) {
    throw new Error('Failed to fetch issues by agent types');
  }
  return result.data.map(mapDbIssue);
}

export async function fetchIssue(id: string): Promise<Issue | null> {
  if (!Number.isInteger(Number(id))) {
    throw new Error(`Invalid id: ${id}`);
  }
  const result = await executeQuery<Record<string, string>[]>(
    `SELECT * FROM issues WHERE id = ${id}`
  );
  if (!result.success || !result.data || result.data.length === 0) {
    return null;
  }
  return mapDbIssue(result.data[0]);
}

export async function fetchComments(issueId: string): Promise<IssueComment[]> {
  if (!Number.isInteger(Number(issueId))) {
    throw new Error(`Invalid issueId: ${issueId}`);
  }
  const result = await executeQuery<Record<string, string>[]>(
    `SELECT * FROM issue_comments WHERE issue_id = ${issueId} ORDER BY created_at ASC`
  );
  if (!result.success || !result.data) {
    throw new Error('Failed to fetch comments');
  }
  return result.data.map(mapDbComment);
}

export async function updateIssueStatus(id: string, status: IssueStatus): Promise<void> {
  if (!Number.isInteger(Number(id))) {
    throw new Error(`Invalid id: ${id}`);
  }
  const result = await executeQuery(
    `UPDATE issues SET status = '${escapeString(status)}' WHERE id = ${id}`
  );
  if (!result.success) {
    throw new Error('Failed to update issue status');
  }
}

export async function addComment(issueId: string, body: string): Promise<string> {
  if (!Number.isInteger(Number(issueId))) {
    throw new Error(`Invalid issueId: ${issueId}`);
  }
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
  agentType?: AgentType;
  parentId?: string;
}

export async function createIssue(params: CreateParams): Promise<string> {
  const status = params.status ?? 'pending';
  const agentType = params.agentType ?? 'dev';

  let columns = 'title, body, working_dir, status, agent_type';
  let values = `'${escapeString(params.title)}', '${escapeString(params.body)}', '${escapeString(params.workingDir)}', '${escapeString(status)}', '${escapeString(agentType)}'`;

  if (params.parentId) {
    if (!Number.isInteger(Number(params.parentId))) {
      throw new Error(`Invalid parentId: ${params.parentId}`);
    }
    columns += ', parent_id';
    values += `, ${params.parentId}`;
  }

  const result = await executeQuery(
    `INSERT INTO issues (${columns}) VALUES (${values})`
  );
  if (!result.success) {
    throw new Error('Failed to create issue');
  }
  return result.lastId || '';
}

export async function fetchChildIssues(parentId: string): Promise<Issue[]> {
  if (!Number.isInteger(Number(parentId))) {
    throw new Error(`Invalid parentId: ${parentId}`);
  }
  const result = await executeQuery<Record<string, string>[]>(
    `SELECT * FROM issues WHERE parent_id = ${parentId} ORDER BY id ASC`
  );
  if (!result.success || !result.data) {
    return [];
  }
  return result.data.map(mapDbIssue);
}
