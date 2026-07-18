import { create } from 'zustand';
import type { BrandSession } from '../brand/brandSession';
import type { BrandRequest } from '../brand/brandRequest';
import type { BrandResponse } from '../brand/brandResponse';

export interface BrandHistoryEntry {
  request: BrandRequest;
  response: BrandResponse;
  timestamp: number;
}

interface BrandStoreState {
  activeBrand: BrandSession | null;
  history: BrandHistoryEntry[];

  setActiveBrand: (session: BrandSession | null) => void;
  addHistory: (entry: BrandHistoryEntry) => void;
}

export const useBrandStore = create<BrandStoreState>((set) => ({
  activeBrand: null,
  history: [],

  setActiveBrand: (session) => set({ activeBrand: session }),
  
  addHistory: (entry) => set((state) => ({
    history: [entry, ...state.history]
  }))
}));
