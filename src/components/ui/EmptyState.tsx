import type { ReactNode } from 'react';

export const EmptyState = ({ children }: { children: ReactNode }) => {
  return (
    <div className="nx-empty-state">
      {children}
    </div>
  );
};
