import type { IDeploymentProvider } from './deploymentProvider';

export class VercelProvider implements IDeploymentProvider {
  id = 'vercel';
  name = 'Vercel';
  type = 'frontend' as const;

  async prepareDeployment() { return true; }
  async validateDeployment() { return []; }
  estimateCost() { return 20; }
  supportedFeatures() { return ['serverless', 'edge', 'static']; }
}
