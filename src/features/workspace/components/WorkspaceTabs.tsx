import React from 'react';
import { X } from 'lucide-react';

export const WorkspaceTabs: React.FC = () => {
  const tabs: any[] = [];

  return (
    <div >
      {tabs.map((tab) => (
        <div
          key={tab.id}
          
        >
          <span >{tab.name}</span>
          <button >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};
