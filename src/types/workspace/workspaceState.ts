export interface WorkspaceState {
  workspaceId: string;
  localProjectPath: string;
  gitRepositoryReference?: string;
  activeBranch?: string;
  workspaceVersion: string;
  builderVersion: string;
  architectureVersion: string;
  lastSave: string;
  lastGeneratedCommit?: string;
  lastDeploymentId?: string;
  deploymentStatus: 'idle' | 'deploying' | 'success' | 'failed';
}
