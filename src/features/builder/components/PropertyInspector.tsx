import React from 'react';
import { useBuilderStore } from '../../../stores/builderStore';
import { COMPONENT_REGISTRY } from '../../../registry/components/componentRegistry';
import { PropertyEditor } from './PropertyEditor';
import { builderCommands, UpdatePropertyCommand } from '../../../commands/builderCommands';

export const PropertyInspector: React.FC = () => {
  const selectedNodeIds = useBuilderStore(state => state.selectedNodeIds);
  const getNode = useBuilderStore(state => state.getNode);
  
  if (selectedNodeIds.length === 0) {
    return (
      <div className="w-80 bg-white border-l p-4 text-gray-500 text-sm">
        Select a node to view properties.
      </div>
    );
  }
  
  if (selectedNodeIds.length > 1) {
    return (
      <div className="w-80 bg-white border-l p-4 text-gray-500 text-sm">
        Multiple nodes selected.
      </div>
    );
  }

  const node = getNode(selectedNodeIds[0]);
  if (!node) return null;

  const metadata = COMPONENT_REGISTRY.find(c => c.id === node.name);
  
  const handleReset = () => {
    if (metadata) {
      builderCommands.executeCommand(new UpdatePropertyCommand(node.id, metadata.defaultProperties));
    }
  };

  return (
    <div className="w-80 bg-white border-l flex flex-col h-full overflow-y-auto">
      <div className="p-4 border-b font-medium text-sm flex justify-between items-center">
        <span>{metadata ? metadata.displayName : node.type} Properties</span>
        {metadata && (
          <button onClick={handleReset} className="text-xs text-blue-600 hover:underline">
            Reset
          </button>
        )}
      </div>
      
      <div className="p-4 space-y-4">
        {metadata?.editableProperties.map(prop => (
          <PropertyEditor key={prop.name} propertyMeta={prop} nodeId={node.id} currentValue={node.properties[prop.name]} />
        ))}
        {!metadata && (
          <div className="text-xs text-gray-400">No editable properties defined.</div>
        )}
      </div>
    </div>
  );
};
