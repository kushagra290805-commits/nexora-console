type EventHandler<T = unknown> = (payload: T) => void;

class EventBus {
  private listeners: Map<string, EventHandler[]> = new Map();

  on<T>(event: string, callback: EventHandler<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback as EventHandler);

    return () => this.off(event, callback as EventHandler);
  }

  off<T>(event: string, callback: EventHandler<T>): void {
    if (!this.listeners.has(event)) return;
    this.listeners.set(
      event,
      this.listeners.get(event)!.filter((cb) => cb !== callback)
    );
  }

  emit<T>(event: string, payload?: T): void {
    if (!this.listeners.has(event)) return;
    this.listeners.get(event)!.forEach((callback) => callback(payload));
  }
}

export const eventBus = new EventBus();
