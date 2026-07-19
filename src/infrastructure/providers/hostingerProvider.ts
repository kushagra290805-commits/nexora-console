import type { IDeploymentProvider } from './deploymentProvider';

export class HostingerProvider implements IDeploymentProvider {
  id = 'hostinger';
  name = 'Hostinger VPS';
  type = 'fullstack' as const;

  async prepareDeployment() { return true; }
  async validateDeployment() { return []; }
  estimateCost() { return 10; }
  supportedFeatures() { return ['vps', 'container']; }
}
