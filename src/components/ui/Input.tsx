import React from 'react';
import '../../styles/components/input.css';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, ...props }, ref) => {
    return (
      <div >
        {label && <label >{label}</label>}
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
