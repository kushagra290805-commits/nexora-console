import type { Session, SessionListResponse } from '../types/session';
import { mockSessionProvider } from '../mocks/sessions';
// import { sessionService } from '../services/sessionService'; // For future use

const USE_MOCKS = true;

export const sessionRepository = {
  getSessions: async (): Promise<SessionListResponse> => {
    if (USE_MOCKS) return mockSessionProvider.getSessions();
    throw new Error('Not implemented');
  },
  createSession: async (projectId: string, name: string): Promise<Session> => {
    if (USE_MOCKS) return mockSessionProvider.createSession(projectId, name);
    throw new Error('Not implemented');
  },
  updateSession: async (id: string, updates: Partial<Session>): Promise<Session> => {
    if (USE_MOCKS) return mockSessionProvider.updateSession(id, updates);
    throw new Error('Not implemented');
  },
  deleteSession: async (id: string): Promise<void> => {
    if (USE_MOCKS) return mockSessionProvider.deleteSession(id);
    throw new Error('Not implemented');
  }
};
