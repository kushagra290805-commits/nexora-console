import { create } from 'zustand';

interface SessionState {
  selectedSessionId: string | null;
  setSelectedSession: (id: string | null) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  selectedSessionId: null,
  setSelectedSession: (id) => set({ selectedSessionId: id }),
}));
