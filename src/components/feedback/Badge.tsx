import React from 'react';
import '../../styles/components/badge.css';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error';
}

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className = '', variant = 'default', ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={"badge badge-" + variant + " " + className}
        {...props}
      />
    );
  }
);
Badge.displayName = 'Badge';
