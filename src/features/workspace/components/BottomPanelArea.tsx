import React, { useState } from 'react';
import { EventConsole } from './EventConsole';
import { ProblemsPanel } from './ProblemsPanel';
import { TerminalPanel } from './TerminalPanel';
import { Terminal, AlertCircle, Activity } from 'lucide-react';

interface BottomPanelAreaProps {
  sessionId: string;
}

type TabType = 'console' | 'problems' | 'terminal';

export const BottomPanelArea: React.FC<BottomPanelAreaProps> = ({ sessionId }) => {
  const [activeTab, setActiveTab] = useState<TabType>('console');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="nx-ide-panel-header" style={{ display: 'flex', gap: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: 0 }}>
        <div 
          className={`nx-ide-tab ${activeTab === 'console' ? 'active' : ''}`}
          onClick={() => setActiveTab('console')}
          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderBottom: activeTab === 'console' ? '2px solid var(--text-primary)' : '2px solid transparent' }}
        >
          <Activity size={14} className={activeTab === 'console' ? 'nx-text-primary' : 'nx-text-secondary'} />
          <span style={{ fontSize: '12px', color: activeTab === 'console' ? 'var(--text-primary)' : 'var(--text-secondary)' }}>Event Console</span>
        </div>
        <div 
          className={`nx-ide-tab ${activeTab === 'problems' ? 'active' : ''}`}
          onClick={() => setActiveTab('problems')}
          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderBottom: activeTab === 'problems' ? '2px solid var(--text-primary)' : '2px solid transparent' }}
        >
          <AlertCircle size={14} className={activeTab === 'problems' ? 'nx-text-primary' : 'nx-text-secondary'} />
          <span style={{ fontSize: '12px', color: activeTab === 'problems' ? 'var(--text-primary)' : 'var(--text-secondary)' }}>Problems</span>
        </div>
        <div 
          className={`nx-ide-tab ${activeTab === 'terminal' ? 'active' : ''}`}
          onClick={() => setActiveTab('terminal')}
          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderBottom: activeTab === 'terminal' ? '2px solid var(--text-primary)' : '2px solid transparent' }}
        >
          <Terminal size={14} className={activeTab === 'terminal' ? 'nx-text-primary' : 'nx-text-secondary'} />
          <span style={{ fontSize: '12px', color: activeTab === 'terminal' ? 'var(--text-primary)' : 'var(--text-secondary)' }}>Terminal</span>
        </div>
      </div>
      
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        {activeTab === 'console' && <EventConsole sessionId={sessionId} />}
        {activeTab === 'problems' && <ProblemsPanel sessionId={sessionId} />}
        {activeTab === 'terminal' && <TerminalPanel />}
      </div>
    </div>
  );
};
