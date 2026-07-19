import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onAction: (action: string) => void;
}

export const CommandPalette = ({ isOpen, onClose, onAction }: CommandPaletteProps) => {
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!isOpen) setSearch('');
  }, [isOpen]);

  if (!isOpen) return null;

  const actions = [
    { id: 'goto_dashboard', label: 'Go to Dashboard', category: 'Navigation' },
    { id: 'goto_projects', label: 'Go to Projects', category: 'Navigation' },
    { id: 'goto_settings', label: 'Go to Settings', category: 'Navigation' },
  ];

  const filtered = actions.filter(a => a.label.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="nx-cmd-overlay" onClick={onClose}>
      <div className="nx-cmd-dialog" onClick={e => e.stopPropagation()}>
        <div className="nx-cmd-header">
          <Search size={18} className="nx-cmd-icon" />
          <input 
            autoFocus
            className="nx-cmd-input"
            placeholder="Type a command or search..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="nx-cmd-body">
          {filtered.length === 0 ? (
            <div className="nx-cmd-empty">No results found.</div>
          ) : (
            <div className="nx-cmd-list">
              {filtered.map(action => (
                <button 
                  key={action.id} 
                  className="nx-cmd-item"
                  onClick={() => {
                    onAction(action.id);
                    onClose();
                  }}
                >
                  {action.label}
                  <span className="nx-cmd-category">{action.category}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
