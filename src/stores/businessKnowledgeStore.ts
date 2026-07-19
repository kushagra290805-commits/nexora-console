import { create } from 'zustand';
import type { BusinessKnowledgeResponse } from '../businessKnowledge/businessKnowledgeResponse';

interface BusinessKnowledgeStoreState {
  activeSessionId: string | null;
  history: Map<string, BusinessKnowledgeResponse>;
  failures: Map<string, string>;

  setActiveSession: (id: string | null) => void;
  completeSession: (id: string, response: BusinessKnowledgeResponse) => void;
  failSession: (id: string, error: string) => void;
}

export const useBusinessKnowledgeStore = create<BusinessKnowledgeStoreState>((set) => ({
  activeSessionId: null,
  history: new Map(),
  failures: new Map(),

  setActiveSession: (id) => set({ activeSessionId: id }),

  completeSession: (id, response) => set((state) => {
    const newHistory = new Map(state.history);
    newHistory.set(id, response);
    return { activeSessionId: null, history: newHistory };
  }),

  failSession: (id, error) => set((state) => {
    const newFailures = new Map(state.failures);
    newFailures.set(id, error);
    return { activeSessionId: null, failures: newFailures };
  })
}));
