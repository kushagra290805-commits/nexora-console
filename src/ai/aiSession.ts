import type { AIRequest } from './aiRequest';

export type AISessionState = 'Idle' | 'Planning' | 'Executing' | 'Streaming' | 'Completed' | 'Failed' | 'Cancelled';

export class AISession {
  public state: AISessionState = 'Idle';
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];

  constructor(public request: AIRequest) {}

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
