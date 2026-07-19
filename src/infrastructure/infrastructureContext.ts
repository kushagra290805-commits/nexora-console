import type { CompositionGraph } from '../composition/compositionGraph';

export interface InfrastructureContext {
  workspaceId: string;
  projectId: string;
  compositionGraph: CompositionGraph;
  manifestPath: string;
  timestamp: number;
}
