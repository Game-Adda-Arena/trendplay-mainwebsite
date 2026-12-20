'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { readEconomy, consumeHint } from '@/lib/economy';
import Icon from '@/components/Icon';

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
        <span className="pill pill-compact active" style={{ gap: 8, fontSize: '0.8rem' }}>
          <Icon name="ui-hint" size={18} alt="" />
          <span>Hint: {revealed}</span>
        </span>
      ) : count > 0 ? (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ minHeight: 36, fontSize: '0.78rem', gap: 8 }}
          onClick={() => {
            const res = consumeHint(slug);
            if (res.ok) {
              setCount(res.remaining);
              setRevealed(typeof getClue === 'function' ? getClue() : 'Clue unlocked!');
            }
          }}
        >
          <Icon name="ui-hint" size={18} alt="" />
          <span>Use hint ({count} left)</span>
        </button>
      ) : (
        <Link href="/shop" className="muted" style={{ fontSize: '0.76rem', textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Icon name="ui-hint" size={16} alt="" />
          <span>0 hints left · Get more in Shop</span>
        </Link>
      )}
    </div>
  );
}
