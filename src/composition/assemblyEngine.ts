import type { CompositionContext } from './compositionContext';
import type { CompositionGraph } from './compositionGraph';
import type { AssemblyMetadata } from './compositionResponse';
import { dependencyResolver } from './dependencyResolver';
import { environmentGenerator } from './environmentGenerator';
import { manifestGenerator } from './manifestGenerator';

export class AssemblyEngine {
  public assemble(
    context: CompositionContext,
    graph: CompositionGraph,
    exportProfile: string
  ): { manifestPath: string; metadata: AssemblyMetadata } {
    
    // 1. Resolve Dependencies
    const dependencies = dependencyResolver.resolve(graph, exportProfile);

    // 2. Generate Environment
    environmentGenerator.generate(exportProfile);

    // 3. Generate Manifest
    manifestGenerator.generate(context, graph, exportProfile);
    const manifestPath = `vfs://projects/${context.projectId}/manifest.json`;

    // 4. In a real scenario, this would write all files (Code, Assets, Configs) to the VFS.
    // For architecture mock, we just generate metadata.
    
    const assetsLinked = graph.getNodesByType('asset').length;
    const filesGenerated = graph.getNodesByType('page').length + graph.getNodesByType('component').length + 2; // +env +manifest

    return {
      manifestPath,
      metadata: {
        manifestVersion: '1.0.0',
        framework: exportProfile === 'nextjs' ? 'Next.js' : 'React',
        dependencies,
        filesGenerated,
        assetsLinked
      }
    };
  }
}

export const assemblyEngine = new AssemblyEngine();
