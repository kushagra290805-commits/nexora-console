import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export const Drawer = ({ isOpen, onClose, title, children }: DrawerProps) => {
  if (!isOpen) return null;

  return (
    <div className="nx-drawer-overlay">
      <div className="nx-drawer">
        <div className="nx-drawer-header">
          <h2 className="nx-drawer-title">{title}</h2>
          <button onClick={onClose} className="nx-drawer-close">
            <X size={18} />
          </button>
        </div>
        <div className="nx-drawer-body">
          {children}
        </div>
      </div>
    </div>
  );
};
