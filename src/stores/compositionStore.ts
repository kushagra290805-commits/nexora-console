import { create } from 'zustand';
import type { CompositionResponse } from '../composition/compositionResponse';

interface CompositionStoreState {
  activeCompositionId: string | null;
  history: Map<string, CompositionResponse>;
  failures: Map<string, string>;

  setActiveComposition: (id: string | null) => void;
  completeComposition: (id: string, response: CompositionResponse) => void;
  failComposition: (id: string, error: string) => void;
}

export const useCompositionStore = create<CompositionStoreState>((set) => ({
  activeCompositionId: null,
  history: new Map(),
  failures: new Map(),

  setActiveComposition: (id) => set({ activeCompositionId: id }),

  completeComposition: (id, response) => set((state) => {
    const newHistory = new Map(state.history);
    newHistory.set(id, response);
    return { activeCompositionId: null, history: newHistory };
  }),

  failComposition: (id, error) => set((state) => {
    const newFailures = new Map(state.failures);
    newFailures.set(id, error);
    return { activeCompositionId: null, failures: newFailures };
  })
}));
