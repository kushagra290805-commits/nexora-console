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
    <div style={{ width: String(progress) + '%' }} />
  </div>
);

export const EmptyState: React.FC<{ icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode }> = ({ icon, title, description, action }) => (
  <div >
    {icon && <div >{icon}</div>}
    <h3 >{title}</h3>
    {description && <p >{description}</p>}
    {action && <div>{action}</div>}
  </div>
);
