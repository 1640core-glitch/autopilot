import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { createIssue } from '@/src/api/issues';
import { useSettingsStore } from '@/src/store/settings';
import { AGENT_TYPE_ICONS } from '@/src/utils/status';
import type { AgentType } from '@/src/types/issue';

interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  issueId?: string;
}

const SYSTEM_GREETING: Message = {
  id: 0,
  role: 'assistant',
  content: 'Hellas へようこそ！やりたいことを教えてください。自動でイシューを作成します。',
};

const SUGGESTION_CHIPS = [
  { label: 'バグ修正', text: 'バグを直して: ' },
  { label: 'リファクタ', text: 'リファクタリングして: ' },
  { label: '機能追加', text: '新機能を追加して: ' },
  { label: '調査', text: '調査して: ' },
];

function parseRequest(text: string): { title: string; body: string; agentType: AgentType } {
  const trimmed = text.trim();
  let agentType: AgentType = 'dev';
  const lower = trimmed.toLowerCase();
  if (/調査|分析|確認|チェック|investigate|analyze/.test(lower)) {
    agentType = 'analyst';
  } else if (/設計|アーキテクチャ|design|architect/.test(lower)) {
    agentType = 'architect';
  } else if (/リサーチ|調べ|research|search/.test(lower)) {
    agentType = 'research';
  } else if (/レビュー|review/.test(lower)) {
    agentType = 'review';
  } else if (/分割|管理|タスク|plan|split|manage/.test(lower)) {
    agentType = 'pm';
  }

  const firstLine = trimmed.split('\n')[0];
  const title = firstLine.length > 80 ? firstLine.slice(0, 77) + '...' : firstLine;
  const body = `ユーザーリクエスト:\n${trimmed}\n\nゴール:\n上記リクエストを実現すること。完了したら結果をコメントで報告すること。`;

  return { title, body, agentType };
}

export default function ChatScreen() {
  const router = useRouter();
  const defaultWorkingDir = useSettingsStore((s) => s.defaultWorkingDir);
  const [messages, setMessages] = useState<Message[]>([SYSTEM_GREETING]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [workingDir, setWorkingDir] = useState(defaultWorkingDir);
  const nextId = useRef(1);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    setWorkingDir(defaultWorkingDir);
  }, [defaultWorkingDir]);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || sending) return;

    const userMsg: Message = { id: nextId.current++, role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const { title, body, agentType } = parseRequest(text);
      const issueId = await createIssue({
        title,
        body,
        workingDir,
        agentType,
        status: 'pending',
      });

      const assistantMsg: Message = {
        id: nextId.current++,
        role: 'assistant',
        content: `イシュー #${issueId} を作成しました！\n\nタイトル: ${title}\nタイプ: ${AGENT_TYPE_ICONS[agentType]} ${agentType}\nステータス: pending\n\nワーカーが自動で実行します。`,
        issueId,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (e) {
      const errorMsg: Message = {
        id: nextId.current++,
        role: 'assistant',
        content: `エラー: ${e instanceof Error ? e.message : 'Unknown error'}\n\nSettings で API URL を確認してください。`,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setSending(false);
    }
  }, [input, sending, workingDir]);

  const renderMessage = ({ item }: { item: Message }) => (
    <View style={[styles.msgRow, item.role === 'user' ? styles.msgRowUser : styles.msgRowAssistant]}>
      <View style={[styles.msgBubble, item.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant]}>
        <Text style={[styles.msgText, item.role === 'user' ? styles.msgTextUser : {}]}>
          {item.content}
        </Text>
        {item.issueId && (
          <Pressable onPress={() => router.push(`/issue/${item.issueId}`)}>
            <Text style={styles.issueLink}>#{item.issueId} を表示 →</Text>
          </Pressable>
        )}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderMessage}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListFooterComponent={
          <>
            {messages.length === 1 && (
              <View style={styles.chipRow}>
                {SUGGESTION_CHIPS.map((chip) => (
                  <Pressable
                    key={chip.label}
                    style={styles.suggestionChip}
                    onPress={() => setInput(chip.text)}
                  >
                    <Text style={styles.suggestionText}>{chip.label}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {sending && (
              <View style={[styles.msgRow, styles.msgRowAssistant]}>
                <View style={[styles.msgBubble, styles.bubbleAssistant]}>
                  <Text style={styles.msgText}>イシューを作成中...</Text>
                </View>
              </View>
            )}
          </>
        }
      />

      <View style={styles.inputArea}>
        <View style={styles.dirRow}>
          <Text style={styles.dirLabel}>Dir:</Text>
          <TextInput
            style={styles.dirInput}
            value={workingDir}
            onChangeText={setWorkingDir}
          />
        </View>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder="やりたいことを入力..."
            placeholderTextColor="#555"
            multiline
            returnKeyType="send"
            onSubmitEditing={handleSend}
            blurOnSubmit
          />
          <Pressable
            style={[styles.sendBtn, (!input.trim() || sending) && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!input.trim() || sending}
          >
            <Text style={styles.sendText}>送信</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f1a',
  },
  listContent: {
    padding: 16,
    paddingBottom: 8,
  },
  msgRow: {
    marginBottom: 8,
  },
  msgRowUser: {
    alignItems: 'flex-end',
  },
  msgRowAssistant: {
    alignItems: 'flex-start',
  },
  msgBubble: {
    maxWidth: '85%',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleUser: {
    backgroundColor: '#7c5bf5',
  },
  bubbleAssistant: {
    backgroundColor: '#1e1e2e',
    borderWidth: 1,
    borderColor: '#2e2e3e',
  },
  msgText: {
    color: '#e0e0e0',
    fontSize: 14,
    lineHeight: 20,
  },
  msgTextUser: {
    color: '#fff',
  },
  issueLink: {
    color: '#a78bfa',
    fontSize: 13,
    marginTop: 6,
    textDecorationLine: 'underline',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  suggestionChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2e2e3e',
    backgroundColor: '#1e1e2e',
  },
  suggestionText: {
    color: '#888',
    fontSize: 13,
  },
  inputArea: {
    borderTopWidth: 1,
    borderTopColor: '#2e2e3e',
    backgroundColor: '#0f0f1a',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  dirRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  dirLabel: {
    color: '#666',
    fontSize: 11,
  },
  dirInput: {
    flex: 1,
    backgroundColor: '#1e1e2e',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    color: '#888',
    fontSize: 11,
    fontFamily: 'SpaceMono',
    borderWidth: 1,
    borderColor: '#2e2e3e',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-end',
  },
  textInput: {
    flex: 1,
    backgroundColor: '#1e1e2e',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#e0e0e0',
    fontSize: 14,
    maxHeight: 80,
    borderWidth: 1,
    borderColor: '#2e2e3e',
  },
  sendBtn: {
    backgroundColor: '#7c5bf5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  sendText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
});
