import React from 'react';
import { Search, X } from 'lucide-react';

export const SearchInput = ({
  value = '',
  onChange,
  placeholder = 'Search...',
  size = 'sm',
  className = '',
  inputClassName = '',
  ...props
}) => {
  const isSmall = size === 'sm';

  const handleClear = () => {
    if (onChange) {
      // Simulate input event change for easy integration with state/Formik
      onChange({ target: { value: '' } });
    }
  };

  return (
    <div className={`relative w-full min-w-0 ${className}`}>
      <div
        className={`absolute inset-y-0 left-0 flex items-center pointer-events-none text-slate-400 ${
          isSmall ? 'pl-3' : 'pl-3.5'
        }`}
      >
        <Search className={isSmall ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      </div>
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`block w-full rounded-lg border border-slate-300 bg-white text-slate-900 placeholder-slate-400 shadow-sm transition-colors duration-150 hover:border-slate-400 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 ${
          isSmall
            ? 'h-9 text-[13px] pl-8 pr-8'
            : 'h-10 text-sm pl-10 pr-9 rounded-xl'
        } ${inputClassName}`}
        {...props}
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          className={`absolute inset-y-0 right-0 flex items-center text-slate-400 hover:text-slate-600 transition-colors ${
            isSmall ? 'pr-2.5' : 'pr-3'
          }`}
          aria-label="Clear search"
        >
          <X className={isSmall ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
        </button>
      )}
    </div>
  );
};

export default SearchInput;
