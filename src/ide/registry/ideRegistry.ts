import type { IIDEProvider } from '../providers/ideProvider';

class IDERegistry {
  private providers = new Map<string, IIDEProvider>();

  register(provider: IIDEProvider) {
    this.providers.set(provider.id, provider);
  }

  get(id: string): IIDEProvider | undefined {
    return this.providers.get(id);
  }

  list(): IIDEProvider[] {
    return Array.from(this.providers.values());
  }
}

export const IDE_REGISTRY = new IDERegistry();
