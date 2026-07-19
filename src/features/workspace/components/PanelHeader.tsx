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
    <div >
      <div 
        
        onClick={onToggleExpand}
      >
        {onToggleExpand && (
          <span >
            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </span>
        )}
        {Icon && <Icon size={16}  />}
        <span >{title}</span>
      </div>
      
      {onClose && (
        <button 
          onClick={onClose}
          
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
};
