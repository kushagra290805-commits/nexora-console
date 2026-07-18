import { create } from 'zustand';
import type { IDESession } from '../ide/ideSession';

interface IDEStoreState {
  activeSession: IDESession | null;
  openFiles: string[];
  diagnostics: Record<string, string[]>;

  setActiveSession: (session: IDESession | null) => void;
  clearActiveSession: () => void;
  setOpenFiles: (files: string[]) => void;
  setDiagnostics: (file: string, messages: string[]) => void;
}

export const useIDEStore = create<IDEStoreState>((set) => ({
  activeSession: null,
  openFiles: [],
  diagnostics: {},

  setActiveSession: (session) => set({ activeSession: session }),
  
  clearActiveSession: () => set({ activeSession: null, openFiles: [], diagnostics: {} }),
  
  setOpenFiles: (files) => set({ openFiles: files }),
  
  setDiagnostics: (file, messages) => set((state) => ({
    diagnostics: { ...state.diagnostics, [file]: messages }
  }))
}));
