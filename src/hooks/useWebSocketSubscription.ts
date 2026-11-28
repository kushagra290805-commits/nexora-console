import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWebSocketStore } from '../stores/webSocketStore';
import { QUERY_KEYS } from '../constants/queryKeys';

export const useWebSocketSubscription = (type: 'SUBSCRIBE_SESSION' | 'SUBSCRIBE_PROJECT', id: number | undefined) => {
  const { connected, send } = useWebSocketStore();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!connected || !id) return;

    const scope = type === 'SUBSCRIBE_PROJECT' ? 'project' : 'session';
    send({ type: 'SUBSCRIBE', scope, id: Number(id) });

    // Reconciliation Hint: Invalidate relevant queries when the WebSocket reconnects
    // to fetch any state we might have missed while disconnected.
    if (type === 'SUBSCRIBE_SESSION') {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS, String(id)] });
      queryClient.invalidateQueries({ queryKey: ['ai:running'] });
      queryClient.invalidateQueries({ queryKey: ['ai:queue'] });
    } else if (type === 'SUBSCRIBE_PROJECT') {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PROJECTS, String(id)] });
      queryClient.invalidateQueries({ queryKey: ['clientEnvironments', String(id)] });
      queryClient.invalidateQueries({ queryKey: ['clientEnvironment'] });
    }

    return () => {
      // Best effort unsubscribe
      send({ type: 'UNSUBSCRIBE', scope, id: Number(id) });
    };
  }, [connected, id, send, type, queryClient]);
};
