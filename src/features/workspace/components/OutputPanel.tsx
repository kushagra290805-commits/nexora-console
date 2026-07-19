import React from 'react';

export const OutputPanel: React.FC = () => {
  return (
    <div >
      <div >[SYSTEM] Workspace starting...</div>
      <div >[SYSTEM] Container ready.</div>
      <div >[INFO] Awaiting language server initialization...</div>
    </div>
  );
};
