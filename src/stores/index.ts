import { create } from 'zustand';

export const useProjectStore = create((set) => ({
  activeProjectId: null,
  setActiveProject: (id: string | null) => set({ activeProjectId: id }),
}));

export const useSessionStore = create((set) => ({
  activeSessionId: null,
  setActiveSession: (id: string | null) => set({ activeSessionId: id }),
}));

export const useTemplateStore = create((set) => ({
  selectedTemplateId: null,
  setSelectedTemplate: (id: string | null) => set({ selectedTemplateId: id }),
}));

export const useRuntimeStore = create((set) => ({
  status: 'offline',
  setStatus: (status: string) => set({ status }),
}));

export const useNotificationStore = create((set) => ({
  notifications: [],
  addNotification: (n: any) => set((state: any) => ({ notifications: [...state.notifications, n] })),
}));

export const useAIStore = create((set) => ({
  isGenerating: false,
  setGenerating: (val: boolean) => set({ isGenerating: val }),
}));

export const useSettingsStore = create((set) => ({
  theme: 'system',
  setTheme: (theme: string) => set({ theme }),
}));

export const useWorkspaceStore = create((set) => ({
  isOpen: false,
  setIsOpen: (val: boolean) => set({ isOpen: val }),
}));

export const useGitStore = create((set) => ({
  branch: 'main',
  setBranch: (branch: string) => set({ branch }),
}));
