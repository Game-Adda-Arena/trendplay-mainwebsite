'use client';

import { useEffect, useState } from 'react';

function getTimeUntilIstMidnight() {
  const istMs = (Date.now() + 19800000) % 86400000;
  const diff = Math.max(0, 86400000 - istMs);
  const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
  const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export default function DailyCountdown() {
  const [label, setLabel] = useState(() => getTimeUntilIstMidnight());

  useEffect(() => {
    setLabel(getTimeUntilIstMidnight());
    const id = setInterval(() => setLabel(getTimeUntilIstMidnight()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span suppressHydrationWarning style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--lime)', fontWeight: 700 }}>
      {label}
    </span>
  );
}
