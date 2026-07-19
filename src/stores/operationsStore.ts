import { create } from 'zustand';
import type { WorkspaceEvent } from '../events/workspaceEvents';

interface OperationsStoreState {
  activeSessionId: string | null;
  history: Map<string, any>;
  failures: Map<string, string>;
  caughtEvents: WorkspaceEvent[];
  retryQueue: any[];

  setActiveSession: (id: string | null) => void;
  completeSession: (id: string, response: any) => void;
  failSession: (id: string, error: string) => void;
  logCaughtEvent: (event: WorkspaceEvent) => void;
  queueRetry: (action: any) => void;
}

export const useOperationsStore = create<OperationsStoreState>((set, _get) => ({
  activeSessionId: null,
  history: new Map(),
  failures: new Map(),
  caughtEvents: [],
  retryQueue: [],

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
  }),

  logCaughtEvent: (event) => set((state) => ({ caughtEvents: [...state.caughtEvents, event] })),

  queueRetry: (action) => set((state) => ({ retryQueue: [...state.retryQueue, action] }))
}));
