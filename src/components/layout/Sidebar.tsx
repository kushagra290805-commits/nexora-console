import React from 'react';
import type { ReactNode } from 'react';
import { useUiStore } from '../../stores/uiStore';

interface SidebarProps {
  children: ReactNode;
}

export const Sidebar: React.FC<SidebarProps> = ({ children }) => {
  const { sidebarOpen } = useUiStore();
  
  return (
    <aside className={`nx-sidebar ${sidebarOpen ? 'nx-sidebar--open' : 'nx-sidebar--collapsed'}`}>
      <div className="nx-sidebar__content">
        {children}
      </div>
    </aside>
  );
};
