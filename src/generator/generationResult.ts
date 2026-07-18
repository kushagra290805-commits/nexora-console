import type { VirtualDirectory } from './filesystem/virtualDirectory';
import type { DiagnosticResult } from './generationDiagnostics';
import type { ProjectManifest } from '../types/architecture/projectManifest';

export interface GenerationResult {
  success: boolean;
  diagnostics: DiagnosticResult;
  rootDirectory: VirtualDirectory | null;
  manifest: ProjectManifest | null;
  generatedAt: string;
}
