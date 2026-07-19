import type { InfrastructureContext } from './infrastructureContext';

export interface InfrastructureRequest {
  id: string;
  context: InfrastructureContext;
  targetProviderOverrides?: Record<string, string>; // e.g. { frontend: 'vercel', backend: 'railway' }
}
