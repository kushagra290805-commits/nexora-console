import React from 'react';
import '../../styles/components/input.css';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1 w-full">
        {label && <label className="text-sm font-medium">{label}</label>}
        <input
          ref={ref}
          className={"input " + className}
          {...props}
        />
      </div>
    );
  }
);
Input.displayName = 'Input';
