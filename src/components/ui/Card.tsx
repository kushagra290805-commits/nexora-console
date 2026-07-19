import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className = '', elevated = false, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`nx-card ${elevated ? 'nx-card--elevated' : ''} ${className}`}
        {...props}
      />
    );
  }
);
Card.displayName = 'Card';
