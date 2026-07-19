export type InfrastructureSessionState = 'Idle' | 'Planning' | 'Packaging' | 'Completed' | 'Failed';

export class InfrastructureSession {
  public id: string;
  public state: InfrastructureSessionState = 'Idle';
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];

  constructor(public workspaceId: string) {
    this.id = `infra-${workspaceId}-${Date.now()}`;
  }

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
