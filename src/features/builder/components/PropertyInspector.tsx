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
      <div >
        Select a node to view properties.
      </div>
    );
  }
  
  if (selectedNodeIds.length > 1) {
    return (
      <div >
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
    <div >
      <div >
        <span>{metadata ? metadata.displayName : node.type} Properties</span>
        {metadata && (
          <button onClick={handleReset} >
            Reset
          </button>
        )}
      </div>
      
      <div >
        {metadata?.editableProperties.map(prop => (
          <PropertyEditor key={prop.name} propertyMeta={prop} nodeId={node.id} currentValue={node.properties[prop.name]} />
        ))}
        {!metadata && (
          <div >No editable properties defined.</div>
        )}
      </div>
    </div>
  );
};
