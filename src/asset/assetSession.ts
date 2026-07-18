export type AssetSessionState = 'Idle' | 'Planning' | 'Completed' | 'Failed';

export class AssetSession {
  public id: string;
  public state: AssetSessionState = 'Idle';
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];

  constructor(public workspaceId: string) {
    this.id = `asset-${workspaceId}-${Date.now()}`;
  }

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
