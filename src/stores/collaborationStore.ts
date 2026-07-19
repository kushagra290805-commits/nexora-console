import { create } from 'zustand';
import type { CollaborationResponse } from '../collaboration/collaborationResponse';

interface CollaborationStoreState {
  activeSessionId: string | null;
  history: Map<string, CollaborationResponse>;
  failures: Map<string, string>;

  setActiveSession: (id: string | null) => void;
  completeSession: (id: string, response: CollaborationResponse) => void;
  failSession: (id: string, error: string) => void;
}

export const useCollaborationStore = create<CollaborationStoreState>((set) => ({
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
