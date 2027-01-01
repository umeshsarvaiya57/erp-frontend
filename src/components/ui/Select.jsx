import React from 'react';
import { ChevronDown } from 'lucide-react';
import { Label } from './Label';

export const Select = ({
  label,
  name,
  value,
  onChange,
  onBlur,
  options = [],
  error,
  required = false,
  disabled = false,
  placeholder = 'Select an option',
  size = 'md',
  className = '',
  inputClassName = '',
  ...props
}) => {
  const hasError = !!error;
  const isSmall = size === 'sm';
  const hasBaseWidth = /(?:^|\s)w-/.test(className);

  return (
    <div className={`flex flex-col min-w-0 ${hasBaseWidth ? '' : 'w-full'} ${className}`}>
      {label && (
        <Label htmlFor={name} required={required}>
          {label}
        </Label>
      )}
      <div className="relative w-full">
        <select
          id={name}
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          disabled={disabled}
          className={`
            block w-full appearance-none truncate border shadow-sm transition-colors duration-150 bg-white focus:outline-none
            ${isSmall
              ? 'h-9 rounded-lg text-[13px] pl-3 pr-8'
              : 'rounded-xl text-sm py-2.5 pl-3.5 pr-9'
            }
            ${disabled ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed' : 'text-slate-900 cursor-pointer'}
            ${hasError
              ? 'border-red-300 focus:border-red-500 focus:ring-1 focus:ring-red-500'
              : 'border-slate-300 hover:border-slate-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500'
            }
            ${inputClassName}
          `}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400 ${
            isSmall ? 'right-2.5 h-3.5 w-3.5' : 'right-3 h-4 w-4'
          }`}
        />
      </div>
      {hasError && (
        <span className="text-xs text-red-500 font-medium mt-1 ml-1">
          {error}
        </span>
      )}
    </div>
  );
};

export default Select;
