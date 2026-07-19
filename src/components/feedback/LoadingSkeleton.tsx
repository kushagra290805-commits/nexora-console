import React from 'react';

export const LoadingSkeleton: React.FC = () => {
  return (
    <div >
      <div ></div>
      <div >
        <div className="nx-loading-skeleton" ></div>
        <div ></div>
        <div ></div>
      </div>
    </div>
  );
};
