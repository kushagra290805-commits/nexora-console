import React from 'react';
import { useBuilderStore } from '../../../stores/builderStore';
import { COMPONENT_REGISTRY } from '../../../registry/components/componentRegistry';
import { PropertyEditor } from './PropertyEditor';

export const PropertyInspector: React.FC = () => {
  const selectedNodeId = useBuilderStore(state => state.selectedNodeId);
  const getNode = useBuilderStore(state => state.getNode);
  
  if (!selectedNodeId) {
    return (
      <div className="w-80 bg-white border-l p-4 text-gray-500 text-sm">
        Select a node to view properties.
      </div>
    );
  }

  const node = getNode(selectedNodeId);
  if (!node) return null;

  // Find metadata. If document/page, it might not be in registry, fallback appropriately
  const metadata = COMPONENT_REGISTRY.find(c => c.id === node.name);

  return (
    <div className="w-80 bg-white border-l flex flex-col h-full overflow-y-auto">
      <div className="p-4 border-b font-medium text-sm">
        {metadata ? metadata.displayName : node.type} Properties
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
