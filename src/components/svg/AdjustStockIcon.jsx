import React from 'react';

export const AdjustStockIcon = ({ className = 'h-4 w-4', ...props }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M21 8l-9-5-9 5v8l9 5 9-5V8Z" />
    <path d="M3.3 8L12 13l8.7-5" />
    <path d="M12 22V13" />
  </svg>
);

export default AdjustStockIcon;
