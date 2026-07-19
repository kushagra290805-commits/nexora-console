export class NotificationEngine {
  public notify(type: string, payload: any) {
    // Mock notification dispatch (e.g., email, SMS, slack)
    console.log(`[NotificationEngine] Dispatched ${type}:`, payload);
  }
}

export const notificationEngine = new NotificationEngine();
