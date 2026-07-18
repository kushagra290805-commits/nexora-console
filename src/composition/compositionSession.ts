export type CompositionSessionState = 'Idle' | 'Composing' | 'Assembling' | 'Completed' | 'Failed';

export class CompositionSession {
  public id: string;
  public state: CompositionSessionState = 'Idle';
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];

  constructor(public workspaceId: string) {
    this.id = `composition-${workspaceId}-${Date.now()}`;
  }

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
