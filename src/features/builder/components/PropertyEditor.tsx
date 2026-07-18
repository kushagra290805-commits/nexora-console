import React from 'react';
import type { ComponentPropertyMetadata } from '../../../registry/components/componentMetadata';
import { builderCommands, UpdatePropertyCommand } from '../../../commands/builderCommands';
import type { PropertyValue } from '../../../types/builder/builderProperties';

interface PropertyEditorProps {
  propertyMeta: ComponentPropertyMetadata;
  nodeId: string;
  currentValue: PropertyValue;
}

export const PropertyEditor: React.FC<PropertyEditorProps> = ({ propertyMeta, nodeId, currentValue }) => {
  const handleChange = (val: PropertyValue) => {
    builderCommands.executeCommand(new UpdatePropertyCommand(nodeId, { [propertyMeta.name]: val }));
  };

  return (
    <div>
      <label className="block text-xs text-gray-600 mb-1">{propertyMeta.displayName}</label>
      {propertyMeta.type === 'string' && (
        <input 
          type="text" 
          value={(currentValue as string) || ''} 
          onChange={(e) => handleChange(e.target.value)}
          className="w-full text-sm border p-1 rounded"
        />
      )}
      {propertyMeta.type === 'number' && (
        <input 
          type="number" 
          value={(currentValue as number) || 0} 
          onChange={(e) => handleChange(Number(e.target.value))}
          className="w-full text-sm border p-1 rounded"
        />
      )}
      {propertyMeta.type === 'color' && (
        <input 
          type="color" 
          value={(currentValue as string) || '#000000'} 
          onChange={(e) => handleChange(e.target.value)}
          className="w-full h-8 border rounded"
        />
      )}
    </div>
  );
};
