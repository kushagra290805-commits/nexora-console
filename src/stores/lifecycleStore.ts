import { create } from 'zustand';
import type { LifecycleResponse } from '../lifecycle/lifecycleResponse';
import type { ProjectState } from '../lifecycle/projectStateEngine';
import type { Milestone } from '../lifecycle/milestoneEngine';
import type { Deadline } from '../lifecycle/deadlineEngine';

interface LifecycleStoreState {
  activeSessionId: string | null;
  history: Map<string, LifecycleResponse>;
  failures: Map<string, string>;

  projectStates: Map<string, ProjectState>;
  projectMilestones: Map<string, Milestone[]>;
  projectDeadlines: Map<string, Deadline[]>;

  setActiveSession: (id: string | null) => void;
  completeSession: (id: string, response: LifecycleResponse) => void;
  failSession: (id: string, error: string) => void;

  updateProjectState: (projectId: string, state: ProjectState) => void;
  getProjectState: (projectId: string) => ProjectState | undefined;
  
  updateMilestones: (projectId: string, milestones: Milestone[]) => void;
  getMilestones: (projectId: string) => Milestone[];
  
  updateDeadlines: (projectId: string, deadlines: Deadline[]) => void;
  getDeadlines: (projectId: string) => Deadline[];
}

export const useLifecycleStore = create<LifecycleStoreState>((set, get) => ({
  activeSessionId: null,
  history: new Map(),
  failures: new Map(),

  projectStates: new Map(),
  projectMilestones: new Map(),
  projectDeadlines: new Map(),

  setActiveSession: (id) => set({ activeSessionId: id }),

  completeSession: (id, response) => set((state) => {
    const newHistory = new Map(state.history);
    newHistory.set(id, response);
    return { activeSessionId: null, history: newHistory };
  }),

  failSession: (id, error) => set((state) => {
    const newFailures = new Map(state.failures);
    newFailures.set(id, error);
    return { activeSessionId: null, failures: newFailures };
  }),

  updateProjectState: (projectId, projectState) => set((state) => {
    const newStates = new Map(state.projectStates);
    newStates.set(projectId, projectState);
    return { projectStates: newStates };
  }),
  
  getProjectState: (projectId) => get().projectStates.get(projectId),

  updateMilestones: (projectId, milestones) => set((state) => {
    const newMilestones = new Map(state.projectMilestones);
    newMilestones.set(projectId, milestones);
    return { projectMilestones: newMilestones };
  }),

  getMilestones: (projectId) => get().projectMilestones.get(projectId) || [],

  updateDeadlines: (projectId, deadlines) => set((state) => {
    const newDeadlines = new Map(state.projectDeadlines);
    newDeadlines.set(projectId, deadlines);
    return { projectDeadlines: newDeadlines };
  }),

  getDeadlines: (projectId) => get().projectDeadlines.get(projectId) || []
}));
