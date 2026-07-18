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
      <div className="flex-1 flex items-center justify-center bg-gray-50 text-gray-500">
        No active document
      </div>
    );
  }

  return (
    <div className="flex-1 relative overflow-auto bg-gray-100 p-8" id="builder-canvas-container">
      <div className="bg-white mx-auto shadow-sm min-h-[800px] w-full max-w-5xl relative" id="builder-canvas-root">
        <CanvasRenderer node={activeDocument} />
        <CanvasOverlay />
      </div>
    </div>
  );
};
