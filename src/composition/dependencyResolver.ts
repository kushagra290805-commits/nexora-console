import type { CompositionGraph } from './compositionGraph';

export class DependencyResolver {
  public resolve(graph: CompositionGraph, exportProfile: string): Record<string, string> {
    const dependencies: Record<string, string> = {
      'react': '^18.2.0',
      'react-dom': '^18.2.0'
    };

    if (exportProfile === 'nextjs') {
      dependencies['next'] = '14.1.0';
    }

    // Scan graph for specific feature requirements
    const components = graph.getNodesByType('component');
    if (components.some(c => c.metadata.requiresFramerMotion)) {
      dependencies['framer-motion'] = '^10.16.4';
    }

    return dependencies;
  }
}

export const dependencyResolver = new DependencyResolver();
