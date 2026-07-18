import { create } from 'zustand';
import type { RepositoryStatus } from '../versionControl/versionControlResult';
import type { CommitMetadata } from '../versionControl/models/commitMetadata';

interface VersionControlState {
  status: RepositoryStatus | null;
  commitHistory: CommitMetadata[];
  activeOperation: string | null;
  
  setStatus: (status: RepositoryStatus) => void;
  setCommitHistory: (history: CommitMetadata[]) => void;
  setActiveOperation: (operation: string | null) => void;
  clear: () => void;
}

export const useVersionControlStore = create<VersionControlState>((set) => ({
  status: null,
  commitHistory: [],
  activeOperation: null,

  setStatus: (status) => set({ status }),
  setCommitHistory: (history) => set({ commitHistory: history }),
  setActiveOperation: (activeOperation) => set({ activeOperation }),
  clear: () => set({ status: null, commitHistory: [], activeOperation: null })
}));
