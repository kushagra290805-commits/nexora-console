import type { ProjectManifest } from '../types/architecture/projectManifest';

export interface DiagnosticResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export const builderHealth = {
  validateManifest: (manifest: ProjectManifest): DiagnosticResult => {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validations:
    // Missing Registry Entries
    // Invalid Components
    // Circular Capability Dependencies
    // Missing Framework Support
    // Broken Capability References

    if (!manifest.architecture) {
      errors.push('Manifest missing Architecture definition.');
    }
    
    if (!manifest.schemaVersion) {
      errors.push('Manifest missing Schema Version.');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }
};
