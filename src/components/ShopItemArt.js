'use client';

import { useState } from 'react';

export function ShopFallbackSvg({ itemId }) {
  if (itemId.startsWith('marble-')) {
    const palette = {
      'marble-neon': ['#FF9AD5', '#FF2EA6', '#6D28D9'],
      'marble-gold': ['#FEF08A', '#F59E0B', '#92400E'],
      'marble-fire': ['#FDBA74', '#EF4444', '#7F1D1D'],
      'marble-emoji': ['#FEF08A', '#FACC15', '#B45309']
    }[itemId] || ['#BAE6FD', '#00E5FF', '#0369A1'];

    return (
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <radialGradient id={`m-${itemId}`} cx="32%" cy="28%" r="72%">
            <stop offset="0%" stopColor={palette[0]} />
            <stop offset="55%" stopColor={palette[1]} />
            <stop offset="100%" stopColor={palette[2]} />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="24" fill={`url(#m-${itemId})`} stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
        <ellipse cx="23" cy="21" rx="6" ry="3.5" transform="rotate(-28 23 21)" fill="rgba(255,255,255,0.75)" />
        {itemId === 'marble-emoji' && (
          <g fill="#1E1B4B">
            <rect x="20" y="25" width="10" height="6" rx="2" />
            <rect x="34" y="25" width="10" height="6" rx="2" />
            <line x1="30" y1="27" x2="34" y2="27" stroke="#1E1B4B" strokeWidth="2" />
            <path d="M23 38 Q32 45 41 38" fill="none" stroke="#1E1B4B" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}
      </svg>
    );
  }

  if (itemId.startsWith('board-')) {
    const theme = {
      'board-dark': { bg: '#0E0B1A', line: 'rgba(255,255,255,0.28)', accent: '#A855F7' },
      'board-cyber': { bg: '#071324', line: '#00E5FF', accent: '#FF2EA6' },
      'board-wood': { bg: '#5A341B', line: '#D97706', accent: '#FDE047' }
    }[itemId] || { bg: '#110F1A', line: '#FFFFFF', accent: '#FF2EA6' };

    return (
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <rect x="8" y="8" width="48" height="48" rx="8" fill={theme.bg} stroke={theme.accent} strokeWidth="2.5" />
        <line x1="24" y1="8" x2="24" y2="56" stroke={theme.line} strokeWidth="1.5" />
        <line x1="40" y1="8" x2="40" y2="56" stroke={theme.line} strokeWidth="1.5" />
        <line x1="8" y1="24" x2="56" y2="24" stroke={theme.line} strokeWidth="1.5" />
        <line x1="8" y1="40" x2="56" y2="40" stroke={theme.line} strokeWidth="1.5" />
        <circle cx="32" cy="32" r="4" fill={theme.accent} />
      </svg>
    );
  }

  if (itemId === 'hint-lock-code') {
    return (
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="23" cy="32" r="11" fill="none" stroke="#FACC15" strokeWidth="4" />
        <line x1="34" y1="32" x2="54" y2="32" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
        <line x1="46" y1="32" x2="46" y2="41" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
        <line x1="52" y1="32" x2="52" y2="39" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (itemId === 'hint-emoji-film') {
    return (
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <rect x="12" y="24" width="40" height="28" rx="5" fill="#1E1B4B" stroke="#00E5FF" strokeWidth="2.2" />
        <polygon points="12,24 52,24 48,14 16,14" fill="#FF2EA6" />
        <text x="32" y="44" textAnchor="middle" fill="#FDE047" fontSize="18" fontWeight="900">?</text>
      </svg>
    );
  }

  // Default: hint-shabd-guess lightbulb
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 10a14 14 0 0 0-8 25.5V41h16v-5.5A14 14 0 0 0 32 10z" fill="#4ADE80" stroke="#FDE047" strokeWidth="2.2" />
      <rect x="25" y="43" width="14" height="4" rx="2" fill="#CBD5E1" />
      <rect x="27" y="49" width="10" height="4" rx="2" fill="#94A3B8" />
    </svg>
  );
}

const AVAILABLE_SHOP_ART = new Set(['marble-neon', 'marble-gold', 'marble-fire']);

export default function ShopItemArt({ item }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed || !AVAILABLE_SHOP_ART.has(item.id)) {
    return <ShopFallbackSvg itemId={item.id} />;
  }

  return (
    <img
      src={`/artwork/shop/${item.id}.jpg`}
      alt={item.name}
      width="72"
      height="72"
      style={{ width: 68, height: 68, objectFit: 'cover', borderRadius: 99 }}
      loading="lazy"
      onError={() => setImgFailed(true)}
    />
  );
}
