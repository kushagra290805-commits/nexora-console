import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { apiClient as api } from '../../../api/client';
import { useWebSocketStore } from '../../../stores/webSocketStore';

export interface RuntimeEvent {
  id: number;
  runtime_type: string;
  event_type: string;
  message: string;
  timestamp: string;
  metadata?: { generation_id?: string; correlation_id?: string; stage?: string; simulated?: boolean; business_commit_confirmed?: boolean } | null;
}

// A tail view, not an unlimited timeline. Re-read the entire window on reconnect:
// no high-water lower bound may exclude an older-ID transaction committed later.
export const RUNTIME_HISTORY_LIMITS = { pageSize: 500, pages: 4, events: 2000, requests: 5, timeoutMs: 10000 } as const;
export interface RuntimeHistoryStatus {
  sessionId: string;
  phase: 'loading' | 'ready' | 'error';
  limited: boolean;
  message: string;
}
type Scope = { sessionId: string };
type HistoryState = { scope: Scope; events: RuntimeEvent[]; status: RuntimeHistoryStatus };
const validId = (id: unknown): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0;

export const useRuntimeEvents = (sessionId: string, onHistoryStatus?: (status: RuntimeHistoryStatus) => void) => {
  const scope = useMemo<Scope>(() => ({ sessionId }), [sessionId]);
  const initialStatus: RuntimeHistoryStatus = { sessionId, phase: 'loading', limited: false, message: 'Reading recent event history…' };
  const [state, setState] = useState<HistoryState>({ scope, events: [], status: initialStatus });
  const currentScope = useRef<Scope | null>(null);
  const activeRound = useRef<AbortController | null>(null);
  const initialized = useRef<Scope | null>(null);
  const recentEvents = useWebSocketStore(store => store.recentEvents);
  const connected = useWebSocketStore(store => store.connected);

  useLayoutEffect(() => {
    currentScope.current = scope;
    return () => {
      currentScope.current = null;
      activeRound.current?.abort();
      activeRound.current = null;
    };
  }, [scope]);

  useEffect(() => {
    if (state.scope === scope) onHistoryStatus?.(state.status);
  }, [state.status, state.scope, scope, onHistoryStatus]);

  useEffect(() => {
    if (!connected && initialized.current === scope) return;
    const controller = new AbortController();
    activeRound.current = controller;
    const current = () => currentScope.current === scope && activeRound.current === controller && !controller.signal.aborted;
    const update = (transform: (previous: HistoryState) => HistoryState) => {
      if (!current()) return;
      setState(previous => {
        if (!current()) return previous;
        const owned = previous.scope === scope ? previous : { scope, events: [], status: initialStatus };
        return transform(owned);
      });
    };
    update(previous => ({ ...previous, status: { ...previous.status, phase: 'loading', message: 'Reading recent event history…' } }));

    const fetchHistory = async () => {
      let before: number | undefined;
      let requests = 0;
      let retried = false;
      try {
        for (let page = 0; page < RUNTIME_HISTORY_LIMITS.pages; page++) {
          let data;
          // One retry for the entire chain, at the same cursor. Already merged
          // pages/live events survive failure; reconnect starts a fresh tail scan.
          for (;;) {
            if (!current()) return;
            if (++requests > RUNTIME_HISTORY_LIMITS.requests) throw new Error('request_budget');
            try {
              const response = await api.get(`/sessions/${sessionId}/events`, {
                params: { since_id: 0, limit: RUNTIME_HISTORY_LIMITS.pageSize, order: 'desc', ...(before === undefined ? {} : { before_id: before }) },
                signal: controller.signal, timeout: RUNTIME_HISTORY_LIMITS.timeoutMs,
                headers: { 'X-Suppress-Toast': 'true' },
              });
              if (!current()) return;
              data = response.data;
              break;
            } catch (error) {
              if (!current()) return;
              const status = (error as { response?: { status?: number } })?.response?.status;
              if (retried || (status !== undefined && status !== 408 && status !== 429 && status < 500)) throw error;
              retried = true;
            }
          }
          const pagination = data?.pagination;
          if (!Array.isArray(data?.events) || data.events.length > RUNTIME_HISTORY_LIMITS.pageSize ||
              pagination?.order !== 'desc' || typeof pagination.has_more !== 'boolean') throw new Error('pagination_contract');
          const rows: RuntimeEvent[] = data.events;
          if (rows.some(row => !row || !validId(row.id))) throw new Error('invalid_event_id');
          const eligible = rows.filter(row => before === undefined || row.id < before);
          const next = eligible.length ? Math.min(...eligible.map(row => row.id)) : undefined;
          if ((rows.length && !eligible.length) || (pagination.has_more &&
              (next === undefined || pagination.next_before_id !== next || (before !== undefined && next >= before)))) throw new Error('cursor_stalled');
          update(previous => {
            const byId = new Map(previous.events.map(event => [event.id, event]));
            for (const event of eligible) byId.set(event.id, event);
            const combined = [...byId.values()].sort((a, b) => a.id - b.id);
            return { ...previous, events: combined.slice(-RUNTIME_HISTORY_LIMITS.events),
              status: { ...previous.status, limited: previous.status.limited || combined.length > RUNTIME_HISTORY_LIMITS.events } };
          });
          const bounded = pagination.has_more && page + 1 === RUNTIME_HISTORY_LIMITS.pages;
          if (!pagination.has_more || bounded) {
            initialized.current = scope;
            update(previous => ({ ...previous, status: { sessionId, phase: 'ready', limited: previous.status.limited || bounded,
              message: previous.status.limited || bounded
                ? 'Event history is limited to the newest 2,000 retained events (at most four pages per reconciliation). Older history is not loaded.'
                : 'Recent event history reconciled. At most 2,000 events are retained.' } }));
            return;
          }
          before = next;
        }
      } catch {
        if (!current()) return;
        initialized.current = scope;
        update(previous => ({ ...previous, status: { ...previous.status, phase: 'error',
          message: 'Event history reconciliation is incomplete. Available events are retained; reconnect or reopen to retry. The server must support descending event pagination.' } }));
      }
    };
    void fetchHistory();
    return () => {
      controller.abort();
      if (activeRound.current === controller) activeRound.current = null;
    };
    // initialStatus is used only when this session scope has no state yet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, sessionId, connected]);

  useEffect(() => {
    const mapped: RuntimeEvent[] = recentEvents.filter(event => event.type === 'RUNTIME_EVENT')
      .filter(event => String(event.payload.sessionId) === sessionId && validId(event.payload.id))
      .map(event => {
        const payload = event.payload;
        return { id: payload.id as number, runtime_type: String(payload.runtimeType || ''),
          event_type: String(payload.eventType || ''), message: String(payload.message || ''),
          timestamp: String(payload.createdAt || new Date(event.timestamp).toISOString()),
          metadata: (payload.metadata || null) as RuntimeEvent['metadata'] };
      });
    if (!mapped.length || currentScope.current !== scope) return;
    setState(previous => {
      if (currentScope.current !== scope) return previous;
      const owned = previous.scope === scope ? previous : { scope, events: [], status: initialStatus };
      const byId = new Map(owned.events.map(event => [event.id, event]));
      for (const event of mapped) if (!byId.has(event.id)) byId.set(event.id, event);
      const combined = [...byId.values()].sort((a, b) => a.id - b.id);
      const limited = owned.status.limited || combined.length > RUNTIME_HISTORY_LIMITS.events;
      return { scope, events: combined.slice(-RUNTIME_HISTORY_LIMITS.events), status: { ...owned.status, limited,
        message: limited && owned.status.phase === 'ready' ? 'Event history is limited to the newest 2,000 retained events. Older history is not loaded.' : owned.status.message } };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recentEvents, scope, sessionId]);

  // Render gating also covers navigation before passive effect cleanup.
  return state.scope === scope ? state.events : [];
};
