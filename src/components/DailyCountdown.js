'use client';

import { useEffect, useState } from 'react';

function getTimeUntilIstMidnight() {
  const now = new Date();
  const istNow = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const next = new Date(istNow);
  next.setHours(24, 0, 0, 0);
  const diff = Math.max(0, next.getTime() - istNow.getTime());
  const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
  const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export default function DailyCountdown() {
  const [label, setLabel] = useState('--:--:--');

  useEffect(() => {
    setLabel(getTimeUntilIstMidnight());
    const id = setInterval(() => setLabel(getTimeUntilIstMidnight()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--lime)', fontWeight: 700 }}>
      {label} IST
    </span>
  );
}
