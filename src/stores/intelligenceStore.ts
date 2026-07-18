import { create } from 'zustand';
import type { IntelligenceSession } from '../intelligence/intelligenceSession';
import type { IntelligenceRequest } from '../intelligence/intelligenceRequest';
import type { IntelligenceResponse } from '../intelligence/intelligenceResponse';

export interface IntelligenceHistoryEntry {
  request: IntelligenceRequest;
  response: IntelligenceResponse;
  timestamp: number;
}

interface IntelligenceStoreState {
  activeSession: IntelligenceSession | null;
  history: IntelligenceHistoryEntry[];

  setActiveSession: (session: IntelligenceSession | null) => void;
  addHistory: (entry: IntelligenceHistoryEntry) => void;
}

export const useIntelligenceStore = create<IntelligenceStoreState>((set) => ({
  activeSession: null,
  history: [],

  setActiveSession: (session) => set({ activeSession: session }),
  
  addHistory: (entry) => set((state) => ({
    history: [entry, ...state.history]
  }))
}));
