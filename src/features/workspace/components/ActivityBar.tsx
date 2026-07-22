import React from 'react';
import { Files, GitBranch, Search, Blocks } from 'lucide-react';

export type SidebarView = 'explorer' | 'source-control' | 'search' | 'extensions';

interface ActivityBarProps {
  activeView: SidebarView;
  onViewChange: (view: SidebarView) => void;
}

export const ActivityBar: React.FC<ActivityBarProps> = ({ activeView, onViewChange }) => {
  return (
    <div style={{ 
      width: '48px', 
      height: '100%', 
      backgroundColor: 'var(--bg-secondary)', 
      borderRight: '1px solid var(--border-color)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      paddingTop: '8px',
      gap: '12px'
    }}>
      <div 
        className={`nx-ide-activity-item ${activeView === 'explorer' ? 'active' : ''}`}
        onClick={() => onViewChange('explorer')}
        title="Explorer"
      >
        <Files size={24} className={activeView === 'explorer' ? 'nx-text-primary' : 'nx-text-secondary'} />
      </div>
      <div 
        className={`nx-ide-activity-item ${activeView === 'source-control' ? 'active' : ''}`}
        onClick={() => onViewChange('source-control')}
        title="Source Control"
      >
        <GitBranch size={24} className={activeView === 'source-control' ? 'nx-text-primary' : 'nx-text-secondary'} />
      </div>
      <div 
        className={`nx-ide-activity-item ${activeView === 'search' ? 'active' : ''}`}
        style={{ opacity: 0.3, cursor: 'not-allowed' }}
        title="Search (Coming soon)"
      >
        <Search size={24} className="nx-text-secondary" />
      </div>
      <div 
        className={`nx-ide-activity-item ${activeView === 'extensions' ? 'active' : ''}`}
        style={{ opacity: 0.3, cursor: 'not-allowed' }}
        title="Extensions (Coming soon)"
      >
        <Blocks size={24} className="nx-text-secondary" />
      </div>
    </div>
  );
};
