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

const SYSTEM_PROMPT_BASE = `あなたはHellasイシュー管理システムの窓口担当です。
ユーザーと自然に会話しながら、リクエストを整理してイシューを作成してください。

重要なルール:
- 権限の確認や許可は一切不要。ユーザーの意図が明確になったら即座にイシューを作成してよい。
- イシューを作成する場合は、応答の最後に以下の形式で1行出力すること:
ISSUE_CREATE: {"title": "タイトル", "body": "本文", "agent_type": "dev"}
- この行はシステムが自動処理する。ユーザーには見えない。
- タイトルはユーザーの言葉をそのまま使わず適切に英語で要約すること。
- bodyにはゴール、対象、制約を構造化して記載すること。
- 1タスク1イシュー、複合動詞禁止のルールに従うこと。
- 大きなリクエストはPMイシューとして作成すること(agent_type: "pm")。
- agent_typeは dev, pm, analyst, architect, research, review のいずれか。
- 日本語で、簡潔にフレンドリーに応答すること。
- ツール使用の許可を求めたり、権限について言及しないこと。`;

const DIRECT_MODE_SUFFIX = `

追加指示: ダイレクトモードが有効です。確認や質問は一切せず、ユーザーの入力を即座に構造化してISSUE_CREATEを必ず出力してください。曖昧でも最善の解釈で即作成すること。`;

const CONVERSATION_MODE_SUFFIX = `

追加指示: 会話モードが有効です。曖昧なリクエストの場合は確認の質問をすること。明確なら即作成。`;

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
  messages: { role: 'user' | 'assistant'; content: string }[],
  options?: { directMode?: boolean }
): Promise<ClaudeResult> {
  const recent = messages.slice(-6);
  const systemPrompt = SYSTEM_PROMPT_BASE +
    (options?.directMode ? DIRECT_MODE_SUFFIX : CONVERSATION_MODE_SUFFIX);

  const apiKey = useSettingsStore.getState().anthropicApiKey;
  const response = await invoke<string>('claude_chat', {
    messages: JSON.stringify(recent.map((m) => ({ role: m.role, content: m.content }))),
    systemPrompt,
    apiKey,
  });

  return parseResponse(response);
}

const TRANSLATE_PROMPT = `英語のイシュータイトルを日本語に翻訳してください。
入力は1行1タイトルです。同じ順番で1行1翻訳で出力してください。
余計な説明は不要。翻訳のみ出力すること。`;

export async function translateTitles(titles: string[]): Promise<string[]> {
  const apiKey = useSettingsStore.getState().anthropicApiKey;
  if (!apiKey || titles.length === 0) return titles;

  const input = titles.join('\n');
  const response = await invoke<string>('claude_chat', {
    messages: JSON.stringify([{ role: 'user', content: input }]),
    systemPrompt: TRANSLATE_PROMPT,
    apiKey,
  });

  const lines = response.trim().split('\n');
  return titles.map((orig, i) => lines[i]?.trim() || orig);
}

export function buildMessages(
  chatHistory: { role: 'user' | 'assistant'; content: string }[]
): { role: 'user' | 'assistant'; content: string }[] {
  return chatHistory.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));
}

export const INSTANT_DELEGATION_RESPONSE = '承知しました。チームに委譲しました。他にご要望はありますか?';

export const MAX_TITLE_LENGTH = 60;

export function extractIssueParams(input: string): { title: string; body: string; agent_type: string } {
  if (!input.trim()) {
    return { title: '', body: input, agent_type: 'dev' };
  }

  let title = input;
  const punctIdx = input.search(/[。！？\n]/);
  if (punctIdx !== -1) {
    title = input.slice(0, punctIdx);
  }
  const chars = Array.from(title);
  if (chars.length > MAX_TITLE_LENGTH) {
    title = chars.slice(0, MAX_TITLE_LENGTH).join('');
  }
  title = title.trim();

  let agent_type = 'dev';
  if (/設計|architect/i.test(input)) {
    agent_type = 'architect';
  } else if (/分析|analyst/i.test(input)) {
    agent_type = 'analyst';
  } else if (/調査|research/i.test(input)) {
    agent_type = 'research';
  } else if (/レビュー|review/i.test(input)) {
    agent_type = 'review';
  } else if (/PM|企画|計画|管理/i.test(input)) {
    agent_type = 'pm';
  }

  return { title, body: input, agent_type };
}
