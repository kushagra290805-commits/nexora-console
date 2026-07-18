import type { PreviewContext, PreviewLifecycleState } from './previewContext';

export class PreviewSession {
  public state: PreviewLifecycleState = 'Idle';
  public previewUrl: string | null = null;
  public logs: string[] = [];
  public errors: string[] = [];

  constructor(public context: PreviewContext) {}

  public log(message: string) {
    this.logs.push(`[${new Date().toISOString()}] ${message}`);
  }

  public error(message: string) {
    this.errors.push(`[${new Date().toISOString()}] ERROR: ${message}`);
  }
}
