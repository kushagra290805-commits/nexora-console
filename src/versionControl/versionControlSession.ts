import type { VersionControlContext } from './versionControlContext';

export class VersionControlSession {
  public logs: string[] = [];
  public errors: string[] = [];

  constructor(public context: VersionControlContext) {}

  public log(message: string) {
    this.logs.push(`[${new Date().toISOString()}] ${message}`);
  }

  public error(message: string) {
    this.errors.push(`[${new Date().toISOString()}] ERROR: ${message}`);
  }
}
