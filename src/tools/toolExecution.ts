import type { ToolRequest } from './toolRequest';

export type ToolExecutionState = 'Queued' | 'Running' | 'Completed' | 'Failed' | 'Cancelled';

export class ToolExecution {
  public state: ToolExecutionState = 'Queued';
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];

  constructor(public request: ToolRequest) {}

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
