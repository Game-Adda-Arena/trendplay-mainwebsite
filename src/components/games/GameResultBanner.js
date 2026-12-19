'use client';

import { useState, useEffect } from 'react';
import { playSound } from '@/lib/sound';

function extractGameTitle(shareText, explicitTitle) {
  if (explicitTitle) return explicitTitle;
  if (!shareText) return 'TRENDPLAY CHALLENGE';
  const parts = String(shareText).split('·').map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2 && /trendplay/i.test(parts[0])) return parts[1].toUpperCase();
  return 'TRENDPLAY CHALLENGE';
}

async function renderShareCardBlob({ won, score, answer, gameTitle }) {
  const w = 1080;
  const h = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#07060B';
  ctx.fillRect(0, 0, w, h);

  // Ambient radial glows
  const g1 = ctx.createRadialGradient(220, 240, 20, 220, 240, 520);
  g1.addColorStop(0, 'rgba(255, 46, 166, 0.28)');
  g1.addColorStop(1, 'rgba(7, 6, 11, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(860, 1080, 20, 860, 1080, 520);
  g2.addColorStop(0, 'rgba(0, 229, 255, 0.22)');
  g2.addColorStop(1, 'rgba(7, 6, 11, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  // Card surface
  const pad = 64;
  ctx.fillStyle = '#110F1A';
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 40);
  ctx.fill();

  const borderGrad = ctx.createLinearGradient(pad, pad, w - pad, h - pad);
  borderGrad.addColorStop(0, '#FF2EA6');
  borderGrad.addColorStop(0.5, '#00E5FF');
  borderGrad.addColorStop(1, '#FF9F1C');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Brand header
  ctx.fillStyle = '#F2F0E9';
  ctx.font = 'bold 48px system-ui, -apple-system, sans-serif';
  ctx.fillText('TREND', 120, 170);
  const trendW = ctx.measureText('TREND').width;
  ctx.fillStyle = '#00E5FF';
  ctx.fillText('PLAY', 120 + trendW, 170);

  ctx.fillStyle = '#9D97B0';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('THINK FAST. PLAY SMART. OWN THE GAME.', 120, 214);

  // Outcome badge
  ctx.fillStyle = won ? 'rgba(255, 46, 166, 0.16)' : 'rgba(255, 159, 28, 0.16)';
  ctx.beginPath();
  ctx.roundRect(120, 290, 360, 56, 28);
  ctx.fill();
  ctx.fillStyle = won ? '#FF2EA6' : '#FF9F1C';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(won ? 'ARENA VICTORY' : 'ROUND COMPLETE', 152, 327);

  // Game title
  ctx.fillStyle = '#F2F0E9';
  ctx.font = 'bold 64px system-ui, -apple-system, sans-serif';
  ctx.fillText(gameTitle.slice(0, 22), 120, 450);

  // Score block
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.beginPath();
  ctx.roundRect(120, 520, w - 240, 340, 28);
  ctx.fill();

  ctx.fillStyle = '#9D97B0';
  ctx.font = '600 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('FINAL ARENA SCORE', 170, 595);

  ctx.fillStyle = '#FF2EA6';
  ctx.font = 'bold 148px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(score ?? 0), 170, 745);

  if (answer) {
    ctx.fillStyle = '#00E5FF';
    ctx.font = '600 32px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(answer).slice(0, 40), 170, 815);
  }

  // Footer CTA pill
  ctx.fillStyle = '#FF9F1C';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('17 DAILY & MULTIPLAYER GAMES · NO SIGN-UP', 120, 1180);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export default function GameResultBanner({ won, score, answer, gameTitle, shareText, onRestart, restartLabel = 'Play Again' }) {
  const [copied, setCopied] = useState(false);
  const [cardState, setCardState] = useState('idle'); // idle | busy | saved

  useEffect(() => {
    playSound(won ? 'win' : 'wrong');
  }, [won]);

  async function handleShare() {
    const text = shareText || `TRENDPLAY — ${won ? 'Victory' : 'Played'} | Score: ${score}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleShareCard() {
    if (cardState === 'busy') return;
    setCardState('busy');
    try {
      const title = extractGameTitle(shareText, gameTitle);
      const blob = await renderShareCardBlob({ won, score, answer, gameTitle: title });
      if (!blob) throw new Error('Canvas export unavailable');
      const file = new File([blob], 'trendplay-score.png', { type: 'image/png' });
      const text = shareText || `TRENDPLAY · ${title} · Score ${score}`;

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'TRENDPLAY Score Card', text });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'trendplay-score.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
      setCardState('saved');
      setTimeout(() => setCardState('idle'), 2200);
    } catch {
      setCardState('idle');
    }
  }

  return (
    <div className="result-banner" style={{ borderColor: won ? 'rgba(255, 46, 166, 0.45)' : 'rgba(255, 159, 28, 0.4)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '1.35rem', fontWeight: 700, color: won ? 'var(--lime)' : 'var(--amber)' }}>
            {won ? 'ARENA VICTORY' : 'ROUND COMPLETE'}
          </div>
          <div style={{ marginTop: 4, color: 'var(--text)' }}>
            Score: <strong>{score}</strong>
            {answer ? <> · Answer: <strong style={{ color: 'var(--cyan)' }}>{answer}</strong></> : null}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleShare}>
            {copied ? 'Copied!' : 'Share Result'}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleShareCard} disabled={cardState === 'busy'}>
            {cardState === 'busy' ? 'Rendering...' : cardState === 'saved' ? 'Card Ready!' : 'IG Share Card'}
          </button>
          {onRestart && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onRestart}>
              {restartLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
