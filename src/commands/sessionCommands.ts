import { sessionRepository } from '../repositories/sessionRepository';
import { useSessionStore } from '../stores/sessionStore';
import { emitSessionCreated, emitSessionRenamed, emitSessionArchived, emitSessionDeleted, emitSessionRestored } from '../events/workspaceEvents';
import { queryClient } from '../api/queryClient';
import { QUERY_KEYS } from '../constants/queryKeys';

export const sessionCommands = {
  createSession: async (projectId: string, name: string) => {
    const session = await sessionRepository.createSession(projectId, name);
    useSessionStore.getState().setSelectedSession(session.id);
    emitSessionCreated({ session });
    await queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] });
    return session;
  },

  renameSession: async (id: string, name: string) => {
    const session = await sessionRepository.updateSession(id, { name });
    emitSessionRenamed({ session });
    await queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] });
    return session;
  },

  archiveSession: async (id: string) => {
    const session = await sessionRepository.updateSession(id, { status: 'archived' });
    emitSessionArchived({ sessionId: id });
    if (useSessionStore.getState().selectedSessionId === id) {
      useSessionStore.getState().setSelectedSession(null);
    }
    await queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] });
    return session;
  },
  
  restoreSession: async (id: string) => {
    const session = await sessionRepository.updateSession(id, { status: 'active' });
    emitSessionRestored({ sessionId: session.id });
    await queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] });
    return session;
  },

  deleteSession: async (id: string) => {
    await sessionRepository.deleteSession(id);
    emitSessionDeleted({ sessionId: id });
    if (useSessionStore.getState().selectedSessionId === id) {
      useSessionStore.getState().setSelectedSession(null);
    }
    await queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] });
  },
  
  selectSession: (id: string | null) => {
    useSessionStore.getState().setSelectedSession(id);
  }
};
