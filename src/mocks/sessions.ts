import type { Session, SessionListResponse } from '../types/session';

export let MOCK_SESSIONS: Session[] = [
  {
    id: 'sess-001',
    name: 'Initial Setup',
    projectId: 'proj-001',
    startedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    lastActivity: new Date(Date.now() - 3600000 * 1).toISOString(),
    status: 'running',
    runtimeState: 'running',
    runtimeHealth: 'healthy',
  },
  {
    id: 'sess-002',
    name: 'Feature Branch - Auth',
    projectId: 'proj-002',
    startedAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    status: 'cancelled',
    runtimeState: 'stopped',
    runtimeHealth: 'unknown',
  },
];

export const mockSessionProvider = {
  getSessions: async (): Promise<SessionListResponse> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ data: [...MOCK_SESSIONS], total: MOCK_SESSIONS.length });
      }, 500);
    });
  },

  createSession: async (projectId: string, name: string): Promise<Session> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const newSession: Session = {
          id: `sess-${Math.floor(Math.random() * 10000)}`,
          name,
          projectId,
          startedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          lastActivity: new Date().toISOString(),
          status: 'running',
          runtimeState: 'running',
          runtimeHealth: 'healthy',
        };
        MOCK_SESSIONS = [newSession, ...MOCK_SESSIONS];
        resolve(newSession);
      }, 500);
    });
  },

  updateSession: async (id: string, updates: Partial<Session>): Promise<Session> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const idx = MOCK_SESSIONS.findIndex(s => s.id === id);
        if (idx === -1) return reject(new Error('Session not found'));
        MOCK_SESSIONS[idx] = { ...MOCK_SESSIONS[idx], ...updates, updatedAt: new Date().toISOString() };
        resolve(MOCK_SESSIONS[idx]);
      }, 500);
    });
  },

  deleteSession: async (id: string): Promise<void> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        MOCK_SESSIONS = MOCK_SESSIONS.filter(s => s.id !== id);
        resolve();
      }, 500);
    });
  }
};
