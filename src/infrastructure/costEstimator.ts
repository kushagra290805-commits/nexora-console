import type { InfrastructureProfile } from './infrastructureProfile';
import { HOSTING_REGISTRY } from './registry/hostingRegistry';

export class CostEstimator {
  public estimate(profile: InfrastructureProfile, deploymentPlan: any): number {
    let total = 0;

    const feProvider = HOSTING_REGISTRY.get(deploymentPlan.frontendProviderId);
    if (feProvider) total += feProvider.estimateCost();

    const beProvider = HOSTING_REGISTRY.get(deploymentPlan.backendProviderId);
    if (beProvider && beProvider.id !== feProvider?.id) {
      total += beProvider.estimateCost();
    }

    // Add general estimates
    if (profile.database.required) total += 10;
    if (profile.storage.required) total += 5;
    if (profile.cdn.provider) total += 0; // Assuming free tier CDN
    if (profile.backup.enabled) total += 2;

    return total;
  }
}

export const costEstimator = new CostEstimator();
