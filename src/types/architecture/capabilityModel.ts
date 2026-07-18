export interface CapabilityModel {
  id: string;
  displayName: string;
  description: string;
  dependencies: string[];
  conflicts: string[];
  requiredBackend: boolean;
  requiredDatabase: boolean;
  requiredERP: boolean;
  estimatedEffortHours: number;
  hostingRequirement: 'static' | 'node' | 'docker' | 'erp' | 'any';
  recommendedDeploymentProfileId: string;
  complexityScore: number;
  registryVersion: string;
}
