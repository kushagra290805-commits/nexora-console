import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions }) => {
  return (
    <div className="nx-page-header">
      <div className="nx-page-header-info">
        <h1 className="nx-page-title">{title}</h1>
        {description && <p className="nx-page-subtitle">{description}</p>}
      </div>
      {actions && <div className="nx-page-header-actions">{actions}</div>}
    </div>
  );
};

