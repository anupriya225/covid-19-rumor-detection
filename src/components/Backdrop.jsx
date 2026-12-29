import React from 'react';

export default function Backdrop() {
  return (
    <div className="site-backdrop" aria-hidden="true">
      <div className="site-dot-grid" />
      <div className="site-orb site-orb-1" />
      <div className="site-orb site-orb-2" />
      <div className="site-orb site-orb-3" />
      <svg
        className="site-bg-waves"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M-60 220 C 260 120, 520 340, 860 230 C 1180 125, 1340 260, 1520 190"
          stroke="url(#waveGrad1)"
          strokeWidth="2.5"
          opacity="0.45"
        />
        <path
          d="M-40 640 C 280 560, 580 760, 920 620 C 1180 515, 1320 660, 1500 580"
          stroke="url(#waveGrad2)"
          strokeWidth="2"
          opacity="0.38"
        />
        {/* Subtle verification signal pulse line */}
        <path
          d="M0 450 L360 450 L395 450 L415 410 L435 488 L458 395 L480 465 L505 450 L980 450 L1015 450 L1035 422 L1055 478 L1078 408 L1100 450 L1440 450"
          stroke="#0d9488"
          strokeWidth="1.6"
          opacity="0.18"
        />
        <defs>
          <linearGradient id="waveGrad1" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#14b8a6" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#0f2744" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id="waveGrad2" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#0d9488" stopOpacity="0.2" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
