export type MediaSessionState = 'Idle' | 'Generating' | 'Completed' | 'Failed';

export class MediaSession {
  public id: string;
  public state: MediaSessionState = 'Idle';
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];

  constructor(public workspaceId: string) {
    this.id = `media-${workspaceId}-${Date.now()}`;
  }

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
