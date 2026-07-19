export interface CollaborationContext {
  workspaceId: string;
  projectId: string;
  userId: string;
  userRole: 'Client' | 'Designer' | 'Developer' | 'Project Manager' | 'Administrator';
  timestamp: number;
}
