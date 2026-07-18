import { create } from 'zustand';
import type { RuntimeSession } from '../runtime/runtimeSession';
import type { RuntimeState, HealthStatus } from '../runtime/runtimeResult';

interface RuntimeStoreState {
  sessions: Record<string, RuntimeSession>;
  
  addSession: (session: RuntimeSession) => void;
  removeSession: (sessionId: string) => void;
  updateSessionState: (sessionId: string, state: RuntimeState) => void;
  updateHealth: (sessionId: string, health: HealthStatus) => void;
}

export const useRuntimeStore = create<RuntimeStoreState>((set) => ({
  sessions: {},

  addSession: (session) => set((state) => ({
    sessions: { ...state.sessions, [session.id]: session }
  })),
  
  removeSession: (sessionId) => set((state) => {
    const newSessions = { ...state.sessions };
    delete newSessions[sessionId];
    return { sessions: newSessions };
  }),
  
  updateSessionState: (sessionId, runtimeState) => set((state) => {
    const session = state.sessions[sessionId];
    if (!session) return state;
    session.state = runtimeState;
    return { sessions: { ...state.sessions, [sessionId]: session } };
  }),

  updateHealth: (sessionId, health) => set((state) => {
    const session = state.sessions[sessionId];
    if (!session) return state;
    session.healthStatus = health;
    return { sessions: { ...state.sessions, [sessionId]: session } };
  })
}));
