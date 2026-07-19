import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export const Dialog = ({ isOpen, onClose, title, children }: DialogProps) => {
  if (!isOpen) return null;

  return (
    <div className="nx-dialog-overlay">
      <div className="nx-dialog">
        <div className="nx-dialog-header">
          <h2 className="nx-dialog-title">{title}</h2>
          <button onClick={onClose} className="nx-dialog-close">
            <X size={18} />
          </button>
        </div>
        <div className="nx-dialog-body">
          {children}
        </div>
      </div>
    </div>
  );
};
