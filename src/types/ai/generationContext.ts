import type { BuilderContext } from './builderContext';

export interface GenerationContext extends BuilderContext {
  framework: string;
  deploymentProfileId: string;
}
