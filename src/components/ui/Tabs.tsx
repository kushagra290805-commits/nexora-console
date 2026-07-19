import React, { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

const TabsContext = createContext<{ activeTab: string; setActiveTab: (v: string) => void } | null>(null);

export const Tabs: React.FC<{ defaultValue: string; children: ReactNode; className?: string }> = ({ defaultValue, children, className = '' }) => {
  const [activeTab, setActiveTab] = useState(defaultValue);
  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab }}>
      <div className={`nx-tabs ${className}`}>{children}</div>
    </TabsContext.Provider>
  );
};

export const TabsList: React.FC<{ children: ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`nx-tabs-list ${className}`} role="tablist">{children}</div>
);

export const TabsTrigger: React.FC<{ value: string; children: ReactNode; className?: string }> = ({ value, children, className = '' }) => {
  const ctx = useContext(TabsContext);
  const isActive = ctx?.activeTab === value;
  return (
    <button
      role="tab"
      aria-selected={isActive}
      className={`nx-tabs-trigger ${isActive ? 'nx-tabs-trigger--active' : ''} ${className}`}
      onClick={() => ctx?.setActiveTab(value)}
    >
      {children}
    </button>
  );
};

export const TabsContent: React.FC<{ value: string; children: ReactNode; className?: string }> = ({ value, children, className = '' }) => {
  const ctx = useContext(TabsContext);
  if (ctx?.activeTab !== value) return null;
  return <div role="tabpanel" className={`nx-tabs-content ${className}`}>{children}</div>;
};
