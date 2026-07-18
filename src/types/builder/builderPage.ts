import type { BuilderNode } from './builderNode';

export interface BuilderPage extends BuilderNode {
  type: 'page';
  path: string;
}
