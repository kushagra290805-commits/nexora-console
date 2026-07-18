export type IDESessionState = 'Disconnected' | 'Connecting' | 'Connected' | 'Synchronizing' | 'Failed';

export class IDESession {
  public id: string;
  public state: IDESessionState = 'Disconnected';
  public connectedAt: number | null = null;
  public lastSyncAt: number | null = null;
  public logs: string[] = [];

  constructor(public providerId: string, public workspaceId: string) {
    this.id = `ide-${providerId}-${workspaceId}-${Date.now()}`;
  }

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
