export type PipelineState = 'Pending' | 'Running' | 'Completed' | 'Failed' | 'Cancelled' | 'Skipped';

export class OrchestrationSession {
  public id: string;
  public state: PipelineState = 'Pending';
  public currentPhase: string | null = null;
  public completedPhases: string[] = [];
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];
  public sharedContext: Map<string, any> = new Map();

  constructor(public workspaceId: string) {
    this.id = `orch-${workspaceId}-${Date.now()}`;
  }

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
