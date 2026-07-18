import type { ProjectArchitecture } from '../types/architecture/projectArchitecture';
import type { BuilderDocument } from '../types/builder/builderDocument';
import type { ProjectManifest } from '../types/architecture/projectManifest';

export interface GenerationContext {
  architecture: ProjectArchitecture;
  document: BuilderDocument;
  manifest: ProjectManifest;
  resolvedCapabilities: string[]; // List of capability IDs
}
