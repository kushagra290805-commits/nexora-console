import type { BuilderProperties } from './builderProperties';

export interface BuilderNode {
  id: string;
  type: string;
  parentId: string | null;
  name: string;
  properties: BuilderProperties;
  metadata: Record<string, unknown>;
  children: BuilderNode[];
  createdAt: string;
  updatedAt: string;
}
