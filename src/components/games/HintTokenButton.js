'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { readEconomy, consumeHint } from '@/lib/economy';
import Icon from '@/components/Icon';

export default function HintTokenButton({ slug, getClue, disabled = false, maxSteps = 3 }) {
  const [count, setCount] = useState(0);
  const [clues, setClues] = useState([]);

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

  const canUseMore = count > 0 && clues.length < maxSteps;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, marginBottom: 10 }}>
      {clues.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
          {clues.map((c, idx) => (
            <span key={idx} className="pill pill-compact active" style={{ gap: 8, fontSize: '0.8rem' }}>
              <Icon name="ui-hint" size={16} alt="" />
              <span>Hint {idx + 1}: {c}</span>
            </span>
          ))}
        </div>
      )}
      {canUseMore ? (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ minHeight: 36, fontSize: '0.78rem', gap: 8 }}
          onClick={() => {
            const res = consumeHint(slug);
            if (res.ok) {
              setCount(res.remaining);
              const nextStep = clues.length + 1;
              const clueText = typeof getClue === 'function' ? getClue(nextStep) : 'Clue unlocked!';
              setClues((prev) => [...prev, clueText]);
            }
          }}
        >
          <Icon name="ui-hint" size={18} alt="" />
          <span>{clues.length > 0 ? `Next hint (${count} left)` : `Use hint (${count} left)`}</span>
        </button>
      ) : count === 0 ? (
        <Link href="/shop" className="muted" style={{ fontSize: '0.76rem', textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Icon name="ui-hint" size={16} alt="" />
          <span>0 hints left · Get more in Shop</span>
        </Link>
      ) : null}
    </div>
  );
}
