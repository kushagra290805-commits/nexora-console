import type { IBusinessKnowledgeProvider } from '../providers/businessKnowledgeProvider';

class ProviderRegistry {
  private providers = new Map<string, IBusinessKnowledgeProvider>();

  public register(provider: IBusinessKnowledgeProvider) {
    this.providers.set(provider.id, provider);
  }

  public get(id: string): IBusinessKnowledgeProvider | undefined {
    return this.providers.get(id);
  }

  public list(): IBusinessKnowledgeProvider[] {
    return Array.from(this.providers.values());
  }
}

export const PROVIDER_REGISTRY = new ProviderRegistry();
