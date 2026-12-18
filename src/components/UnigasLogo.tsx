import React from 'react';

export const UnigasLogo = ({ className = "w-8 h-8" }: { className?: string }) => {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Silver Shield Frame */}
      <path
        d="M50 5L90 20V50C90 75 72 92 50 98C28 92 10 75 10 50V20L50 5Z"
        fill="url(#shield-gradient)"
        stroke="#E2E8F0"
        strokeWidth="2"
      />
      {/* Inner Silver Rim */}
      <path
        d="M50 12L82 24V48C82 69 67 83 50 89C33 83 18 69 18 48V24L50 12Z"
        fill="#F8FAFC"
        stroke="#CBD5E1"
        strokeWidth="1"
      />
      
      {/* Centralized Blue Multi-layered Gas Flame */}
      {/* Outer Flame */}
      <path
        d="M50 25C50 25 70 45 70 60C70 71.0457 61.0457 80 50 80C38.9543 80 30 71.0457 30 60C30 45 50 25 50 25Z"
        fill="url(#flame-outer)"
      />
      {/* Inner Flame */}
      <path
        d="M50 40C50 40 60 55 60 65C60 70.5228 55.5228 75 50 75C44.4772 75 40 70.5228 40 65C40 55 50 40 50 40Z"
        fill="url(#flame-inner)"
      />
      {/* Core Flame */}
      <path
        d="M50 52C50 52 55 62 55 68C55 70.7614 52.7614 73 50 73C47.2386 73 45 70.7614 45 68C45 62 50 52 50 52Z"
        fill="#FFFFFF"
      />

      <defs>
        <linearGradient id="shield-gradient" x1="50" y1="5" x2="50" y2="98" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F1F5F9" />
          <stop offset="1" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id="flame-outer" x1="50" y1="25" x2="50" y2="80" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3B82F6" />
          <stop offset="1" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id="flame-inner" x1="50" y1="40" x2="50" y2="75" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60A5FA" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>
      </defs>
    </svg>
  );
};
