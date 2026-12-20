'use client';

import { PRESET_AVATARS } from '@/lib/storage';
import Icon from './Icon';

export default function Avatar({ value = '🎮', size = 40, className = '', style }) {
  const preset = PRESET_AVATARS.find((p) => p.emoji === value || p.id === value);
  if (preset?.image) {
    return <Icon name={preset.image} size={size} alt={preset.label} className={className} style={style} />;
  }
  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        fontSize: Math.max(14, Math.round(size * 0.65)),
        lineHeight: 1,
        flexShrink: 0,
        ...style
      }}
    >
      {value || '🎮'}
    </span>
  );
}
