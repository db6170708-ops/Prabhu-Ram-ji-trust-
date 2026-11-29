import React from 'react';

export const SacredArchIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M16 3L18.2 7.2H22L16 11L10 7.2H13.8L16 3Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M6 27V15.5C6 12.2 10.5 9.8 16 9.8C21.5 9.8 26 12.2 26 15.5V27"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M11.5 27V18.5C11.5 16.4 13.5 15 16 15C18.5 15 20.5 16.4 20.5 18.5V27"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path d="M4 27H28" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const AshramShelterIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M4 14L16 5L28 14"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M7 12.5V26.5H25V12.5" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M13 26.5V19H19V26.5" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M3 26.5H29" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
