import type { CompositionContext } from './compositionContext';
import { CompositionGraph } from './compositionGraph';

export class ProjectComposer {
  public compose(context: CompositionContext): CompositionGraph {
    const graph = new CompositionGraph();

    // 1. Add Environment
    graph.addNode({
      id: 'env-root',
      type: 'environment',
      metadata: { target: 'production' },
      dependencies: []
    });

    // 2. Add Runtime
    graph.addNode({
      id: 'runtime-core',
      type: 'runtime',
      metadata: { framework: 'react' },
      dependencies: ['env-root']
    });

    // 3. Add Assets / Media
    const mediaIds = (context.generatedMedia || []).map(m => {
      const id = `asset-${m.assetId}`;
      graph.addNode({
        id,
        type: 'asset',
        metadata: { url: m.mediaUrl },
        dependencies: []
      });
      return id;
    });

    // 4. Add Pages (Mocking for now based on intelligence)
    const industry = context.projectIntelligence?.businessProfile.industry || 'general';
    graph.addNode({
      id: 'page-home',
      type: 'page',
      metadata: { path: '/', title: `Home - ${industry}` },
      dependencies: ['runtime-core', ...mediaIds]
    });

    return graph;
  }
}

export const projectComposer = new ProjectComposer();
