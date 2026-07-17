import { apiClient } from '../api/client';
import type { Session, SessionListResponse } from '../types/session';
import type { GenericResponse } from '../types/auth';

export const sessionService = {
  getSessions: (): Promise<GenericResponse<SessionListResponse>> =>
    apiClient.post('/api/v1/sessions/list').then((r) => r.data),
    
  createSession: (projectId: string, name: string): Promise<GenericResponse<Session>> =>
    apiClient.post('/api/v1/sessions/create', { projectId, name }).then((r) => r.data),
    
  updateSession: (id: string, updates: Partial<Session>): Promise<GenericResponse<Session>> =>
    apiClient.post('/api/v1/sessions/update', { id, updates }).then((r) => r.data),
    
  deleteSession: (id: string): Promise<GenericResponse<void>> =>
    apiClient.post('/api/v1/sessions/delete', { id }).then((r) => r.data),
};
