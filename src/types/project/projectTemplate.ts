import type { ProjectArchitecture } from '../architecture/projectArchitecture';

export interface ProjectTemplate {
  templateId: string;
  version: string;
  supportedFrameworks: string[];
  defaultArchitecture: ProjectArchitecture;
  requiredCapabilities: string[];
  metadata: Record<string, unknown>;
}
