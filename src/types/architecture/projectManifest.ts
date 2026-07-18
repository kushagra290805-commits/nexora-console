import type { ProjectArchitecture } from './projectArchitecture';

export interface ProjectMetadata {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectManifest {
  metadata: ProjectMetadata;
  architecture: ProjectArchitecture;
  framework: string;
  deploymentProfileId: string;
  capabilities: string[];
  registryVersions: Record<string, string>;
  schemaVersion: string;
  builderVersion: string;
}
