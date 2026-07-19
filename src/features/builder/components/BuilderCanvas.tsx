import React from 'react';
import { useBuilderStore } from '../../../stores/builderStore';
import { CanvasRenderer } from './CanvasRenderer';
import { CanvasOverlay } from './CanvasOverlay';
import { useBuilderShortcuts } from '../hooks/useBuilderShortcuts';

export const BuilderCanvas: React.FC = () => {
  const activeDocument = useBuilderStore(state => state.activeDocument);
  useBuilderShortcuts();

  if (!activeDocument) {
    return (
      <div >
        No active document
      </div>
    );
  }

  return (
    <div  id="builder-canvas-container">
      <div  id="builder-canvas-root">
        <CanvasRenderer node={activeDocument} />
        <CanvasOverlay />
      </div>
    </div>
  );
};
