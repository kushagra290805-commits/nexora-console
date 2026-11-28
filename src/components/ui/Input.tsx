import React from 'react';
import '../../styles/components/input.css';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, ...props }, ref) => {
    return (
      <div className="nx-input-field" style={{ width: '100%' }}>
        {label && <label className="nx-form-label">{label}</label>}
        <input
          ref={ref}
          className={`input ${className}`.trim()}
          {...props}
        />
      </div>
    );
  }
);
Input.displayName = 'Input';

