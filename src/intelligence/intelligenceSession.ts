export type IntelligenceSessionState = 'Idle' | 'Analyzing' | 'Completed' | 'Failed';

export class IntelligenceSession {
  public id: string;
  public state: IntelligenceSessionState = 'Idle';
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];

  constructor(public workspaceId: string) {
    this.id = `intel-${workspaceId}-${Date.now()}`;
  }

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
