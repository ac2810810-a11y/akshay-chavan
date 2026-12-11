import React from 'react';

export const MedicalBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Soft clinical ambient gradients */}
      <div className="absolute -top-32 -right-24 h-[460px] w-[460px] rounded-full bg-gradient-to-br from-sky-100/70 via-cyan-50/50 to-transparent blur-3xl" />
      <div className="absolute top-1/3 -left-24 h-[380px] w-[380px] rounded-full bg-gradient-to-tr from-blue-100/60 via-sky-50/40 to-transparent blur-3xl" />

      {/* Floating Capsule 1 */}
      <svg
        viewBox="0 0 80 40"
        className="animate-float-slow absolute top-16 left-[7%] h-9 w-16 text-blue-600/20"
      >
        <g transform="rotate(-24 40 20)">
          <rect x="8" y="8" width="64" height="24" rx="12" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <path d="M40 8 L40 32" stroke="currentColor" strokeWidth="2" />
          <path d="M20 8 H40 V32 H20 A12 12 0 0 1 20 8 Z" fill="currentColor" fillOpacity="0.16" />
        </g>
      </svg>

      {/* Floating Medical Cross */}
      <svg
        viewBox="0 0 48 48"
        className="animate-float-gentle absolute top-28 right-[11%] h-10 w-10 text-cyan-600/20"
      >
        <path
          d="M19 6 H29 V19 H42 V29 H29 V42 H19 V29 H6 V19 H19 Z"
          fill="currentColor"
          fillOpacity="0.12"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>

      {/* Floating Medicine Bottle */}
      <svg
        viewBox="0 0 64 80"
        className="animate-float-gentle absolute bottom-24 left-[5%] h-14 w-12 text-blue-700/15"
      >
        <rect x="20" y="6" width="24" height="10" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
        <rect x="14" y="18" width="36" height="54" rx="8" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="2" />
        <line x1="22" y1="36" x2="42" y2="36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <line x1="32" y1="28" x2="32" y2="44" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>

      {/* Subtle DNA Helix Strand */}
      <svg
        viewBox="0 0 120 260"
        className="animate-float-slow absolute bottom-8 right-[4%] hidden h-52 w-24 text-sky-600/15 lg:block"
      >
        <path
          d="M25 10 C95 50, 95 90, 25 130 C-15 155, 95 210, 25 250"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M95 10 C25 50, 25 90, 95 130 C135 155, 25 210, 95 250"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <line x1="40" y1="30" x2="80" y2="30" stroke="currentColor" strokeWidth="1.6" />
        <line x1="58" y1="70" x2="62" y2="70" stroke="currentColor" strokeWidth="1.6" />
        <line x1="40" y1="110" x2="80" y2="110" stroke="currentColor" strokeWidth="1.6" />
        <line x1="40" y1="150" x2="80" y2="150" stroke="currentColor" strokeWidth="1.6" />
        <line x1="40" y1="210" x2="80" y2="210" stroke="currentColor" strokeWidth="1.6" />
      </svg>

      {/* Floating Capsule 2 */}
      <svg
        viewBox="0 0 80 40"
        className="animate-float-slow absolute top-1/2 left-[46%] hidden h-8 w-14 text-cyan-600/15 md:block"
      >
        <g transform="rotate(18 40 20)">
          <rect x="10" y="10" width="60" height="20" rx="10" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="40" y1="10" x2="40" y2="30" stroke="currentColor" strokeWidth="1.8" />
        </g>
      </svg>

      {/* Subtle Heartbeat ECG Horizon */}
      <svg
        viewBox="0 0 600 64"
        preserveAspectRatio="none"
        className="absolute bottom-6 left-0 h-12 w-full text-sky-500/20"
      >
        <path
          className="animate-heartbeat"
          d="M0 36 H160 L176 36 L186 18 L198 52 L212 8 L224 44 L234 36 H390 L404 36 L414 22 L424 48 L434 14 L446 42 L456 36 H600"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
