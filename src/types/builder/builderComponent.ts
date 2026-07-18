import type { BuilderNode } from './builderNode';

export interface BuilderComponent extends BuilderNode {
  type: 'component';
  componentId: string; // References componentMetadata.ts
}
