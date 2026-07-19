export type BusinessKnowledgeSessionState = 'Idle' | 'Discovering' | 'Normalizing' | 'Verifying' | 'Enriching' | 'AnalyzingImages' | 'Completed' | 'Failed';

export class BusinessKnowledgeSession {
  public id: string;
  public state: BusinessKnowledgeSessionState = 'Idle';
  public startTime: number = Date.now();
  public endTime: number | null = null;
  public logs: string[] = [];

  constructor(public workspaceId: string) {
    this.id = `biz-${workspaceId}-${Date.now()}`;
  }

  public log(msg: string) {
    this.logs.push(`[${new Date().toISOString()}] ${msg}`);
  }
}
