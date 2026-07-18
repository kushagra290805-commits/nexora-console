import type { IAIProvider } from '../providers/aiProvider';

class ProviderRegistry {
  private providers = new Map<string, IAIProvider>();

  register(name: string, provider: IAIProvider) {
    this.providers.set(name, provider);
  }

  get(name: string): IAIProvider | undefined {
    return this.providers.get(name);
  }

  list(): string[] {
    return Array.from(this.providers.keys());
  }
}

export const PROVIDER_REGISTRY = new ProviderRegistry();
