export class ActivityTimeline {
  private events: any[] = [];

  public logEvent(event: any) {
    this.events.push({
      ...event,
      timestamp: event.timestamp || new Date().toISOString()
    });
  }

  public getTimeline(_projectId: string): any[] {
    // In a real app, filter by projectId
    return [...this.events].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }
}

export const activityTimeline = new ActivityTimeline();
