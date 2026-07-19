export type CollaborationSessionState = 'Active' | 'Completed' | 'Failed';

export class CollaborationSession {
  public id: string;
  public state: CollaborationSessionState = 'Active';
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];

  constructor(public workspaceId: string) {
    this.id = `collab-${workspaceId}-${Date.now()}`;
  }

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
