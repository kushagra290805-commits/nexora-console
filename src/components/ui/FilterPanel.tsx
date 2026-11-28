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
    <div className={`nx-filter-group ${className}`.trim()} role="group" aria-label="Filter status">
      <button
        type="button"
        onClick={() => onFilterChange(null)}
        className={`nx-filter-btn ${activeFilter === null ? 'is-active' : ''}`}
      >
        All
      </button>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onFilterChange(opt.value)}
          className={`nx-filter-btn ${activeFilter === opt.value ? 'is-active' : ''}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
};

