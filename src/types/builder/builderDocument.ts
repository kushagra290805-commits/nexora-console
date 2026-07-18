import type { BuilderNode } from './builderNode';

export interface BuilderDocument extends BuilderNode {
  type: 'document';
  schemaVersion: string;
}
