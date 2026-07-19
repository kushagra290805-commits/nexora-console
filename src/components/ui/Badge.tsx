import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'outline';
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className = '', variant = 'default', ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={`nx-badge nx-badge--${variant} ${className}`}
        {...props}
      />
    );
  }
);
Badge.displayName = 'Badge';
