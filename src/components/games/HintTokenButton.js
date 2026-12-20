'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { readEconomy, consumeHint } from '@/lib/economy';

export default function HintTokenButton({ slug, getClue, disabled = false }) {
  const [count, setCount] = useState(0);
  const [revealed, setRevealed] = useState('');

  useEffect(() => {
    const sync = () => {
      const eco = readEconomy();
      setCount(eco.hints?.[slug] || 0);
    };
    sync();
    window.addEventListener('trendplay:economy-updated', sync);
    return () => window.removeEventListener('trendplay:economy-updated', sync);
  }, [slug]);

  if (disabled) return null;

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
      {revealed ? (
        <span className="pill active" style={{ fontSize: '0.78rem' }}>💡 Hint: {revealed}</span>
      ) : count > 0 ? (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ minHeight: 36, fontSize: '0.78rem' }}
          onClick={() => {
            const res = consumeHint(slug);
            if (res.ok) {
              setCount(res.remaining);
              setRevealed(typeof getClue === 'function' ? getClue() : 'Clue unlocked!');
            }
          }}
        >
          💡 Use hint ({count} left)
        </button>
      ) : (
        <Link href="/shop" className="muted" style={{ fontSize: '0.76rem', textDecoration: 'underline' }}>
          0 hints left · Get more in Shop
        </Link>
      )}
    </div>
  );
}
