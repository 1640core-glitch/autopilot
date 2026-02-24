import { invoke } from '@tauri-apps/api/core';

interface CreateIssueInfo {
  title: string;
  body: string;
  agent_type?: string;
}

export interface ClaudeResult {
  text: string;
  issueCreate?: CreateIssueInfo;
}

const SYSTEM_PROMPT = `あなたはHellasイシュー管理システムの窓口担当です。
ユーザーのリクエストを会話しながら整理してください。
イシューを作成する場合は、応答の最後に以下の形式で1行出力してください:
ISSUE_CREATE: {"title": "タイトル", "body": "本文", "agent_type": "dev"}
タイトルはユーザーの言葉をそのまま使わず適切に要約すること。
bodyにはゴール、対象、制約を構造化して記載すること。
1タスク1イシュー、複合動詞禁止のルールに従うこと。
大きなリクエストはPMイシューとして作成すること(agent_type: "pm")。
agent_typeは dev, pm, analyst, architect, research, review のいずれか。
通常の会話はそのままテキストで応答すること。
日本語で応答すること。`;

function parseResponse(response: string): ClaudeResult {
  const lines = response.split('\n');
  const textLines: string[] = [];
  let issueCreate: CreateIssueInfo | undefined;

  for (const line of lines) {
    const match = line.match(/^ISSUE_CREATE:\s*(.+)$/);
    if (match) {
      try {
        issueCreate = JSON.parse(match[1]) as CreateIssueInfo;
      } catch {
        textLines.push(line);
      }
    } else {
      textLines.push(line);
    }
  }

  return {
    text: textLines.join('\n').trim(),
    issueCreate,
  };
}

export async function sendMessage(
  messages: { role: 'user' | 'assistant'; content: string }[]
): Promise<ClaudeResult> {
  const formatted = messages
    .map((m) => `${m.role === 'user' ? 'ユーザー' : 'アシスタント'}: ${m.content}`)
    .join('\n');

  const response = await invoke<string>('claude_chat', {
    message: formatted,
    systemPrompt: SYSTEM_PROMPT,
  });

  return parseResponse(response);
}

export function buildMessages(
  chatHistory: { role: 'user' | 'assistant'; content: string }[]
): { role: 'user' | 'assistant'; content: string }[] {
  return chatHistory.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));
}
