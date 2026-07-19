import { create } from 'zustand';
import type { InfrastructureResponse } from '../infrastructure/infrastructureResponse';

interface DeploymentStoreState {
  activePlanningSessionId: string | null;
  history: Map<string, InfrastructureResponse>;
  failures: Map<string, string>;

  setActivePlanning: (id: string | null) => void;
  completePlanning: (id: string, response: InfrastructureResponse) => void;
  failPlanning: (id: string, error: string) => void;
}

export const useDeploymentStore = create<DeploymentStoreState>((set) => ({
  activePlanningSessionId: null,
  history: new Map(),
  failures: new Map(),

  setActivePlanning: (id) => set({ activePlanningSessionId: id }),

  completePlanning: (id, response) => set((state) => {
    const newHistory = new Map(state.history);
    newHistory.set(id, response);
    return { activePlanningSessionId: null, history: newHistory };
  }),

  failPlanning: (id, error) => set((state) => {
    const newFailures = new Map(state.failures);
    newFailures.set(id, error);
    return { activePlanningSessionId: null, failures: newFailures };
  })
}));
