export interface ToolContext {
  workspaceId: string;
  projectId: string;
  
  // Expose precise decoupled states for validation
  builderHasDocument: boolean;
  runtimeIsRunning: boolean;
  previewIsRunning: boolean;
  vcsHasRepository: boolean;
  
  // Security
  activePermissions: string[];
}
