'use client';

import React, { useId } from 'react';

interface KickerRosetteProps {
  className?: string;
}

export default function KickerRosette({ className = 'kick-ornament' }: KickerRosetteProps) {
  const gradId = useId().replace(/:/g, '');

  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#DFBF78" />
          <stop offset="50%" stopColor="#B68F47" />
          <stop offset="100%" stopColor="#856328" />
        </linearGradient>
      </defs>
      <path
        d="M12 1.8C14.2 5.1 14.8 7.5 12 10.6C9.2 7.5 9.8 5.1 12 1.8Z"
        fill={`url(#${gradId})`}
        stroke="#7B5B23"
        strokeWidth="0.6"
      />
      <path
        d="M12 22.2C9.8 18.9 9.2 16.5 12 13.4C14.8 16.5 14.2 18.9 12 22.2Z"
        fill={`url(#${gradId})`}
        stroke="#7B5B23"
        strokeWidth="0.6"
      />
      <path
        d="M1.8 12C5.1 9.8 7.5 9.2 10.6 12C7.5 14.8 5.1 14.2 1.8 12Z"
        fill={`url(#${gradId})`}
        stroke="#7B5B23"
        strokeWidth="0.6"
      />
      <path
        d="M22.2 12C18.9 14.2 16.5 14.8 13.4 12C16.5 9.2 18.9 9.8 22.2 12Z"
        fill={`url(#${gradId})`}
        stroke="#7B5B23"
        strokeWidth="0.6"
      />
      <circle cx="12" cy="12" r="1.5" fill="#DFBF78" stroke="#7B5B23" strokeWidth="0.6" />
    </svg>
  );
}
