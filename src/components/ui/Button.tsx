import React from 'react';
import '../../styles/components/button.css';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={"btn btn-" + variant + " " + className}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
