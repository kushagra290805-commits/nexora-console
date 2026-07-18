import type { MediaRequest } from '../mediaRequest';
import type { MediaResult } from '../mediaResult';
import type { MediaSession } from '../mediaSession';

export interface IMediaProvider {
  id: string;
  name: string;
  capabilities: {
    canGenerateImages: boolean;
    canGenerateLogos: boolean;
    canGenerateVectors: boolean;
  };

  generateMedia(session: MediaSession, request: MediaRequest): Promise<MediaResult>;
}
