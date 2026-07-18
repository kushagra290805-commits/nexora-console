import { create } from 'zustand';
import type { AISession, AISessionState } from '../ai/aiSession';
import type { TokenUsage, AIResponse } from '../ai/aiResult';
import type { AIRequest } from '../ai/aiRequest';

export interface HistoryEntry {
  request: AIRequest;
  response: AIResponse;
  timestamp: number;
}

interface AIStoreState {
  activeProvider: string;
  activeModel: string;
  activeSessions: Record<string, AISession>;
  tokenUsage: TokenUsage;
  responseHistory: HistoryEntry[];

  setActiveProvider: (provider: string) => void;
  setActiveModel: (modelId: string) => void;
  addSession: (session: AISession) => void;
  updateSessionState: (taskId: string, state: AISessionState) => void;
  recordUsage: (usage: TokenUsage) => void;
  addToHistory: (entry: { request: AIRequest; response: AIResponse }) => void;
}

export const useAIStore = create<AIStoreState>((set) => ({
  activeProvider: 'openrouter',
  activeModel: 'gpt-4o',
  activeSessions: {},
  tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0, estimatedCostUsd: 0 },
  responseHistory: [],

  setActiveProvider: (provider) => set({ activeProvider: provider }),
  setActiveModel: (model) => set({ activeModel: model }),
  
  addSession: (session) => set((state) => ({
    activeSessions: { ...state.activeSessions, [session.request.taskId]: session }
  })),

  updateSessionState: (taskId, sessionState) => set((state) => {
    const session = state.activeSessions[taskId];
    if (!session) return state;
    session.state = sessionState;
    return { activeSessions: { ...state.activeSessions, [taskId]: session } };
  }),

  recordUsage: (usage) => set((state) => ({
    tokenUsage: {
      promptTokens: state.tokenUsage.promptTokens + usage.promptTokens,
      completionTokens: state.tokenUsage.completionTokens + usage.completionTokens,
      totalTokens: state.tokenUsage.totalTokens + usage.totalTokens,
      estimatedCostUsd: (state.tokenUsage.estimatedCostUsd || 0) + (usage.estimatedCostUsd || 0)
    }
  })),

  addToHistory: (entry) => set((state) => ({
    responseHistory: [{ ...entry, timestamp: Date.now() }, ...state.responseHistory]
  }))
}));
