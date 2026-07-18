import type { CompositionContext } from './compositionContext';
import type { CompositionGraph } from './compositionGraph';

export class ManifestGenerator {
  public generate(context: CompositionContext, graph: CompositionGraph, exportProfile: string): string {
    const manifest = {
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      workspaceId: context.workspaceId,
      projectId: context.projectId,
      profile: exportProfile,
      resources: {
        pages: graph.getNodesByType('page').length,
        components: graph.getNodesByType('component').length,
        assets: graph.getNodesByType('asset').length
      },
      brand: context.brandIdentity?.identity.visualStyle || 'default'
    };

    return JSON.stringify(manifest, null, 2);
  }
}

export const manifestGenerator = new ManifestGenerator();
