import React from 'react';
import { X } from 'lucide-react';

export const WorkspaceTabs: React.FC = () => {
  // Mock tabs for now, since Monaco isn't implemented
  const tabs = [
    { id: 't1', name: 'App.tsx', active: true },
    { id: 't2', name: 'index.css', active: false },
  ];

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
