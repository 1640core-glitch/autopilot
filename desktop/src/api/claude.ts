import { fetch } from '@tauri-apps/plugin-http';

interface ClaudeMessage {
  role: 'user' | 'assistant';
  content: string | ClaudeContentBlock[];
}

interface ClaudeTextBlock {
  type: 'text';
  text: string;
}

interface ClaudeToolUseBlock {
  type: 'tool_use';
  id: string;
  name: string;
  input: Record<string, unknown>;
}

interface ClaudeToolResultBlock {
  type: 'tool_result';
  tool_use_id: string;
  content: string;
}

type ClaudeContentBlock = ClaudeTextBlock | ClaudeToolUseBlock | ClaudeToolResultBlock;

interface ClaudeResponse {
  content: ClaudeContentBlock[];
  stop_reason: 'end_turn' | 'tool_use' | 'max_tokens' | 'stop_sequence';
}

interface CreateIssueTool {
  title: string;
  body: string;
  agent_type?: string;
}

export interface ClaudeResult {
  text: string;
  toolUse?: {
    id: string;
    name: string;
    input: CreateIssueTool;
  };
}

const SYSTEM_PROMPT = `あなたはHellasイシュー管理システムの窓口担当です。
ユーザーのリクエストを会話しながら整理してください。
イシューを作成する際はcreate_issueツールを使ってください。
タイトルはユーザーの言葉をそのまま使わず適切に要約すること。
bodyにはゴール、対象、制約を構造化して記載すること。
1タスク1イシュー、複合動詞禁止のルールに従うこと。
大きなリクエストはPMイシューとして作成すること。
日本語で応答すること。`;

const CREATE_ISSUE_TOOL = {
  name: 'create_issue',
  description: 'Hellasにイシューを作成する。ユーザーのリクエストを整理し、適切なタイトルとbodyを生成して作成する。',
  input_schema: {
    type: 'object' as const,
    properties: {
      title: {
        type: 'string',
        description: 'イシューのタイトル。ユーザーの言葉をそのまま使わず、適切に要約したもの。',
      },
      body: {
        type: 'string',
        description: 'イシューのbody。ゴール、対象、制約を構造化して記載。',
      },
      agent_type: {
        type: 'string',
        enum: ['dev', 'pm', 'analyst', 'architect', 'research', 'review'],
        description: 'イシューの担当エージェントタイプ。',
      },
    },
    required: ['title', 'body'],
  },
};

export async function sendMessage(
  apiKey: string,
  messages: ClaudeMessage[]
): Promise<ClaudeResult> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      tools: [CREATE_ISSUE_TOOL],
      messages,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Claude API error (${response.status}): ${errorBody}`);
  }

  const data = (await response.json()) as ClaudeResponse;

  let text = '';
  let toolUse: ClaudeResult['toolUse'] = undefined;

  for (const block of data.content) {
    if (block.type === 'text') {
      text += block.text;
    } else if (block.type === 'tool_use') {
      toolUse = {
        id: block.id,
        name: block.name,
        input: block.input as CreateIssueTool,
      };
    }
  }

  return { text, toolUse };
}

export function buildMessages(
  chatHistory: { role: 'user' | 'assistant'; content: string }[]
): ClaudeMessage[] {
  return chatHistory.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));
}
