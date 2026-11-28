import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWebSocketStore } from '../../stores/webSocketStore';
import { QUERY_KEYS } from '../../constants/queryKeys';

export const useEventInvalidation = () => {
  const queryClient = useQueryClient();
  const recentEvents = useWebSocketStore((state) => state.recentEvents);
  const lastProcessedRef = useRef<number>(0);

  useEffect(() => {
    if (recentEvents.length === 0) return;

    const latestEvent = recentEvents[0];
    
    // Deduplication check: only process events strictly newer than our cursor
    if (latestEvent.timestamp <= lastProcessedRef.current) {
      return;
    }
    lastProcessedRef.current = latestEvent.timestamp;

    const { type, payload } = latestEvent;

    // Validate payload is an object
    if (!payload || typeof payload !== 'object') {
      return;
    }

    try {
      switch (type) {
        case 'SESSION_CREATED':
        case 'SESSION_UPDATED':
        case 'SESSION_DELETED': {
          // payload should contain id
          const sessionId = (payload as any).id;
          if (sessionId) {
            queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] });
            queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS, String(sessionId)] });
          }
          break;
        }
        case 'SYSTEM_HEALTH': {
          // System health provides background AI ops metrics updates
          queryClient.invalidateQueries({ queryKey: ['ai:running'] });
          queryClient.invalidateQueries({ queryKey: ['ai:queue'] });
          queryClient.invalidateQueries({ queryKey: ['ai:tokens'] });
          break;
        }
        case 'ENVIRONMENT_UPDATED': {
          const projectId = (payload as any).id; // from scope: project
          const envId = (payload as any).envId;
          if (projectId) {
            queryClient.invalidateQueries({ queryKey: ['clientEnvironments', String(projectId)] });
          }
          if (envId) {
            queryClient.invalidateQueries({ queryKey: ['clientEnvironment', String(envId)] });
          }
          break;
        }
        case 'PROJECT_UPDATED': {
          const projectId = (payload as any).id;
          if (projectId) {
            queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PROJECTS] });
            queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PROJECTS, String(projectId)] });
          }
          break;
        }
        case 'RUNTIME_EVENT': {
          const sessionId = (payload as any).sessionId || (payload as any).id;
          if (sessionId) {
            // runtimeEvents query doesn't exist anymore, removed legacy invalidation
          }
          const runtimeType = (payload as any).runtimeType;
          if (runtimeType === 'environment') {
             const projectId = (payload as any).projectId;
             const envId = (payload as any).clientEnvironmentId;
             if (projectId) {
               queryClient.invalidateQueries({ queryKey: ['clientEnvironments', String(projectId)] });
             }
             if (envId) {
               queryClient.invalidateQueries({ queryKey: ['clientEnvironment', String(envId)] });
             }
          }
          if (runtimeType === 'ai') {
             queryClient.invalidateQueries({ queryKey: ['ai:running'] });
             queryClient.invalidateQueries({ queryKey: ['ai:queue'] });
             // 'aiJobs' is not a valid query key, removed legacy invalidation
          }
          break;
        }
        default:
          // Ignore unknown events
          break;
      }
    } catch (err) {
      console.warn('Failed to process event for invalidation:', err);
    }
  }, [recentEvents, queryClient]);
};
