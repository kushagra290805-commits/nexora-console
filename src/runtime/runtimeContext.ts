export interface RuntimeContext {
  workspaceId: string;
  projectId: string;
  framework: string;
  
  // Environment configurations
  envVars: Record<string, string>;
  workingDirectory: string;

  // Version Control Meta
  commitId?: string;
  branch?: string;
  workspaceVersion?: string;
}
