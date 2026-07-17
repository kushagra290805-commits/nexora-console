import React from 'react';

export const Sidebar: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <aside className="w-64 bg-secondary border-r border-primary flex-shrink-0 flex flex-col">
      {children}
    </aside>
  );
};
