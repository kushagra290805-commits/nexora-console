import type { IDeploymentProvider } from './deploymentProvider';

export class RenderProvider implements IDeploymentProvider {
  id = 'render';
  name = 'Render';
  type = 'fullstack' as const;

  async prepareDeployment() { return true; }
  async validateDeployment() { return []; }
  estimateCost() { return 14; }
  supportedFeatures() { return ['container', 'database', 'static']; }
}
