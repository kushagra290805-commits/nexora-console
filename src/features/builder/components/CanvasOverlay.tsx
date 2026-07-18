import React, { useEffect, useState, useCallback } from 'react';
import { useBuilderStore } from '../../../stores/builderStore';
import { builderCommands, ResizeNodeCommand } from '../../../commands/builderCommands';

export const CanvasOverlay: React.FC = () => {
  const selectedNodeIds = useBuilderStore(state => state.selectedNodeIds);
  const hoveredNodeId = useBuilderStore(state => state.hoveredNodeId);
  const dragState = useBuilderStore(state => state.dragState);
  
  const [selectedBounds, setSelectedBounds] = useState<DOMRect | null>(null);
  const [hoveredBounds, setHoveredBounds] = useState<DOMRect | null>(null);
  
  const updateBounds = useCallback(() => {
    const canvasRoot = document.getElementById('builder-canvas-root');
    if (!canvasRoot) return;
    const rootRect = canvasRoot.getBoundingClientRect();

    if (selectedNodeIds.length === 1) {
      const el = document.getElementById(`node-${selectedNodeIds[0]}`);
      if (el) {
        const rect = el.getBoundingClientRect();
        setSelectedBounds(new DOMRect(rect.left - rootRect.left, rect.top - rootRect.top, rect.width, rect.height));
      } else {
        setSelectedBounds(null);
      }
    } else {
      setSelectedBounds(null); // Multi-select bounds not implemented in UI yet
    }

    if (hoveredNodeId && hoveredNodeId !== selectedNodeIds[0]) {
      const el = document.getElementById(`node-${hoveredNodeId}`);
      if (el) {
        const rect = el.getBoundingClientRect();
        setHoveredBounds(new DOMRect(rect.left - rootRect.left, rect.top - rootRect.top, rect.width, rect.height));
      } else {
        setHoveredBounds(null);
      }
    } else {
      setHoveredBounds(null);
    }
  }, [selectedNodeIds, hoveredNodeId]);

  useEffect(() => {
    updateBounds();
    window.addEventListener('resize', updateBounds);
    const observer = new MutationObserver(updateBounds);
    const canvasRoot = document.getElementById('builder-canvas-root');
    if (canvasRoot) observer.observe(canvasRoot, { childList: true, subtree: true, attributes: true });
    
    return () => {
      window.removeEventListener('resize', updateBounds);
      observer.disconnect();
    };
  }, [updateBounds, dragState]);

  const handleResize = (e: React.MouseEvent, direction: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (selectedNodeIds.length !== 1) return;
    
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = selectedBounds?.width || 0;
    const startHeight = selectedBounds?.height || 0;
    const nodeId = selectedNodeIds[0];

    const onMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      
      const newWidth = Math.max(20, startWidth + (direction.includes('e') ? dx : 0));
      const newHeight = Math.max(20, startHeight + (direction.includes('s') ? dy : 0));

      const el = document.getElementById(`node-${nodeId}`);
      if (el) {
        if (direction.includes('e')) el.style.width = `${newWidth}px`;
        if (direction.includes('s')) el.style.height = `${newHeight}px`;
      }
      updateBounds();
    };

    const onMouseUp = (upEvent: MouseEvent) => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      
      const dx = upEvent.clientX - startX;
      const dy = upEvent.clientY - startY;
      const newWidth = Math.max(20, startWidth + (direction.includes('e') ? dx : 0));
      const newHeight = Math.max(20, startHeight + (direction.includes('s') ? dy : 0));
      
      const updates: any = {};
      if (direction.includes('e')) updates.width = `${newWidth}px`;
      if (direction.includes('s')) updates.height = `${newHeight}px`;
      
      if (Object.keys(updates).length > 0) {
        builderCommands.executeCommand(new ResizeNodeCommand(nodeId, updates));
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-50">
      {/* Hover Overlay */}
      {hoveredBounds && (
        <div 
          className="absolute border border-blue-300 bg-blue-100 bg-opacity-20"
          style={{
            left: hoveredBounds.left, top: hoveredBounds.top,
            width: hoveredBounds.width, height: hoveredBounds.height
          }}
        />
      )}

      {/* Selection Overlay */}
      {selectedBounds && (
        <div 
          className="absolute border-2 border-blue-500"
          style={{
            left: selectedBounds.left, top: selectedBounds.top,
            width: selectedBounds.width, height: selectedBounds.height
          }}
        >
          {/* Resize Handles */}
          <div className="absolute -right-1.5 top-1/2 -mt-1.5 w-3 h-3 bg-white border border-blue-500 cursor-e-resize pointer-events-auto" onMouseDown={(e) => handleResize(e, 'e')} />
          <div className="absolute -bottom-1.5 left-1/2 -ml-1.5 w-3 h-3 bg-white border border-blue-500 cursor-s-resize pointer-events-auto" onMouseDown={(e) => handleResize(e, 's')} />
          <div className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border border-blue-500 cursor-se-resize pointer-events-auto" onMouseDown={(e) => handleResize(e, 'se')} />
        </div>
      )}

      {/* Drop Indicator */}
      {dragState?.dropTargetId && (
        <div className="absolute border-2 border-green-500 bg-green-200 bg-opacity-20"
             style={{
               left: document.getElementById(`node-${dragState.dropTargetId}`)?.getBoundingClientRect().left! - document.getElementById('builder-canvas-root')!.getBoundingClientRect().left,
               top: document.getElementById(`node-${dragState.dropTargetId}`)?.getBoundingClientRect().top! - document.getElementById('builder-canvas-root')!.getBoundingClientRect().top,
               width: document.getElementById(`node-${dragState.dropTargetId}`)?.getBoundingClientRect().width,
               height: document.getElementById(`node-${dragState.dropTargetId}`)?.getBoundingClientRect().height
             }}
        />
      )}
    </div>
  );
};
// End of CanvasOverlay

