export * from './mediaContext';
export * from './mediaRequest';
export * from './mediaResponse';
export * from './mediaResult';
export * from './mediaSession';
export * from './generationEngine';
export * from './mediaManager';
export * from './providers/mediaProvider';
export * from './registry/mediaRegistry';

// Providers
export * from './providers/openAIProvider';
export * from './providers/googleImagenProvider';
export * from './providers/fluxProvider';
export * from './providers/stabilityProvider';
export * from './providers/ideogramProvider';
export * from './providers/leonardoProvider';

// Register Providers
import { MEDIA_REGISTRY } from './registry/mediaRegistry';
import { OpenAIProvider } from './providers/openAIProvider';
import { GoogleImagenProvider } from './providers/googleImagenProvider';
import { FluxProvider } from './providers/fluxProvider';
import { StabilityProvider } from './providers/stabilityProvider';
import { IdeogramProvider } from './providers/ideogramProvider';
import { LeonardoProvider } from './providers/leonardoProvider';

MEDIA_REGISTRY.register(new OpenAIProvider(), true); // Default
MEDIA_REGISTRY.register(new GoogleImagenProvider());
MEDIA_REGISTRY.register(new FluxProvider());
MEDIA_REGISTRY.register(new StabilityProvider());
MEDIA_REGISTRY.register(new IdeogramProvider());
MEDIA_REGISTRY.register(new LeonardoProvider());
