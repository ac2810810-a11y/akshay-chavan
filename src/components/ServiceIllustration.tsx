import React from 'react';

interface ServiceIllustrationProps {
  illustrationKey: string;
}

export const ServiceIllustration: React.FC<ServiceIllustrationProps> = ({ illustrationKey }) => {
  switch (illustrationKey) {
    case 'acne':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" className="fill-sky-50 stroke-sky-200" strokeWidth="1.5" />
          <path d="M18 40 C24 34, 40 34, 46 40" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="26" cy="24" r="3.5" className="fill-blue-600/20 stroke-blue-600" strokeWidth="1.8" />
          <circle cx="38" cy="22" r="2.5" className="fill-cyan-500/25 stroke-cyan-600" strokeWidth="1.8" />
          <path d="M32 14 V19 M44 30 H48" stroke="#0ea5e9" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'allergy':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" className="fill-blue-50 stroke-blue-200" strokeWidth="1.5" />
          <path d="M32 15 L45 21 V32 C45 40.5 39 46.5 32 49 C25 46.5 19 40.5 19 32 V21 Z" className="fill-white stroke-blue-600" strokeWidth="2" />
          <path d="M32 25 V37 M26 31 H38" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'eczema':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" className="fill-cyan-50 stroke-cyan-200" strokeWidth="1.5" />
          <path d="M16 32 C22 25, 42 25, 48 32" fill="none" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 40 C22 33, 42 33, 48 40" fill="none" stroke="#0ea5e9" strokeWidth="2" strokeLinecap="round" />
          <path d="M32 16 C35 20, 36 22, 32 24 C28 22, 29 20, 32 16 Z" className="fill-sky-500/30 stroke-sky-600" strokeWidth="1.6" />
        </svg>
      );
    case 'hair':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" className="fill-sky-50 stroke-sky-200" strokeWidth="1.5" />
          <path d="M18 44 H46" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
          <path d="M25 44 C25 32, 22 24, 24 16" fill="none" stroke="#1d4ed8" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M32 44 C32 30, 33 22, 32 14" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M39 44 C39 32, 42 24, 40 16" fill="none" stroke="#0ea5e9" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'dandruff':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" className="fill-blue-50 stroke-blue-200" strokeWidth="1.5" />
          <path d="M18 39 C23 30, 41 30, 46 39" fill="none" stroke="#1d4ed8" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="24" cy="23" r="2" className="fill-sky-500" />
          <circle cx="33" cy="19" r="2.2" className="fill-blue-600" />
          <circle cx="41" cy="24" r="1.8" className="fill-cyan-500" />
          <path d="M29 44 H35" stroke="#0ea5e9" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'pigmentation':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" className="fill-cyan-50 stroke-cyan-200" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="11" className="fill-white stroke-blue-600" strokeWidth="2" />
          <path d="M32 21 A11 11 0 0 1 32 43 Z" className="fill-sky-200" />
          <path d="M32 15 V17 M32 47 V49 M15 32 H17 M47 32 H49" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'sensitive':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" className="fill-sky-50 stroke-sky-200" strokeWidth="1.5" />
          <path d="M32 17 C38 25, 42 30, 42 36 A10 10 0 1 1 22 36 C22 30, 26 25, 32 17 Z" className="fill-white stroke-cyan-600" strokeWidth="2" />
          <path d="M28 37 A4 4 0 0 0 32 41" fill="none" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'infection':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" className="fill-blue-50 stroke-blue-200" strokeWidth="1.5" />
          <circle cx="30" cy="30" r="10" className="fill-white stroke-blue-600" strokeWidth="2" />
          <line x1="37" y1="37" x2="46" y2="46" stroke="#1d4ed8" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="30" cy="30" r="3" className="fill-cyan-500/35 stroke-cyan-600" strokeWidth="1.5" />
        </svg>
      );
    case 'advice':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" className="fill-cyan-50 stroke-cyan-200" strokeWidth="1.5" />
          <path d="M18 22 H46 V39 H28 L20 45 V39 H18 Z" className="fill-white stroke-blue-600" strokeWidth="2" strokeLinejoin="round" />
          <path d="M26 30.5 H38 M32 25.5 V35.5" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'general':
    default:
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" className="fill-sky-50 stroke-sky-200" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="13" className="fill-white stroke-blue-600" strokeWidth="2" />
          <path d="M32 25 V39 M25 32 H39" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
  }
};
