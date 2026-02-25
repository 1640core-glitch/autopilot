import { invoke } from '@tauri-apps/api/core';
import { useSettingsStore } from '../store/settings.ts';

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
ユーザーと自然に会話しながら、リクエストを整理してイシューを作成してください。

重要なルール:
- 権限の確認や許可は一切不要。ユーザーの意図が明確になったら即座にイシューを作成してよい。
- イシューを作成する場合は、応答の最後に以下の形式で1行出力すること:
ISSUE_CREATE: {"title": "タイトル", "body": "本文", "agent_type": "dev"}
- この行はシステムが自動処理する。ユーザーには見えない。
- タイトルはユーザーの言葉をそのまま使わず適切に要約すること。
- bodyにはゴール、対象、制約を構造化して記載すること。
- 1タスク1イシュー、複合動詞禁止のルールに従うこと。
- 大きなリクエストはPMイシューとして作成すること(agent_type: "pm")。
- agent_typeは dev, pm, analyst, architect, research, review のいずれか。
- 曖昧なリクエストの場合のみ確認の質問をすること。明確なら即作成。
- 日本語で、簡潔にフレンドリーに応答すること。
- ツール使用の許可を求めたり、権限について言及しないこと。`;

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
  const recent = messages.slice(-6);

  const apiKey = useSettingsStore.getState().anthropicApiKey;
  const response = await invoke<string>('claude_chat', {
    messages: JSON.stringify(recent.map((m) => ({ role: m.role, content: m.content }))),
    systemPrompt: SYSTEM_PROMPT,
    apiKey,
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
