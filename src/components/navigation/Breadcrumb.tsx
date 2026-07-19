import React from 'react';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export const Breadcrumb: React.FC<{ items: BreadcrumbItem[] }> = ({ items }) => {
  return (
    <nav aria-label="breadcrumb" >
      {items.map((item, index) => (
        <React.Fragment key={index}>
          {item.href ? (
            <a href={item.href} >{item.label}</a>
          ) : (
            <span >{item.label}</span>
          )}
          {index < items.length - 1 && <ChevronRight size={14} />}
        </React.Fragment>
      ))}
    </nav>
  );
};
