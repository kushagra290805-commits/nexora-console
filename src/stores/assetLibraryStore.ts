import { create } from 'zustand';
import type { AssetSession } from '../asset/assetSession';
import type { PlannedAsset } from '../asset/assetPlanner';
import { regenerationRules } from '../asset/regenerationRules';

interface AssetLibraryStoreState {
  activeSession: AssetSession | null;
  library: PlannedAsset[];

  setActiveSession: (session: AssetSession | null) => void;
  addPlannedAssets: (assets: PlannedAsset[]) => void;
  approveAsset: (id: string) => void;
  markForRegeneration: (filterType?: string) => void;
}

export const useAssetLibraryStore = create<AssetLibraryStoreState>((set) => ({
  activeSession: null,
  library: [],

  setActiveSession: (session) => set({ activeSession: session }),
  
  addPlannedAssets: (assets) => set((state) => ({
    library: [...state.library, ...assets]
  })),

  approveAsset: (id) => set((state) => ({
    library: state.library.map(a => a.id === id ? { ...a, status: 'Approved' } : a)
  })),

  markForRegeneration: (filterType) => set((state) => ({
    library: regenerationRules.markForRegeneration(state.library, filterType)
  }))
}));
