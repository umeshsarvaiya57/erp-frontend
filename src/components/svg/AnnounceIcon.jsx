import React from 'react';

export const AnnounceIcon = ({ className = 'h-4 w-4', ...props }) => (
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
    <path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1Z" />
    <path d="M16 9a5 5 0 0 1 0 6" />
    <path d="M19.5 6.5a9 9 0 0 1 0 11" />
  </svg>
);

export default AnnounceIcon;
