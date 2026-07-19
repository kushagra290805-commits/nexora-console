import { create } from 'zustand';

interface LiveEvent {
  type: string;
  payload: Record<string, unknown>;
  timestamp: number;
}

interface SystemHealth {
  odooConnected: boolean;
  activeConnections: number;
  runningJobs: number;
  tokenUsage?: {
    totalTokens: number;
    estimatedCostUsd: number;
  };
}

interface WebSocketStore {
  connected: boolean;
  reconnecting: boolean;
  recentEvents: LiveEvent[];
  systemHealth: SystemHealth | null;
  ws: WebSocket | null;

  connect: () => void;
  disconnect: () => void;
  send: (message: Record<string, unknown>) => void;
  clearEvents: () => void;
}

const WS_URL = `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws/events`;
const MAX_EVENTS = 50;
const RECONNECT_DELAY = 3000;

export const useWebSocketStore = create<WebSocketStore>((set, get) => {
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let mounted = true;

  const scheduleReconnect = () => {
    if (!mounted) return;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(() => {
      if (mounted) get().connect();
    }, RECONNECT_DELAY);
  };

  return {
    connected: false,
    reconnecting: false,
    recentEvents: [],
    systemHealth: null,
    ws: null,

    connect: () => {
      const existing = get().ws;
      if (existing && (existing.readyState === WebSocket.CONNECTING || existing.readyState === WebSocket.OPEN)) {
        return; // Already connecting/connected
      }

      set({ reconnecting: true });

      const ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        set({ connected: true, reconnecting: false, ws });
        if (reconnectTimer) clearTimeout(reconnectTimer);
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          const liveEvent: LiveEvent = {
            type: message.type,
            payload: message.payload || {},
            timestamp: Date.now(),
          };

          set((state) => ({
            recentEvents: [liveEvent, ...state.recentEvents].slice(0, MAX_EVENTS),
          }));

          // Handle specific event types
          if (message.type === 'SYSTEM_HEALTH') {
            set({ systemHealth: message.payload as SystemHealth });
          }
        } catch {
          // Ignore parse errors
        }
      };

      ws.onerror = () => {
        // handled by onclose
      };

      ws.onclose = () => {
        set({ connected: false, ws: null });
        scheduleReconnect();
      };

      set({ ws });
    },

    disconnect: () => {
      mounted = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      const { ws } = get();
      if (ws) {
        ws.close();
      }
      set({ connected: false, reconnecting: false, ws: null });
    },

    send: (message) => {
      const { ws, connected } = get();
      if (ws && connected) {
        ws.send(JSON.stringify(message));
      }
    },

    clearEvents: () => set({ recentEvents: [] }),
  };
});
