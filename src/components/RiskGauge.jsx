import React from 'react';

export default function RiskGauge({ probability = 0, color = '#0d9488', label = 'Rumor Score' }) {
  const clamped = Math.max(0, Math.min(1, probability));
  const pct = Math.round(clamped * 1000) / 10;
  const radius = 68;
  const stroke = 13;
  const normR = radius - stroke / 2;
  const circumference = 2 * Math.PI * normR;
  const offset = circumference - clamped * circumference;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg width={radius * 2} height={radius * 2} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={radius}
          cy={radius}
          r={normR}
          fill="transparent"
          stroke="#e2e8f0"
          strokeWidth={stroke}
        />
        <circle
          cx={radius}
          cy={radius}
          r={normR}
          fill="transparent"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.3s ease' }}
        />
      </svg>
      <div
        style={{
          marginTop: -radius - 22,
          marginBottom: radius - 22,
          textAlign: 'center',
          position: 'relative',
        }}
      >
        <div style={{ fontSize: '1.75rem', fontWeight: 800, color, lineHeight: 1.05 }}>
          {pct}%
        </div>
        <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginTop: 2 }}>
          {label}
        </div>
      </div>
    </div>
  );
}
