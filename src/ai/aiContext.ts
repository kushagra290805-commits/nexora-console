export interface AIContext {
  workspaceId: string;
  projectArchitecture?: any;
  builderDocument?: any;
  capabilityGraph?: string[];
  runtimeStatus?: any;
  versionControlState?: any;
  projectManifest?: any;
  
  // Custom injections
  additionalContext?: Record<string, any>;
}
