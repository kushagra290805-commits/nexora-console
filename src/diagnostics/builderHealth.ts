import type { ProjectManifest } from '../types/architecture/projectManifest';
import type { BuilderNode } from '../types/builder/builderNode';
import { componentValidators } from '../registry/components/componentValidators';

export interface DiagnosticResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export const builderHealth = {
  validateManifest: (manifest: ProjectManifest): DiagnosticResult => {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!manifest.architecture) {
      errors.push('Manifest missing Architecture definition.');
    }
    
    if (!manifest.schemaVersion) {
      errors.push('Manifest missing Schema Version.');
    }

    return { valid: errors.length === 0, errors, warnings };
  },

  validateDocument: (rootNode: BuilderNode): DiagnosticResult => {
    const errors: string[] = [];
    const warnings: string[] = [];
    const seenIds = new Set<string>();

    const traverse = (node: BuilderNode, parentNode?: BuilderNode) => {
      // 1. Duplicate ID check
      if (seenIds.has(node.id)) {
        errors.push(`Duplicate Node ID found: ${node.id}`);
      }
      seenIds.add(node.id);

      // 2. Parent/Child validation
      if (parentNode && node.type === 'component') {
        const isValid = componentValidators.validateParent(node.name, parentNode.name);
        if (!isValid) {
          errors.push(`Invalid parent-child relationship: ${node.name} inside ${parentNode.name}`);
        }
      }

      // Recursive check
      node.children.forEach(child => traverse(child, node));
    };

    traverse(rootNode);

    return { valid: errors.length === 0, errors, warnings };
  }
};
