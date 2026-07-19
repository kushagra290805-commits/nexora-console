import { create } from 'zustand';

interface UiState {
  sidebarOpen: boolean;
  activeSidebarItem: string;
  commandPaletteOpen: boolean;
  toggleSidebar: () => void;
  setActiveSidebarItem: (item: string) => void;
  setCommandPaletteOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: true,
  activeSidebarItem: 'dashboard',
  commandPaletteOpen: false,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setActiveSidebarItem: (item) => set({ activeSidebarItem: item }),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
}));
