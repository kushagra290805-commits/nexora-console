import type { InfrastructureProfile } from './infrastructureProfile';

export class DeploymentPlanner {
  public planDeployment(profile: InfrastructureProfile, overrides?: Record<string, string>) {
    
    // Fallback to defaults based on profile
    const frontendProviderId = overrides?.frontend || (profile.compute.frontend === 'serverless' ? 'vercel' : 'hostinger');
    const backendProviderId = overrides?.backend || (profile.compute.backend === 'container' ? 'railway' : 'vercel');
    const databaseProviderId = overrides?.database || 'railway'; // Railway provides DBs

    return {
      frontendProviderId,
      backendProviderId,
      databaseProviderId,
    };
  }
}

export const deploymentPlanner = new DeploymentPlanner();
