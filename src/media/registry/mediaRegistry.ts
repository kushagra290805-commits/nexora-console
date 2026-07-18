import type { IMediaProvider } from '../providers/mediaProvider';

class MediaRegistry {
  private providers = new Map<string, IMediaProvider>();
  private defaultProviderId: string | null = null;

  register(provider: IMediaProvider, isDefault: boolean = false) {
    this.providers.set(provider.id, provider);
    if (isDefault || !this.defaultProviderId) {
      this.defaultProviderId = provider.id;
    }
  }

  get(id: string): IMediaProvider | undefined {
    return this.providers.get(id);
  }

  getDefault(): IMediaProvider | undefined {
    return this.defaultProviderId ? this.providers.get(this.defaultProviderId) : undefined;
  }

  list(): IMediaProvider[] {
    return Array.from(this.providers.values());
  }
}

export const MEDIA_REGISTRY = new MediaRegistry();
