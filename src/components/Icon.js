'use client';

import { useState } from 'react';
import { ICONS, getIconUrls } from '@/lib/icons';

export default function Icon({
  name,
  size = 24,
  alt = '',
  priority = false,
  className = '',
  style
}) {
  const [failed, setFailed] = useState(false);
  const entry = ICONS[name];
  const urls = getIconUrls(name, size);
  const decorative = alt === '';

  if (!entry || !urls || failed) {
    return (
      <span
        aria-hidden={decorative || undefined}
        className={className}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: size,
          height: size,
          fontSize: Math.max(12, Math.round(size * 0.72)),
          lineHeight: 1,
          flexShrink: 0,
          ...style
        }}
      >
        {entry?.emoji || '🎮'}
      </span>
    );
  }

  return (
    <img
      src={urls.src}
      srcSet={urls.srcSet}
      alt={alt}
      aria-hidden={decorative || undefined}
      width={size}
      height={size}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={`tp-icon-img ${className}`}
      style={{
        width: size,
        height: size,
        objectFit: 'cover',
        borderRadius: '20%',
        flexShrink: 0,
        display: 'inline-block',
        ...style
      }}
    />
  );
}
