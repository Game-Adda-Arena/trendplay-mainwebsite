'use client';

import { useState } from 'react';

export default function GameResultBanner({ won, score, answer, shareText, onRestart }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const text = shareText || `GAMEADDA ARENA — ${won ? 'Victory' : 'Played'} | Score: ${score}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="result-banner" style={{ borderColor: won ? 'rgba(197, 243, 106, 0.45)' : 'rgba(248, 113, 113, 0.4)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '1.35rem', fontWeight: 700, color: won ? 'var(--lime)' : 'var(--danger)' }}>
            {won ? 'ARENA VICTORY' : 'ROUND COMPLETE'}
          </div>
          <div style={{ marginTop: 4, color: 'var(--text)' }}>
            Score: <strong>{score}</strong>
            {answer ? <> · Answer: <strong style={{ color: 'var(--lime)' }}>{answer}</strong></> : null}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleShare}>
            {copied ? 'Copied!' : 'Share Result'}
          </button>
          {onRestart && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onRestart}>
              Play Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
