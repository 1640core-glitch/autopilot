export type IssueStatus =
  | 'pending'
  | 'assigned'
  | 'suspended'
  | 'review'
  | 'backlog'
  | 'closed';

export type AgentType =
  | 'dev'
  | 'pm'
  | 'analyst'
  | 'architect'
  | 'research'
  | 'review'
  | 'reflection';

export interface Issue {
  id: string;
  title: string;
  body: string;
  status: IssueStatus;
  workingDir: string;
  agentType?: AgentType;
  parentId?: string;
  activity?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IssueComment {
  id: string;
  issueId: string;
  body: string;
  createdAt: string;
}

export function mapDbIssue(row: Record<string, string>): Issue {
  return {
    id: row.id,
    title: row.title,
    body: row.body ?? '',
    status: row.status as IssueStatus,
    workingDir: row.working_dir,
    agentType: (row.agent_type as AgentType) || undefined,
    parentId: row.parent_id || undefined,
    activity: row.activity || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDbComment(row: Record<string, string>): IssueComment {
  return {
    id: row.id,
    issueId: row.issue_id,
    body: row.body,
    createdAt: row.created_at,
  };
}
