import { create } from 'zustand';

interface UiState {
  sidebarOpen: boolean;
  activeSidebarItem: string;
  toggleSidebar: () => void;
  setActiveSidebarItem: (item: string) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: true,
  activeSidebarItem: 'dashboard',
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setActiveSidebarItem: (item) => set({ activeSidebarItem: item }),
}));
