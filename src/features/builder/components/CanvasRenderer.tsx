import React from 'react';
import type { BuilderNode } from '../../../types/builder/builderNode';
import { NodeRenderer } from './NodeRenderer';

interface CanvasRendererProps {
  node: BuilderNode;
}

export const CanvasRenderer: React.FC<CanvasRendererProps> = ({ node }) => {
  return <NodeRenderer node={node} />;
};
