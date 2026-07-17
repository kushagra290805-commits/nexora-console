import React from 'react';
import { X } from 'lucide-react';

export const WorkspaceTabs: React.FC = () => {
  // Mock tabs for now, since Monaco isn't implemented
  const tabs = [
    { id: 't1', name: 'App.tsx', active: true },
    { id: 't2', name: 'index.css', active: false },
  ];

  return (
    <div className="flex bg-tertiary border-b border-border-default overflow-x-auto h-10">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={`group flex items-center gap-2 px-4 border-r border-border-default cursor-pointer text-sm min-w-[120px] max-w-[200px] ${
            tab.active ? 'bg-primary text-brand-primary border-t-2 border-t-brand-primary' : 'text-text-secondary hover:bg-secondary'
          }`}
        >
          <span className="truncate flex-1">{tab.name}</span>
          <button className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-border-default rounded">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};
