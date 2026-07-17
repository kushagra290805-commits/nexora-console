import React from 'react';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export const Breadcrumb: React.FC<{ items: BreadcrumbItem[] }> = ({ items }) => {
  return (
    <nav aria-label="breadcrumb" className="flex items-center space-x-2 text-sm text-text-secondary">
      {items.map((item, index) => (
        <React.Fragment key={index}>
          {item.href ? (
            <a href={item.href} className="hover:text-text-primary transition-colors">{item.label}</a>
          ) : (
            <span className="text-text-primary">{item.label}</span>
          )}
          {index < items.length - 1 && <ChevronRight size={14} />}
        </React.Fragment>
      ))}
    </nav>
  );
};
