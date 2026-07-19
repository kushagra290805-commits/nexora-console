export type OperationsSessionState = 'Active' | 'Completed' | 'Failed';

export class OperationsSession {
  public id: string;
  public state: OperationsSessionState = 'Active';
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];

  constructor(public workspaceId: string) {
    this.id = `ops-${workspaceId}-${Date.now()}`;
  }

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
