import type { IDeploymentProvider } from './deploymentProvider';

export class RailwayProvider implements IDeploymentProvider {
  id = 'railway';
  name = 'Railway';
  type = 'fullstack' as const;

  async prepareDeployment() { return true; }
  async validateDeployment() { return []; }
  estimateCost() { return 15; }
  supportedFeatures() { return ['container', 'database', 'cron']; }
}
