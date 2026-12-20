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
      <svg width="84" height="84" viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <radialGradient id={`m-${itemId}`} cx="32%" cy="28%" r="72%">
            <stop offset="0%" stopColor={palette[0]} />
            <stop offset="55%" stopColor={palette[1]} />
            <stop offset="100%" stopColor={palette[2]} />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="24" fill={`url(#m-${itemId})`} stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
        <ellipse cx="23" cy="21" rx="6" ry="3.5" transform="rotate(-28 23 21)" fill="rgba(255,255,255,0.75)" />
      </svg>
    );
  }

  if (itemId.startsWith('board-')) {
    const theme = {
      'board-dark': { bg: '#161324', grid: '#312A4C', border: '#6D28D9' },
      'board-cyber': { bg: '#081826', grid: '#00E5FF', border: '#FF2EA6' },
      'board-wood': { bg: '#4E311A', grid: '#C49A6C', border: '#FDE047' }
    }[itemId] || { bg: '#161324', grid: '#312A4C', border: '#6D28D9' };

    return (
      <svg width="84" height="84" viewBox="0 0 64 64" aria-hidden="true">
        <rect x="8" y="8" width="48" height="48" rx="10" fill={theme.bg} stroke={theme.border} strokeWidth="2.4" />
        <line x1="24" y1="10" x2="24" y2="54" stroke={theme.grid} strokeOpacity="0.65" strokeWidth="1.6" />
        <line x1="40" y1="10" x2="40" y2="54" stroke={theme.grid} strokeOpacity="0.65" strokeWidth="1.6" />
        <line x1="10" y1="24" x2="54" y2="24" stroke={theme.grid} strokeOpacity="0.65" strokeWidth="1.6" />
        <line x1="10" y1="40" x2="54" y2="40" stroke={theme.grid} strokeOpacity="0.65" strokeWidth="1.6" />
      </svg>
    );
  }

  if (itemId === 'hint-lock-code') {
    return (
      <svg width="84" height="84" viewBox="0 0 64 64" aria-hidden="true">
        <rect x="18" y="28" width="28" height="22" rx="6" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2" />
        <path d="M24 28v-6a8 8 0 0 1 16 0v6" fill="none" stroke="#00E5FF" strokeWidth="3" strokeLinecap="round" />
        <circle cx="32" cy="39" r="3" fill="#07060B" />
      </svg>
    );
  }

  if (itemId === 'hint-emoji-film') {
    return (
      <svg width="84" height="84" viewBox="0 0 64 64" aria-hidden="true">
        <rect x="12" y="22" width="40" height="28" rx="6" fill="#FF2EA6" stroke="#FF9AD5" strokeWidth="2" />
        <path d="M12 22l40-6-4-8-36 6z" fill="#00E5FF" />
      </svg>
    );
  }

  return (
    <svg width="84" height="84" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 10a14 14 0 0 0-8 25.5V41h16v-5.5A14 14 0 0 0 32 10z" fill="#4ADE80" stroke="#FDE047" strokeWidth="2.2" />
      <rect x="25" y="43" width="14" height="4" rx="2" fill="#CBD5E1" />
      <rect x="27" y="49" width="10" height="4" rx="2" fill="#94A3B8" />
    </svg>
  );
}

export default function ShopItemArt({ item, size = 84 }) {
  const [remoteFailed, setRemoteFailed] = useState(false);
  const [localFailed, setLocalFailed] = useState(false);

  const localFallback =
    item.category === 'cardback' || item.id.startsWith('jk-back-')
      ? `/artwork/games/jackaroo/${item.id}.webp`
      : item.category === 'avatar' || item.id.startsWith('avatar-')
        ? `/artwork/avatars/${item.id}-192.webp`
        : `/artwork/shop/${item.id}.jpg`;

  const src =
    item.imageUrl && !remoteFailed
      ? item.imageUrl
      : !localFailed
        ? localFallback
        : null;

  if (!src) {
    return <ShopFallbackSvg itemId={item.id} />;
  }

  return (
    <img
      src={src}
      alt={item.name}
      width={size}
      height={size}
      style={{ width: size, height: size, objectFit: 'cover', borderRadius: '20%' }}
      loading="lazy"
      onError={() => {
        if (item.imageUrl && !remoteFailed) setRemoteFailed(true);
        else setLocalFailed(true);
      }}
    />
  );
}
