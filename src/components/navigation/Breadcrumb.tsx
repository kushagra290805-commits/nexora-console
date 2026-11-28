import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export const Breadcrumb: React.FC<{ items: BreadcrumbItem[] }> = ({ items }) => {
  return (
    <nav aria-label="breadcrumb" className="nx-breadcrumb">
      {items.map((item, index) => (
        <React.Fragment key={index}>
          {item.href ? (
            <Link to={item.href} className="nx-breadcrumb-link">{item.label}</Link>
          ) : (
            <span className="nx-breadcrumb-current">{item.label}</span>
          )}
          {index < items.length - 1 && <ChevronRight size={14} className="nx-breadcrumb-sep" />}
        </React.Fragment>
      ))}
    </nav>
  );
};

