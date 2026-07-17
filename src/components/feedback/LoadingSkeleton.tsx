import React from 'react';

export const LoadingSkeleton: React.FC = () => {
  return (
    <div className="w-full space-y-4 animate-pulse">
      <div className="h-10 bg-tertiary rounded w-1/4"></div>
      <div className="space-y-2">
        <div className="h-20 bg-tertiary rounded w-full"></div>
        <div className="h-20 bg-tertiary rounded w-full"></div>
        <div className="h-20 bg-tertiary rounded w-full"></div>
      </div>
    </div>
  );
};
