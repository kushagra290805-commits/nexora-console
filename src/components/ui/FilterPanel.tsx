import React from 'react';

interface FilterOption {
  label: string;
  value: string;
}

interface FilterPanelProps {
  options: FilterOption[];
  activeFilter: string | null;
  onFilterChange: (val: string | null) => void;
  className?: string;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({ options, onFilterChange }) => {
  return (
    <div >
      <button
        onClick={() => onFilterChange(null)}
        
      >
        All
      </button>
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onFilterChange(opt.value)}
          
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
};
