export type BrandSessionState = 'Idle' | 'Generating' | 'Completed' | 'Failed';

export class BrandSession {
  public id: string;
  public state: BrandSessionState = 'Idle';
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];

  constructor(public workspaceId: string) {
    this.id = `brand-${workspaceId}-${Date.now()}`;
  }

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
