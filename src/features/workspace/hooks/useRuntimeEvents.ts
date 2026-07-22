import { useState, useEffect } from 'react';
import { apiClient as api } from '../../../api/client';

export interface RuntimeEvent {
  id: number;
  runtime_type: string;
  event_type: string;
  message: string;
  timestamp: string;
}

export const useRuntimeEvents = (sessionId: string) => {
  const [events, setEvents] = useState<RuntimeEvent[]>([]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    let lastEventId = 0;

    const fetchEvents = async () => {
      try {
        const response = await api.get(`/sessions/${sessionId}/events`, {
          params: { since_id: lastEventId }
        });
        
        if (response.data && response.data.events && response.data.events.length > 0) {
          const newEvents = response.data.events;
          setEvents(prev => [...prev, ...newEvents]);
          lastEventId = newEvents[newEvents.length - 1].id;
        }
      } catch (err) {
        // Silently ignore polling errors
      }
    };

    fetchEvents();
    interval = setInterval(fetchEvents, 2000);
    
    return () => clearInterval(interval);
  }, [sessionId]);

  return events;
};
