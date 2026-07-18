import React from 'react';
import { useBuilderStore } from '../../../stores/builderStore';
import { CanvasRenderer } from './CanvasRenderer';

export const BuilderCanvas: React.FC = () => {
  const activeDocument = useBuilderStore(state => state.activeDocument);

  if (!activeDocument) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 text-gray-500">
        No active document
      </div>
    );
  }

  return (
    <div className="flex-1 relative overflow-auto bg-gray-100 p-8">
      <div className="bg-white mx-auto shadow-sm min-h-[800px] w-full max-w-5xl">
        <CanvasRenderer node={activeDocument} />
      </div>
    </div>
  );
};
