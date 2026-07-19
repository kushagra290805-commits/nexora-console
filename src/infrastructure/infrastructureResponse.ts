import type { InfrastructureProfile } from './infrastructureProfile';
import type { DeploymentPackage } from './deploymentPackage';

export interface InfrastructureResponse {
  profile: InfrastructureProfile;
  deploymentPackage: DeploymentPackage;
  estimatedMonthlyCostUsd: number;
  diagnostics: {
    warnings: string[];
    errors: string[];
  };
}
