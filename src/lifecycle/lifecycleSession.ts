export type LifecycleSessionState = 'Active' | 'Completed' | 'Failed';

export class LifecycleSession {
  public id: string;
  public state: LifecycleSessionState = 'Active';
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];

  constructor(public projectId: string) {
    this.id = `lifecycle-${projectId}-${Date.now()}`;
  }

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
