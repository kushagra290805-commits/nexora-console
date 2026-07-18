import { create } from 'zustand';
import type { MediaResponse } from '../media/mediaResponse';

interface MediaStoreState {
  activeJobs: Set<string>;
  completedJobs: Map<string, MediaResponse>;
  failedJobs: Map<string, string>;
  totalEstimatedCostUsd: number;

  addActiveJob: (sessionId: string) => void;
  completeJob: (sessionId: string, response: MediaResponse) => void;
  failJob: (sessionId: string, error: string) => void;
  cancelJob: (sessionId: string) => void;
}

export const useMediaStore = create<MediaStoreState>((set) => ({
  activeJobs: new Set(),
  completedJobs: new Map(),
  failedJobs: new Map(),
  totalEstimatedCostUsd: 0,

  addActiveJob: (sessionId) => set((state) => {
    const newActive = new Set(state.activeJobs);
    newActive.add(sessionId);
    return { activeJobs: newActive };
  }),
  
  completeJob: (sessionId, response) => set((state) => {
    const newActive = new Set(state.activeJobs);
    newActive.delete(sessionId);
    
    const newCompleted = new Map(state.completedJobs);
    newCompleted.set(sessionId, response);

    return { 
      activeJobs: newActive, 
      completedJobs: newCompleted,
      totalEstimatedCostUsd: state.totalEstimatedCostUsd + (response.metadata.costEstimateUsd || 0)
    };
  }),

  failJob: (sessionId, error) => set((state) => {
    const newActive = new Set(state.activeJobs);
    newActive.delete(sessionId);
    
    const newFailed = new Map(state.failedJobs);
    newFailed.set(sessionId, error);

    return { activeJobs: newActive, failedJobs: newFailed };
  }),

  cancelJob: (sessionId) => set((state) => {
    const newActive = new Set(state.activeJobs);
    newActive.delete(sessionId);
    return { activeJobs: newActive };
  })
}));
