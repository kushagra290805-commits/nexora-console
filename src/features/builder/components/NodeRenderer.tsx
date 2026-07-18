import React from 'react';
import type { BuilderNode } from '../../../types/builder/builderNode';
import { useBuilderStore } from '../../../stores/builderStore';
import { builderCommands, MultiSelectCommand, MoveNodeCommand } from '../../../commands/builderCommands';

interface NodeRendererProps {
  node: BuilderNode;
}

export const NodeRenderer: React.FC<NodeRendererProps> = ({ node }) => {
  const selectedNodeIds = useBuilderStore(state => state.selectedNodeIds);
  const setHoveredNode = useBuilderStore(state => state.setHoveredNode);
  const setDragState = useBuilderStore(state => state.setDragState);
  const dragState = useBuilderStore(state => state.dragState);
  
  const isSelected = selectedNodeIds.includes(node.id);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey || e.shiftKey) {
      const newSelection = isSelected 
        ? selectedNodeIds.filter(id => id !== node.id)
        : [...selectedNodeIds, node.id];
      builderCommands.executeCommand(new MultiSelectCommand(newSelection));
    } else {
      builderCommands.executeCommand(new MultiSelectCommand([node.id]));
    }
  };

  const handleDragStart = (e: React.DragEvent) => {
    e.stopPropagation();
    // Only allow dragging if it's not the root document
    if (node.type === 'document') return;
    setDragState({ isDragging: true, draggedNodeIds: [node.id], dropTargetId: null, dropIndex: null });
    e.dataTransfer.setData('text/plain', node.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (dragState?.draggedNodeIds.includes(node.id)) return; // Can't drop on self
    
    // In a real app we'd validate using componentValidators.validateParent
    e.dataTransfer.dropEffect = 'move';
    if (dragState?.dropTargetId !== node.id) {
      setDragState({ ...dragState!, dropTargetId: node.id });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const draggedId = e.dataTransfer.getData('text/plain');
    if (draggedId && draggedId !== node.id) {
      builderCommands.executeCommand(new MoveNodeCommand(draggedId, node.id));
    }
    setDragState(null);
  };

  const handleMouseEnter = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHoveredNode(node.id);
  };

  const handleMouseLeave = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHoveredNode(null);
  };

  // We intentionally remove local inline borders for selection since CanvasOverlay handles it
  const style: React.CSSProperties = {
    ...node.properties,
    padding: node.properties.padding as string || (node.children.length === 0 ? '20px' : '0'),
    backgroundColor: node.properties.backgroundColor as string || 'transparent',
    color: node.properties.color as string || 'inherit',
    position: 'relative',
    minHeight: node.properties.height as string || 'auto',
    minWidth: node.properties.width as string || 'auto'
  };

  const isDraggable = node.type !== 'document';

  if (node.type === 'document' || node.type === 'page' || node.type === 'section') {
    return (
      <div 
        id={`node-${node.id}`}
        style={style} 
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        draggable={isDraggable}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {node.children.map(child => <NodeRenderer key={child.id} node={child} />)}
      </div>
    );
  }

  if (node.type === 'component') {
    return (
      <div 
        id={`node-${node.id}`}
        style={style} 
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        draggable={true}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {node.properties.text as string || `[${node.name}]`}
      </div>
    );
  }

  return null;
};
