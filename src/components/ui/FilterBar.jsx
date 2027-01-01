import React from 'react';

export const FilterBar = ({ className = '', children, ...props }) => {
  return (
    <div
      className={`bg-white rounded-xl border border-slate-200/90 shadow-sm p-2 sm:p-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 sm:gap-2 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default FilterBar;
