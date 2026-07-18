import type { ProjectIntelligenceModel } from './projectIntelligence';

export interface IntelligenceResponse {
  intelligence: ProjectIntelligenceModel;
  diagnostics: {
    warnings: string[];
    errors: string[];
  };
}
