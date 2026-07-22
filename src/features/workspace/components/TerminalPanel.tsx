import React from 'react';
import { Terminal } from 'lucide-react';

export const TerminalPanel: React.FC = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-tertiary)', backgroundColor: 'var(--bg-secondary)' }}>
        <Terminal size={32} className="nx-mb-2 opacity-50" />
        <span style={{ fontSize: '13px' }}>Runtime log streaming is not yet available.</span>
      </div>
    </div>
  );
};
