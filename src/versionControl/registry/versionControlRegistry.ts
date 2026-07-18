import type { IVersionControlProvider } from '../versionControlProvider';

class VersionControlRegistry {
  private providers: Map<string, IVersionControlProvider> = new Map();

  register(type: string, provider: IVersionControlProvider) {
    this.providers.set(type, provider);
  }

  get(type: string): IVersionControlProvider | undefined {
    return this.providers.get(type);
  }
}

export const VC_REGISTRY = new VersionControlRegistry();
