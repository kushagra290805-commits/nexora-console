import type { InfrastructureProfile } from './infrastructureProfile';

export interface DeploymentPackage {
  id: string;
  compositionManifestPath: string;
  infrastructureProfile: InfrastructureProfile;
  environmentDefinitions: Record<string, string>; // Maps keys to description/example, NEVER actual secrets
  deploymentMetadata: {
    frontendProviderId: string;
    backendProviderId: string;
    databaseProviderId: string;
  };
  versionMetadata: {
    timestamp: string;
    version: string;
  };
  runtimeMetadata: Record<string, any>;
}
