import React from 'react';

interface StatusBadgeProps {
  status: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const getStatusColor = (s: string) => {
    switch (s.toLowerCase()) {
      case 'active':
      case 'live':
      case 'ready':
        return 'bg-green-500/10 text-green-500 border border-green-500/20';
      case 'archived':
      case 'terminated':
      case 'offline':
      case 'disconnected':
        return 'bg-red-500/10 text-red-500 border border-red-500/20';
      case 'draft':
      case 'initializing':
      case 'syncing':
      case 'building':
        return 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20';
      default:
        return 'bg-gray-500/10 text-gray-400 border border-gray-500/20';
    }
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(status)}`}>
      {status}
    </span>
  );
};
