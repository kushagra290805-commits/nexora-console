import React from 'react';
import { X, ChevronDown, ChevronRight, type LucideIcon } from 'lucide-react';

interface PanelHeaderProps {
  title: string;
  icon?: LucideIcon;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onClose?: () => void;
}

export const PanelHeader: React.FC<PanelHeaderProps> = ({
  title,
  icon: Icon,
  isExpanded = true,
  onToggleExpand,
  onClose,
}) => {
  return (
    <div className="flex items-center justify-between px-3 py-2 bg-secondary border-b border-border-default select-none">
      <div 
        className="flex items-center gap-2 cursor-pointer flex-1"
        onClick={onToggleExpand}
      >
        {onToggleExpand && (
          <span className="text-text-secondary hover:text-text-primary">
            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </span>
        )}
        {Icon && <Icon size={16} className="text-text-secondary" />}
        <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{title}</span>
      </div>
      
      {onClose && (
        <button 
          onClick={onClose}
          className="text-text-secondary hover:text-text-primary p-1 rounded hover:bg-tertiary"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
};
