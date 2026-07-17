import React from 'react';

interface PageLayoutProps {
  children: React.ReactNode;
}

export const PageLayout: React.FC<PageLayoutProps> = ({ children }) => {
  return (
    <div className="flex flex-col h-full w-full p-6 space-y-6 overflow-y-auto">
      {children}
    </div>
  );
};
