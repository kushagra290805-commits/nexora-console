import React from 'react';
import '../../styles/components/feedback.css';

export const LoadingSpinner: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={"loading-spinner " + className} role="status" aria-label="Loading..." />
);

export const LoadingSkeleton: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className = '', style }) => (
  <div className={"skeleton " + className} style={style} aria-hidden="true" />
);

export const ProgressBar: React.FC<{ progress: number; className?: string }> = ({ progress, className = '' }) => (
  <div className={"progress-bar " + className} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
    <div className="progress-bar-fill" style={{ width: String(progress) + '%' }} />
  </div>
);

export const EmptyState: React.FC<{ icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode }> = ({ icon, title, description, action }) => (
  <div className="empty-state">
    {icon && <div className="mb-4">{icon}</div>}
    <h3 className="text-lg font-semibold mb-2">{title}</h3>
    {description && <p className="text-sm mb-4">{description}</p>}
    {action && <div>{action}</div>}
  </div>
);
