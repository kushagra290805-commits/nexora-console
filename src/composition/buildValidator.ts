import type { CompositionGraph } from './compositionGraph';

export class BuildValidator {
  public validate(graph: CompositionGraph, exportProfile: string): string[] {
    const errors: string[] = [];

    // 1. Validate graph integrity
    errors.push(...graph.validateReferences());

    // 2. Validate essential nodes
    if (graph.getNodesByType('runtime').length === 0) {
      errors.push('Missing runtime node in composition graph.');
    }
    
    if (graph.getNodesByType('environment').length === 0) {
      errors.push('Missing environment node in composition graph.');
    }

    // 3. Profile-specific validation
    if (exportProfile === 'nextjs') {
      const pages = graph.getNodesByType('page');
      if (pages.length === 0) {
        errors.push('Next.js profile requires at least one page node.');
      }
    }

    return errors;
  }
}

export const buildValidator = new BuildValidator();
