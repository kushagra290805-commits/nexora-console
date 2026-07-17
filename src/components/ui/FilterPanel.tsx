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

export const FilterPanel: React.FC<FilterPanelProps> = ({ options, activeFilter, onFilterChange, className = '' }) => {
  return (
    <div className={`flex items-center gap-2 overflow-x-auto pb-2 ${className}`}>
      <button
        onClick={() => onFilterChange(null)}
        className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
          activeFilter === null
            ? 'bg-primary text-white border-transparent'
            : 'bg-tertiary text-text-secondary border border-border-default hover:text-text-primary'
        }`}
      >
        All
      </button>
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onFilterChange(opt.value)}
          className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
            activeFilter === opt.value
              ? 'bg-primary text-white border-transparent'
              : 'bg-tertiary text-text-secondary border border-border-default hover:text-text-primary'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
};
