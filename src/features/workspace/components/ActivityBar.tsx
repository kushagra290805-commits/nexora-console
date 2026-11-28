import React from 'react';
import { Files, GitBranch, SlidersHorizontal, Search, Blocks } from 'lucide-react';

export type SidebarView = 'explorer' | 'source-control' | 'inspector' | 'search' | 'extensions';

interface ActivityBarProps {
  activeView: SidebarView;
  onViewChange: (view: SidebarView) => void;
}

export const ActivityBar: React.FC<ActivityBarProps> = ({ activeView, onViewChange }) => {
  return (
    <div className="nx-ide-activitybar" role="toolbar" aria-label="Workspace panels">
      <button
        type="button"
        className={`nx-ide-activity-item ${activeView === 'inspector' ? 'active' : ''}`}
        onClick={() => onViewChange('inspector')}
        title="Inspector & Design Tokens"
        aria-label="Inspector"
        aria-pressed={activeView === 'inspector'}
      >
        <SlidersHorizontal size={18} />
      </button>
      <button
        type="button"
        className={`nx-ide-activity-item ${activeView === 'explorer' ? 'active' : ''}`}
        onClick={() => onViewChange('explorer')}
        title="File Explorer"
        aria-label="Explorer"
        aria-pressed={activeView === 'explorer'}
      >
        <Files size={18} />
      </button>
      <button
        type="button"
        className={`nx-ide-activity-item ${activeView === 'source-control' ? 'active' : ''}`}
        onClick={() => onViewChange('source-control')}
        title="Source Control"
        aria-label="Source Control"
        aria-pressed={activeView === 'source-control'}
      >
        <GitBranch size={18} />
      </button>
      <button
        type="button"
        className="nx-ide-activity-item"
        disabled
        title="Search (Planned)"
        aria-label="Search (Planned)"
      >
        <Search size={18} />
      </button>
      <button
        type="button"
        className="nx-ide-activity-item"
        disabled
        title="Extensions (Planned)"
        aria-label="Extensions (Planned)"
      >
        <Blocks size={18} />
      </button>
    </div>
  );
};

