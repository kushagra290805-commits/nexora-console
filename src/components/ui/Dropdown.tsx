import React, { useState, useRef, useEffect } from 'react';
import type { ReactNode } from 'react';

interface DropdownProps {
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
}

export const Dropdown = ({ trigger, children, className = '' }: DropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`nx-dropdown ${className}`} ref={ref}>
      <div className="nx-dropdown-trigger" onClick={() => setIsOpen(!isOpen)}>
        {trigger}
      </div>
      {isOpen && (
        <div className="nx-dropdown-menu">
          {React.Children.map(children, child => {
            if (React.isValidElement(child)) {
              const childElement = child as React.ReactElement<any>;
              return React.cloneElement(childElement, {
                onClick: (...args: any[]) => {
                  setIsOpen(false);
                  if (childElement.props.onClick) childElement.props.onClick(...args);
                }
              } as any);
            }
            return child;
          })}
        </div>
      )}
    </div>
  );
};

export const DropdownItem = ({ children, onClick, className = '' }: any) => {
  return (
    <button className={`nx-dropdown-item ${className}`} onClick={onClick}>
      {children}
    </button>
  );
};
