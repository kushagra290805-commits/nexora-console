import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions }) => {
  return (
    <div >
      <div>
        <h1 >{title}</h1>
        {description && <p >{description}</p>}
      </div>
      {actions && <div >{actions}</div>}
    </div>
  );
};
