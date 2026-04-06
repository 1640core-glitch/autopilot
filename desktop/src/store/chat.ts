import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Message {
  id: number;
  role: 'user' | 'assistant' | 'status';
  content: string;
  issueId?: string;
  agentType?: string;
  statusType?: 'created' | 'updated' | 'error';
}

interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  projectId?: string;
}

interface ChatState {
  sessions: ChatSession[];
  activeSessionId: string | null;
  migrated: boolean;
  createSession: (projectId?: string) => string;
  switchSession: (id: string) => void;
  deleteSession: (id: string) => void;
  renameSession: (id: string, title: string) => void;
  addMessage: (message: Message) => void;
  setMessages: (messages: Message[]) => void;
  getActiveSession: () => ChatSession | undefined;
  migrateFromLegacy: () => void;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function createNewSession(projectId?: string): ChatSession {
  return {
    id: generateId(),
    title: '新規チャット',
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    projectId,
  };
}

function deriveTitle(messages: Message[]): string {
  const firstUser = messages.find((m) => m.role === 'user');
  if (!firstUser) return '新規チャット';
  const text = firstUser.content.trim();
  if (!text) return '新規チャット';
  return text.length > 30 ? text.slice(0, 30) + '…' : text;
}

const LEGACY_KEY = 'hellas-chat-history';

export type { Message, ChatSession };

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      sessions: [],
      activeSessionId: null,
      migrated: false,

      createSession: (projectId?: string) => {
        const session = createNewSession(projectId);
        set((state) => ({
          sessions: [session, ...state.sessions],
          activeSessionId: session.id,
        }));
        return session.id;
      },

      switchSession: (id) => {
        set({ activeSessionId: id });
      },

      deleteSession: (id) => {
        set((state) => {
          const filtered = state.sessions.filter((s) => s.id !== id);
          let nextActiveId = state.activeSessionId;
          if (state.activeSessionId === id) {
            nextActiveId = filtered.length > 0 ? filtered[0].id : null;
          }
          return { sessions: filtered, activeSessionId: nextActiveId };
        });
      },

      renameSession: (id, title) => {
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === id ? { ...s, title, updatedAt: Date.now() } : s
          ),
        }));
      },

      addMessage: (message) => {
        set((state) => {
          const activeId = state.activeSessionId;
          if (!activeId) return state;
          const sessions = state.sessions.map((s) => {
            if (s.id !== activeId) return s;
            const updatedMessages = [...s.messages, message];
            const title = deriveTitle(updatedMessages);
            return { ...s, messages: updatedMessages, title, updatedAt: Date.now() };
          });
          return { sessions };
        });
      },

      setMessages: (messages) => {
        set((state) => {
          const activeId = state.activeSessionId;
          if (!activeId) return state;
          const sessions = state.sessions.map((s) => {
            if (s.id !== activeId) return s;
            const title = deriveTitle(messages);
            return { ...s, messages, title, updatedAt: Date.now() };
          });
          return { sessions };
        });
      },

      getActiveSession: () => {
        const state = get();
        return state.sessions.find((s) => s.id === state.activeSessionId);
      },

      migrateFromLegacy: () => {
        if (get().migrated) return;
        try {
          const raw = localStorage.getItem(LEGACY_KEY);
          if (raw) {
            const legacyMessages = (JSON.parse(raw) as Message[]).filter(
              (m: Message) => m.id !== 0
            );
            if (legacyMessages.length > 0) {
              const session: ChatSession = {
                id: generateId(),
                title: deriveTitle(legacyMessages),
                messages: legacyMessages,
                createdAt: Date.now(),
                updatedAt: Date.now(),
              };
              set((state) => {
                const hasSessions = state.sessions.length > 0;
                return {
                  sessions: hasSessions ? state.sessions : [session],
                  activeSessionId: hasSessions ? state.activeSessionId : session.id,
                  migrated: true,
                };
              });
              localStorage.removeItem(LEGACY_KEY);
              return;
            }
          }
        } catch {
          // ignore
        }
        set({ migrated: true });
      },
    }),
    {
      name: 'hellas-chat-sessions',
    }
  )
);
