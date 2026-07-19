import type { IDeploymentProvider } from '../providers/deploymentProvider';

class HostingRegistry {
  private providers = new Map<string, IDeploymentProvider>();

  public register(provider: IDeploymentProvider) {
    this.providers.set(provider.id, provider);
  }

  public get(id: string): IDeploymentProvider | undefined {
    return this.providers.get(id);
  }

  public getByType(type: IDeploymentProvider['type']): IDeploymentProvider[] {
    return Array.from(this.providers.values()).filter(p => p.type === type);
  }
}

export const HOSTING_REGISTRY = new HostingRegistry();
