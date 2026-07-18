import type { RuntimeContext } from './runtimeContext';
import type { RuntimeState, RuntimeLog, LogLevel, HealthStatus } from './runtimeResult';

export class RuntimeSession {
  public id: string;
  public state: RuntimeState = 'Idle';
  public logs: RuntimeLog[] = [];
  public port: number | null = null;
  public processId: string | null = null;
  public startTime: number | null = null;
  public healthStatus: HealthStatus | null = null;

  constructor(public context: RuntimeContext) {
    this.id = `${context.workspaceId}-${context.framework}-${Date.now()}`;
  }

  public log(level: LogLevel, message: string) {
    this.logs.push({
      timestamp: new Date().toISOString(),
      level,
      message
    });
  }

  public getUptime(): number {
    if (!this.startTime) return 0;
    return Date.now() - this.startTime;
  }
}
