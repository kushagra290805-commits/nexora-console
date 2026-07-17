import React from 'react';

export const Header: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <header className="h-16 border-b border-primary flex items-center justify-between px-6 bg-primary flex-shrink-0">
      {children}
    </header>
  );
};
