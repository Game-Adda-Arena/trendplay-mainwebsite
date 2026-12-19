'use client';

import { useState, useEffect } from 'react';
import { playSound } from '@/lib/sound';
import { GAME_COUNT } from '@/lib/games';
import { readLocalProgress } from '@/lib/storage';

function extractGameTitle(shareText, explicitTitle) {
  if (explicitTitle) return explicitTitle;
  if (!shareText) return 'TRENDPLAY CHALLENGE';
  const parts = String(shareText).split('·').map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2 && /trendplay/i.test(parts[0])) return parts[1].toUpperCase();
  return 'TRENDPLAY CHALLENGE';
}

function getEmojiLines(shareText) {
  if (!shareText) return [];
  return String(shareText)
    .split('\n')
    .filter((line) => /[🟩🟨⬛⬜🎬🔗🪜🔥]/.test(line))
    .slice(0, 6);
}

async function renderShareCardBlob({ won, score, gameTitle, streak, emojiLines }) {
  const w = 1080;
  const h = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Deep void black 9:16 Instagram Story background
  ctx.fillStyle = '#07060B';
  ctx.fillRect(0, 0, w, h);

  const g1 = ctx.createRadialGradient(220, 320, 20, 220, 320, 620);
  g1.addColorStop(0, 'rgba(255, 46, 166, 0.3)');
  g1.addColorStop(1, 'rgba(7, 6, 11, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(860, 1540, 20, 860, 1540, 620);
  g2.addColorStop(0, 'rgba(0, 229, 255, 0.25)');
  g2.addColorStop(1, 'rgba(7, 6, 11, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  // Inner card
  const pad = 72;
  ctx.fillStyle = '#110F1A';
  ctx.beginPath();
  ctx.roundRect(pad, 140, w - pad * 2, h - 280, 44);
  ctx.fill();

  const borderGrad = ctx.createLinearGradient(pad, 140, w - pad, h - 140);
  borderGrad.addColorStop(0, '#FF2EA6');
  borderGrad.addColorStop(0.5, '#00E5FF');
  borderGrad.addColorStop(1, '#FF9F1C');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Brand header
  ctx.fillStyle = '#F2F0E9';
  ctx.font = 'bold 58px system-ui, -apple-system, sans-serif';
  ctx.fillText('TREND', 132, 260);
  const trendW = ctx.measureText('TREND').width;
  ctx.fillStyle = '#00E5FF';
  ctx.fillText('PLAY', 132 + trendW, 260);

  ctx.fillStyle = '#9D97B0';
  ctx.font = '600 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('THINK FAST. PLAY SMART. OWN THE GAME.', 132, 312);

  // Outcome badge
  ctx.fillStyle = won ? 'rgba(255, 46, 166, 0.18)' : 'rgba(255, 159, 28, 0.18)';
  ctx.beginPath();
  ctx.roundRect(132, 410, 400, 64, 32);
  ctx.fill();
  ctx.fillStyle = won ? '#FF2EA6' : '#FF9F1C';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(won ? 'ARENA VICTORY' : 'ROUND COMPLETE', 170, 452);

  // Game title
  ctx.fillStyle = '#F2F0E9';
  ctx.font = 'bold 68px system-ui, -apple-system, sans-serif';
  ctx.fillText(gameTitle.slice(0, 22), 132, 590);

  // Score & Streak boxes
  ctx.fillStyle = '#191626';
  ctx.beginPath();
  ctx.roundRect(132, 670, 390, 240, 28);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(558, 670, 390, 240, 28);
  ctx.fill();

  ctx.fillStyle = '#9D97B0';
  ctx.font = '600 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('SCORE', 170, 735);
  ctx.fillText('STREAK', 596, 735);

  ctx.fillStyle = '#00E5FF';
  ctx.font = 'bold 96px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(score), 170, 855);

  ctx.fillStyle = '#FF9F1C';
  ctx.fillText(`${streak}d`, 596, 855);

  // Emoji grid preview (never reveals answer)
  if (emojiLines.length > 0) {
    ctx.fillStyle = '#F2F0E9';
    ctx.font = '52px system-ui, -apple-system, sans-serif';
    emojiLines.forEach((line, idx) => {
      ctx.fillText(line.slice(0, 18), 132, 1060 + idx * 82);
    });
  } else {
    ctx.fillStyle = '#9D97B0';
    ctx.font = '600 32px system-ui, -apple-system, sans-serif';
    ctx.fillText('Daily Puzzle · No Sign-Up Required', 132, 1060);
  }

  // Footer URL
  ctx.fillStyle = '#FF9F1C';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${GAME_COUNT} DAILY & PARTY GAMES · FREE`, 132, 1620);

  ctx.fillStyle = '#F2F0E9';
  ctx.font = 'bold 38px system-ui, -apple-system, sans-serif';
  ctx.fillText('www.trendplay.online', 132, 1690);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export default function GameResultBanner({ won, score, answer, gameTitle, shareText, onRestart, restartLabel = 'Play Again' }) {
  const [copied, setCopied] = useState(false);
  const [cardState, setCardState] = useState('idle'); // idle | busy | saved

  useEffect(() => {
    playSound(won ? 'win' : 'wrong');
  }, [won]);

  async function handleShare() {
    const title = extractGameTitle(shareText, gameTitle);
    const text = `${shareText || `TRENDPLAY · ${title} · ${won ? 'Won' : 'Played'} · Score: ${score}`}\nhttps://www.trendplay.online`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: `TRENDPLAY · ${title}`, text, url: 'https://www.trendplay.online' });
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        setCopied(false);
      }
    }
  }

  async function handleShareCard() {
    if (cardState === 'busy') return;
    setCardState('busy');
    try {
      const title = extractGameTitle(shareText, gameTitle);
      const p = readLocalProgress();
      const streak = Object.values(p.byGame || {}).reduce((m, g) => Math.max(m, g.streak || 0), 0);
      const emojiLines = getEmojiLines(shareText);
      const blob = await renderShareCardBlob({ won, score, gameTitle: title, streak, emojiLines });
      if (!blob) throw new Error('Canvas export unavailable');
      const file = new File([blob], 'trendplay-story.png', { type: 'image/png' });
      const text = `${shareText || `TRENDPLAY · ${title} · Score ${score}`}\nhttps://www.trendplay.online`;

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'TRENDPLAY Story Card', text });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'trendplay-story.png';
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
          <button type="button" className="btn btn-secondary btn-sm" style={{ minHeight: 44 }} onClick={handleShare}>
            {copied ? 'Copied!' : 'Share'}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" style={{ minHeight: 44 }} onClick={handleShareCard} disabled={cardState === 'busy'}>
            {cardState === 'busy' ? 'Rendering...' : cardState === 'saved' ? 'Story Ready!' : 'Share to IG Story'}
          </button>
          {onRestart && (
            <button type="button" className="btn btn-primary btn-sm" style={{ minHeight: 44 }} onClick={onRestart}>
              {restartLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
