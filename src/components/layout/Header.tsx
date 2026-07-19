import React from 'react';
import type { ReactNode } from 'react';

interface HeaderProps {
  children: ReactNode;
}

export const Header: React.FC<HeaderProps> = ({ children }) => {
  return (
    <header className="nx-header">
      <div className="nx-header__content">
        {children}
      </div>
    </header>
  );
};
