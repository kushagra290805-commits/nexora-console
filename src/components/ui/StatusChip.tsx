import React from 'react';

interface StatusChipProps {
  status: string;
  className?: string;
}

export const StatusChip: React.FC<StatusChipProps> = ({ status, className = '' }) => {
  let variant = 'default';
  
  if (['Completed', 'Success', 'Deployment'].includes(status)) {
    variant = 'success';
  } else if (['Review', 'Revision', 'Approval', 'Generation'].includes(status)) {
    variant = 'warning';
  } else if (['Failed', 'Cancelled', 'Error'].includes(status)) {
    variant = 'danger';
  } else if (['Active', 'In Progress'].includes(status)) {
    variant = 'primary';
  }

  return (
    <span className={`nx-status-chip nx-status-chip--${variant} ${className}`}>
      <span className="nx-status-chip__dot" />
      {status}
    </span>
  );
};
