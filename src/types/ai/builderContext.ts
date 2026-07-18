import type { ProjectArchitecture } from '../architecture/projectArchitecture';
import type { CapabilityModel } from '../architecture/capabilityModel';
import type { BuilderDocument } from '../builder/builderDocument';
import type { BuilderNode } from '../builder/builderNode';

export interface BuilderContext {
  architecture: ProjectArchitecture;
  capabilityGraph: CapabilityModel[];
  document: BuilderDocument;
  selectedNode: BuilderNode | null;
}
