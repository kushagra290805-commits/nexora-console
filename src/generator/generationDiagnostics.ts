import type { GenerationContext } from './generationContext';
import type { BuilderNode } from '../types/builder/builderNode';
import { COMPONENT_REGISTRY } from '../registry/components/componentRegistry';

export interface DiagnosticResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export const generationDiagnostics = {
  validateContext: (context: GenerationContext): DiagnosticResult => {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!context.architecture) errors.push('Missing architecture definition.');
    if (!context.document) errors.push('Missing builder document.');
    if (!context.manifest) errors.push('Missing project manifest.');

    if (context.document) {
      // Validate components exist in registry
      const seenIds = new Set<string>();
      
      const traverse = (node: BuilderNode) => {
        if (seenIds.has(node.id)) {
          errors.push(`Duplicate Node ID found: ${node.id}`);
        }
        seenIds.add(node.id);

        if (node.type === 'component') {
          const meta = COMPONENT_REGISTRY.find(c => c.id === node.name);
          if (!meta) {
            errors.push(`Missing Component metadata for: ${node.name}`);
          }
        }
        node.children.forEach(traverse);
      };

      traverse(context.document);
    }

    // Checking framework support
    if (context.architecture && !['react', 'nextjs', 'odoo'].includes(context.architecture.frontendFramework)) {
      errors.push(`Unsupported framework: ${context.architecture.frontendFramework}`);
    }

    return { valid: errors.length === 0, errors, warnings };
  }
};
