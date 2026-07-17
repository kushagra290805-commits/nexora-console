import React, { createContext, useContext, useState } from 'react';
import '../../styles/components/tabs.css';

const TabsContext = createContext<{ activeTab: string; setActiveTab: (v: string) => void } | null>(null);

export const Tabs: React.FC<{ defaultValue: string; children: React.ReactNode }> = ({ defaultValue, children }) => {
  const [activeTab, setActiveTab] = useState(defaultValue);
  return <TabsContext.Provider value={{ activeTab, setActiveTab }}><div>{children}</div></TabsContext.Provider>;
};

export const TabsList: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="tabs-list" role="tablist">{children}</div>
);

export const TabsTrigger: React.FC<{ value: string; children: React.ReactNode }> = ({ value, children }) => {
  const ctx = useContext(TabsContext);
  const isActive = ctx?.activeTab === value;
  return (
    <button
      role="tab"
      aria-selected={isActive}
      className="tab-trigger"
      data-state={isActive ? 'active' : 'inactive'}
      onClick={() => ctx?.setActiveTab(value)}
    >
      {children}
    </button>
  );
};

export const TabsContent: React.FC<{ value: string; children: React.ReactNode }> = ({ value, children }) => {
  const ctx = useContext(TabsContext);
  if (ctx?.activeTab !== value) return null;
  return <div role="tabpanel" className="tab-content">{children}</div>;
};
