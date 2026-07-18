import React from 'react';
import type { BuilderNode } from '../../../types/builder/builderNode';
import { useBuilderStore } from '../../../stores/builderStore';
import { builderCommands, SelectNodeCommand } from '../../../commands/builderCommands';

interface NodeRendererProps {
  node: BuilderNode;
}

export const NodeRenderer: React.FC<NodeRendererProps> = ({ node }) => {
  const selectedNodeId = useBuilderStore(state => state.selectedNodeId);
  const isSelected = selectedNodeId === node.id;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    builderCommands.executeCommand(new SelectNodeCommand(node.id));
  };

  const style: React.CSSProperties = {
    ...node.properties,
    border: isSelected ? '2px solid #3b82f6' : '1px dashed transparent',
    padding: node.properties.padding as string || '0',
    backgroundColor: node.properties.backgroundColor as string || 'transparent',
    color: node.properties.color as string || 'inherit'
  };

  if (node.type === 'document' || node.type === 'page' || node.type === 'section') {
    return (
      <div style={style} onClick={handleClick}>
        {node.children.map(child => <NodeRenderer key={child.id} node={child} />)}
      </div>
    );
  }

  if (node.type === 'component') {
    return (
      <div style={style} onClick={handleClick}>
        {node.properties.text as string || `[${node.name}]`}
      </div>
    );
  }

  return null;
};
