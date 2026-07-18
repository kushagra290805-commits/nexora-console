import type { CompositionGraph } from './compositionGraph';

export interface AssemblyMetadata {
  manifestVersion: string;
  framework: string;
  dependencies: Record<string, string>;
  filesGenerated: number;
  assetsLinked: number;
}

export interface CompositionResponse {
  graph: CompositionGraph;
  manifestPath: string;
  metadata: AssemblyMetadata;
  exportProfile: string;
  diagnostics: {
    warnings: string[];
    errors: string[];
  };
}
