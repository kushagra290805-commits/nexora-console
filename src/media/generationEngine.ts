import type { MediaRequest } from './mediaRequest';
import type { MediaResult } from './mediaResult';
import type { MediaSession } from './mediaSession';
import { MEDIA_REGISTRY } from './registry/mediaRegistry';

export class GenerationEngine {
  public async executeGeneration(session: MediaSession, request: MediaRequest): Promise<MediaResult> {
    const providerId = request.providerOverride || MEDIA_REGISTRY.getDefault()?.id;
    
    if (!providerId) {
      return { success: false, errors: ['No valid media provider available.'], durationMs: 0 };
    }

    const provider = MEDIA_REGISTRY.get(providerId);
    if (!provider) {
      return { success: false, errors: [`Provider ${providerId} not found.`], durationMs: 0 };
    }

    // Validate asset specifications before requesting
    const spec = request.plannedAsset.specifications;
    if (!spec.width || !spec.height || !spec.format) {
      return { success: false, errors: ['Invalid asset specifications.'], durationMs: 0 };
    }

    session.log(`Routing generation to ${provider.name}`);
    return await provider.generateMedia(session, request);
  }
}

export const generationEngine = new GenerationEngine();
