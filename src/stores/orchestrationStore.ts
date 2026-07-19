import { create } from 'zustand';
import type { OrchestrationResponse } from '../orchestrator/orchestrationResponse';

interface OrchestrationStoreState {
  activeJobId: string | null;
  history: Map<string, OrchestrationResponse>;
  failures: Map<string, string>;

  setActiveJob: (id: string | null) => void;
  completeJob: (id: string, response: OrchestrationResponse) => void;
  failJob: (id: string, error: string) => void;
}

export const useOrchestrationStore = create<OrchestrationStoreState>((set) => ({
  activeJobId: null,
  history: new Map(),
  failures: new Map(),

  setActiveJob: (id) => set({ activeJobId: id }),

  completeJob: (id, response) => set((state) => {
    const newHistory = new Map(state.history);
    newHistory.set(id, response);
    return { activeJobId: null, history: newHistory };
  }),

  failJob: (id, error) => set((state) => {
    const newFailures = new Map(state.failures);
    newFailures.set(id, error);
    return { activeJobId: null, failures: newFailures };
  })
}));
