'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { playSound } from '@/lib/sound';
import { GAME_COUNT, getGameBySlug } from '@/lib/games';
import { readLocalProgress } from '@/lib/storage';
import { getStorageAssetUrl } from '@/lib/assets';
import { trackEvent } from '@/lib/analytics';
import DailyCountdown from '@/components/DailyCountdown';
import Icon from '@/components/Icon';

function extractGameTitle(shareText, explicitTitle) {
  if (explicitTitle) return explicitTitle;
  if (!shareText) return 'TRENDPLAY CHALLENGE';
  const firstLine = String(shareText).split('\n')[0] || '';
  const parts = firstLine.split('·').map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2 && /trendplay/i.test(parts[0])) return parts[1].toUpperCase().slice(0, 28);
  return 'TRENDPLAY CHALLENGE';
}

function getEmojiLines(shareText) {
  if (!shareText) return [];
  return String(shareText)
    .split('\n')
    .filter((line) => /[🟩🟨⬛⬜🎬🔗🪜🔥❌⭕🟦♟️🎲🃏🎨]/.test(line))
    .slice(0, 6);
}

function captureHtmlBoardSvgDataUrl() {
  if (typeof document === 'undefined') return null;
  try {
    const boardEl = document.querySelector('.game-stage [data-snapshot-board]');
    if (!boardEl) return null;
    const kind = boardEl.getAttribute('data-snapshot-board');
    const cells = Array.from(boardEl.querySelectorAll('[data-cell-val]'));
    if (cells.length === 0) return null;

    if (kind === 'ttt') {
      const n = Number(boardEl.getAttribute('data-snapshot-size')) || Math.round(Math.sqrt(cells.length)) || 3;
      const cell = n === 5 ? 42 : 66;
      const gap = n === 5 ? 6 : 10;
      const pad = 16;
      const w = pad * 2 + n * cell + (n - 1) * gap;
      let items = '';
      cells.forEach((c, idx) => {
        const val = c.getAttribute('data-cell-val') || '';
        const r = Math.floor(idx / n);
        const col = idx % n;
        const x = pad + col * (cell + gap);
        const y = pad + r * (cell + gap);
        items += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="10" fill="#141122" stroke="rgba(168,85,247,0.55)" stroke-width="2"/>`;
        if (val === 'X') {
          const p = Math.round(cell * 0.28);
          items += `<line x1="${x + p}" y1="${y + p}" x2="${x + cell - p}" y2="${y + cell - p}" stroke="#FF2EA6" stroke-width="6" stroke-linecap="round"/><line x1="${x + cell - p}" y1="${y + p}" x2="${x + p}" y2="${y + cell - p}" stroke="#FF2EA6" stroke-width="6" stroke-linecap="round"/>`;
        } else if (val === 'O') {
          items += `<circle cx="${x + cell / 2}" cy="${y + cell / 2}" r="${Math.round(cell * 0.26)}" fill="none" stroke="#00E5FF" stroke-width="6"/>`;
        }
      });
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${w}" width="${w}" height="${w}"><rect width="${w}" height="${w}" rx="16" fill="#0D0A18"/>${items}</svg>`;
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }

    if (kind === 'chess') {
      const sq = 32;
      const pad = 10;
      const w = pad * 2 + sq * 8;
      const UNICODE = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
      let items = '';
      cells.forEach((c, idx) => {
        const piece = c.getAttribute('data-cell-val') || '';
        const r = Math.floor(idx / 8);
        const col = idx % 8;
        const dark = (r + col) % 2 === 1;
        const x = pad + col * sq;
        const y = pad + r * sq;
        items += `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" fill="${dark ? '#231942' : '#E2DDF3'}"/>`;
        if (piece && UNICODE[piece]) {
          const isWhite = piece === piece.toUpperCase();
          items += `<text x="${x + sq / 2}" y="${y + sq / 2 + 7}" text-anchor="middle" font-size="21" font-family="system-ui, sans-serif" fill="${isWhite ? '#FF2EA6' : '#0D0A18'}">${UNICODE[piece]}</text>`;
        }
      });
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${w}" width="${w}" height="${w}"><rect width="${w}" height="${w}" rx="12" fill="#0D0A18"/>${items}</svg>`;
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }

    if (kind === 'sudoku') {
      const n = Number(boardEl.getAttribute('data-snapshot-size')) || Math.round(Math.sqrt(cells.length)) || 4;
      const cell = n === 9 ? 28 : n === 6 ? 38 : 52;
      const gap = n === 9 ? 3 : 6;
      const pad = 14;
      const w = pad * 2 + n * cell + (n - 1) * gap;
      let items = '';
      cells.forEach((c, idx) => {
        const val = c.getAttribute('data-cell-val') || '';
        const r = Math.floor(idx / n);
        const col = idx % n;
        const x = pad + col * (cell + gap);
        const y = pad + r * (cell + gap);
        items += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="${n === 9 ? 4 : 8}" fill="#141122" stroke="rgba(197,243,106,0.45)" stroke-width="1.5"/>`;
        if (val) {
          items += `<text x="${x + cell / 2}" y="${y + cell / 2 + (n === 9 ? 6 : 8)}" text-anchor="middle" font-size="${n === 9 ? 16 : 22}" font-weight="800" font-family="system-ui, sans-serif" fill="#C5F36A">${val}</text>`;
        }
      });
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${w}" width="${w}" height="${w}"><rect width="${w}" height="${w}" rx="16" fill="#0D0A18"/>${items}</svg>`;
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }

    if (kind === 'filmlink') {
      const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const nodes = cells.map((c) => {
        const raw = c.getAttribute('data-cell-val') || '';
        const idx = raw.indexOf(':');
        return {
          type: idx > 0 ? raw.slice(0, idx) : 'movie',
          title: idx > 0 ? raw.slice(idx + 1) : raw
        };
      });
      const rowH = 38;
      const gap = 12;
      const pad = 16;
      const w = 280;
      const h = pad * 2 + nodes.length * rowH + Math.max(0, nodes.length - 1) * gap;
      let items = '';
      nodes.forEach((n, i) => {
        const y = pad + i * (rowH + gap);
        const isPerson = n.type === 'person';
        const stroke = isPerson ? '#00E5FF' : i === nodes.length - 1 ? '#C5F36A' : '#FF2EA6';
        const label = esc((isPerson ? '⭐ ' : '🎬 ') + n.title.slice(0, 26));
        items += `<rect x="${pad}" y="${y}" width="${w - pad * 2}" height="${rowH}" rx="10" fill="#161326" stroke="${stroke}" stroke-width="1.8"/>`;
        items += `<text x="${w / 2}" y="${y + 24}" text-anchor="middle" font-size="13" font-weight="700" font-family="system-ui, sans-serif" fill="#F6F3EE">${label}</text>`;
        if (i < nodes.length - 1) {
          items += `<text x="${w / 2}" y="${y + rowH + 10}" text-anchor="middle" font-size="11" font-weight="800" font-family="system-ui, sans-serif" fill="#9D97B0">↓</text>`;
        }
      });
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="16" fill="#0D0A18"/>${items}</svg>`;
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }
    return null;
  } catch {
    return null;
  }
}

function captureBoardSvgDataUrl() {
  if (typeof document === 'undefined') return null;
  try {
    const stage = document.querySelector('.game-stage');
    if (!stage) return null;
    const svgs = Array.from(stage.querySelectorAll('svg'));
    // Pick the largest SVG inside .game-stage (ignore small button icons)
    const boardSvg = svgs.find((s) => {
      const rect = s.getBoundingClientRect();
      return rect.width >= 140 && rect.height >= 140;
    });
    if (!boardSvg) return null;
    const clone = boardSvg.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const serialized = new XMLSerializer().serializeToString(clone);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;
  } catch {
    return null;
  }
}

function captureTileGridSvgDataUrl() {
  if (typeof document === 'undefined') return null;
  try {
    const stage = document.querySelector('.game-stage');
    if (!stage) return null;
    const rows = Array.from(stage.querySelectorAll('.tile-row'));
    const filledRows = rows.filter((r) => Array.from(r.querySelectorAll('.tile')).some((t) => (t.textContent || '').trim().length > 0));
    if (filledRows.length === 0) return null;

    const cols = Math.max(...filledRows.map((r) => r.querySelectorAll('.tile').length), 4);
    const cell = 44;
    const gap = 8;
    const pad = 14;
    const w = pad * 2 + cols * cell + (cols - 1) * gap;
    const h = pad * 2 + filledRows.length * cell + (filledRows.length - 1) * gap;

    let rects = '';
    filledRows.forEach((row, ri) => {
      const tiles = Array.from(row.querySelectorAll('.tile'));
      tiles.forEach((tile, ci) => {
        const ch = (tile.textContent || '').trim().slice(0, 2);
        const cls = tile.className || '';
        const fill = cls.includes('tile-correct')
          ? '#FF2EA6'
          : cls.includes('tile-present')
            ? '#FF9F1C'
            : cls.includes('tile-absent')
              ? '#262436'
              : '#141220';
        const stroke = cls.includes('tile-correct')
          ? '#FF5EC4'
          : cls.includes('tile-present')
            ? '#FBBF24'
            : '#3A3552';
        const x = pad + ci * (cell + gap);
        const y = pad + ri * (cell + gap);
        const safeCh = ch.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        rects += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="2" />`;
        if (safeCh) {
          rects += `<text x="${x + cell / 2}" y="${y + cell / 2 + 7}" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="800">${safeCh}</text>`;
        }
      });
    });

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="14" fill="#09080F" />${rects}</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  } catch {
    return null;
  }
}

function buildFallbackSummarySvgDataUrl({ title, won, score, answer }) {
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeTitle = esc(String(title || 'TRENDPLAY').slice(0, 24));
  const safeAnswer = esc(String(answer || (won ? 'VICTORY' : 'COMPLETE')).slice(0, 26));
  const accent = won ? '#C5F36A' : '#FF2EA6';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220" width="260" height="220">
    <rect width="260" height="220" rx="16" fill="#0B0914" stroke="${accent}" stroke-width="3"/>
    <text x="130" y="42" text-anchor="middle" fill="#9D97B0" font-family="system-ui,sans-serif" font-size="13" font-weight="700">${safeTitle}</text>
    <text x="130" y="88" text-anchor="middle" fill="${accent}" font-family="system-ui,sans-serif" font-size="24" font-weight="900">${won ? 'YOU WIN!' : 'ROUND OVER'}</text>
    <rect x="30" y="108" width="200" height="48" rx="10" fill="#171424"/>
    <text x="130" y="138" text-anchor="middle" fill="#00E5FF" font-family="system-ui,sans-serif" font-size="20" font-weight="800">SCORE: ${esc(score)}</text>
    <text x="130" y="186" text-anchor="middle" fill="#F2F0E9" font-family="system-ui,sans-serif" font-size="14" font-weight="700">${safeAnswer}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function loadImage(src, timeoutMs = 1500) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (val) => {
      if (done) return;
      done = true;
      clearTimeout(tid);
      resolve(val);
    };
    const tid = setTimeout(() => finish(null), timeoutMs);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = src;
  });
}

async function renderShareCardBlob({ won, score, gameTitle, streak, emojiLines, snapshotUrl }) {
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
  ctx.roundRect(pad, 120, w - pad * 2, h - 240, 44);
  ctx.fill();

  const borderGrad = ctx.createLinearGradient(pad, 120, w - pad, h - 120);
  borderGrad.addColorStop(0, '#FF2EA6');
  borderGrad.addColorStop(0.5, '#00E5FF');
  borderGrad.addColorStop(1, '#FF9F1C');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Brand logo + header
  const logoImg = await loadImage(getStorageAssetUrl('brand/trendplay-logo.png'));
  let titleX = 132;
  if (logoImg) {
    ctx.drawImage(logoImg, 132, 185, 84, 84);
    titleX = 236;
  }

  ctx.fillStyle = '#F2F0E9';
  ctx.font = 'bold 56px system-ui, -apple-system, sans-serif';
  ctx.fillText('TREND', titleX, 240);
  const trendW = ctx.measureText('TREND').width;
  ctx.fillStyle = '#00E5FF';
  ctx.fillText('PLAY', titleX + trendW, 240);

  ctx.fillStyle = '#9D97B0';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('THINK FAST. PLAY SMART. OWN THE GAME.', 132, 310);

  // Outcome badge
  const badgeIcon = await loadImage(won ? '/artwork/ui/ui-trophy-96.webp' : '/artwork/results/result-lose-96.webp');
  ctx.fillStyle = won ? 'rgba(255, 46, 166, 0.2)' : 'rgba(255, 159, 28, 0.2)';
  ctx.beginPath();
  ctx.roundRect(132, 370, 470, 64, 32);
  ctx.fill();
  ctx.fillStyle = won ? '#FF2EA6' : '#FF9F1C';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  if (badgeIcon) {
    ctx.drawImage(badgeIcon, 154, 382, 40, 40);
    ctx.fillText(won ? 'ARENA VICTORY' : 'ROUND COMPLETE', 208, 412);
  } else {
    ctx.fillText(won ? '🏆 ARENA VICTORY' : 'ROUND COMPLETE', 166, 412);
  }

  // Game title
  ctx.fillStyle = '#F2F0E9';
  ctx.font = 'bold 64px system-ui, -apple-system, sans-serif';
  ctx.fillText(gameTitle.slice(0, 22), 132, 520);

  // Score & Streak boxes
  ctx.fillStyle = '#191626';
  ctx.beginPath();
  ctx.roundRect(132, 575, 390, 210, 28);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(558, 575, 390, 210, 28);
  ctx.fill();

  ctx.fillStyle = '#9D97B0';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('SCORE', 170, 632);
  ctx.fillText('STREAK', 596, 632);

  ctx.fillStyle = '#00E5FF';
  ctx.font = 'bold 88px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(score), 170, 742);

  ctx.fillStyle = '#FF9F1C';
  ctx.fillText(`${streak}d`, 596, 742);

  // Winning Moment Snapshot (SVG board if available, else emoji grid)
  const snapImg = snapshotUrl ? await loadImage(snapshotUrl) : null;
  if (snapImg) {
    ctx.fillStyle = '#09080F';
    ctx.beginPath();
    ctx.roundRect(210, 840, 660, 660, 28);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.drawImage(snapImg, 240, 870, 600, 600);
  } else if (emojiLines.length > 0) {
    ctx.fillStyle = '#F2F0E9';
    ctx.font = '50px system-ui, -apple-system, sans-serif';
    emojiLines.forEach((line, idx) => {
      ctx.fillText(line.slice(0, 18), 132, 920 + idx * 80);
    });
  } else {
    ctx.fillStyle = '#9D97B0';
    ctx.font = '600 32px system-ui, -apple-system, sans-serif';
    ctx.fillText('Daily Challenge · Play Free Now', 132, 940);
  }

  // Footer URL
  ctx.fillStyle = '#FF9F1C';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${GAME_COUNT} DAILY & PARTY GAMES · FREE`, 132, 1620);

  ctx.fillStyle = '#F2F0E9';
  ctx.font = 'bold 40px system-ui, -apple-system, sans-serif';
  ctx.fillText('www.trendplay.online', 132, 1690);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export default function GameResultBanner({ won, score, answer, gameTitle, slug, shareText, onRestart, restartLabel = 'Play Again', initialModalOpen = true }) {
  const [copied, setCopied] = useState(false);
  const [cardState, setCardState] = useState('idle'); // idle | busy | saved
  const [snapshotUrl, setSnapshotUrl] = useState(null);
  const [modalOpen, setModalOpen] = useState(initialModalOpen);
  const [logoFallback, setLogoFallback] = useState(false);
  const [gameStreak, setGameStreak] = useState(0);

  const title = extractGameTitle(shareText, gameTitle);
  const detectedSlug =
    slug ||
    (typeof window !== 'undefined' ? (window.location.pathname.match(/^\/games\/([^/]+)/)?.[1] || '') : '');
  const gameObj = detectedSlug ? getGameBySlug(detectedSlug) : null;
  const isDailyGame = Boolean(gameObj?.hasDaily);
  const logoSrc =
    !logoFallback && detectedSlug
      ? getStorageAssetUrl(`artwork/games/${detectedSlug}.webp`)
      : getStorageAssetUrl('brand/trendplay-logo.png');

  useEffect(() => {
    playSound(won ? 'win' : 'wrong');
    setModalOpen(initialModalOpen);
    try {
      const p = readLocalProgress();
      if (detectedSlug && p.byGame?.[detectedSlug]?.streak > 0) {
        setGameStreak(p.byGame[detectedSlug].streak);
      } else {
        setGameStreak(0);
      }
    } catch {
      setGameStreak(0);
    }
    setSnapshotUrl(
      captureBoardSvgDataUrl() ||
      captureHtmlBoardSvgDataUrl() ||
      captureTileGridSvgDataUrl() ||
      buildFallbackSummarySvgDataUrl({ title, won, score, answer })
    );
  }, [won, title, score, answer, detectedSlug, initialModalOpen]);

  const baseGameUrl = detectedSlug
    ? `https://www.trendplay.online/games/${detectedSlug}`
    : 'https://www.trendplay.online';
  const challengeUrl = score > 0
    ? `${baseGameUrl}?challenge=${encodeURIComponent(score)}&ref=share`
    : `${baseGameUrl}?ref=share`;
  const challengeLine = score > 0
    ? `Can you beat my score of ${score} in ${title} on TRENDPLAY? Play free (no login): ${challengeUrl}`
    : `Play ${title} free on TRENDPLAY (no login): ${challengeUrl}`;
  const sharePayloadText = shareText
    ? `${shareText}\n${challengeLine}`
    : `TRENDPLAY · ${title} · ${won ? 'Won' : 'Played'} · Score: ${score}\n${challengeLine}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(sharePayloadText)}`;

  async function handleShare() {
    trackEvent('share', { game_slug: detectedSlug || 'unknown', channel: 'copy_or_native' });
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: `TRENDPLAY · ${title}`, text: sharePayloadText, url: challengeUrl });
        return;
      }
      await navigator.clipboard.writeText(sharePayloadText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        await navigator.clipboard.writeText(sharePayloadText);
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
    trackEvent('share', { game_slug: detectedSlug || 'unknown', channel: 'story_card' });
    try {
      const p = readLocalProgress();
      const streak = Object.values(p.byGame || {}).reduce((m, g) => Math.max(m, g.streak || 0), 0);
      const emojiLines = getEmojiLines(shareText);
      const blob = await renderShareCardBlob({ won, score, gameTitle: title, streak, emojiLines, snapshotUrl });
      if (!blob) throw new Error('Canvas export unavailable');
      const file = new File([blob], 'trendplay-story.png', { type: 'image/png' });

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'TRENDPLAY Victory Card', text: sharePayloadText });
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

  const isDraw = !won && String(answer || '').toLowerCase().includes('draw');
  const outcomeTitle = won ? 'YOU WIN!' : isDraw ? 'ROUND COMPLETE · DRAW!' : 'YOU LOST!';
  const outcomeIcon = won ? 'ui-trophy' : isDraw ? 'result-draw' : 'result-lose';
  const [inviteCopied, setInviteCopied] = useState(false);

  async function handleInviteFriend() {
    trackEvent('share', { game_slug: detectedSlug || 'unknown', channel: 'challenge_friend' });
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: `Challenge: ${title} on TRENDPLAY`, text: challengeLine, url: challengeUrl });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(challengeLine);
        setInviteCopied(true);
        setTimeout(() => setInviteCopied(false), 2000);
      }
    } catch {
      // user cancelled
    }
  }

  const cardBody = (
    <div
      className="result-banner"
      style={{
        width: '100%',
        maxWidth: 520,
        margin: 0,
        maxHeight: modalOpen ? '90dvh' : undefined,
        overflowY: modalOpen ? 'auto' : undefined,
        borderColor: won ? 'rgba(197, 243, 106, 0.65)' : 'rgba(255, 159, 28, 0.5)',
        background: 'linear-gradient(160deg, rgba(25,22,38,0.99), rgba(11,9,18,0.99))',
        boxShadow: modalOpen ? '0 24px 64px rgba(0,0,0,0.75)' : undefined,
        textAlign: 'left',
        position: 'relative'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src={logoSrc}
            alt={title}
            width="54"
            height="36"
            className="tp-result-logo-pop"
            style={{ width: logoFallback || !detectedSlug ? 36 : 54, height: 36 }}
            onError={() => { if (!logoFallback) setLogoFallback(true); }}
          />
          <div>
            <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '1.22rem', fontWeight: 900, color: won ? 'var(--lime)' : isDraw ? 'var(--cyan)' : '#FB7185', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name={outcomeIcon} size={24} alt="" />
              <span>{outcomeTitle}</span>
            </div>
            <div className="muted" style={{ fontSize: '0.78rem' }}>{title} · Round Complete</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {won && (
            <span className="badge" style={{ color: 'var(--amber)', borderColor: 'rgba(255,159,28,0.45)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span>+25</span>
              <Icon name="ui-coin" size={16} alt="" />
              <span>Coins</span>
            </span>
          )}
          {modalOpen && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Close result modal"
              style={{ minWidth: 36, minHeight: 36, padding: '0 10px' }}
              onClick={() => setModalOpen(false)}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gap: 14 }}>
        <div style={{ fontSize: '1rem', color: 'var(--text)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <span>Score: <strong style={{ color: 'var(--cyan)' }}>{score}</strong></span>
          {answer ? <span>· <strong style={{ color: 'var(--lime)' }}>{answer}</strong></span> : null}
          {gameStreak > 0 && (
            <span className="badge" style={{ color: 'var(--amber)', borderColor: 'rgba(255,159,28,0.4)', fontSize: '0.74rem' }}>
              🔥 {gameStreak} Streak
            </span>
          )}
        </div>
        {isDailyGame && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '8px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', fontSize: '0.8rem' }}>
            <span className="muted">Next daily challenge (00:00 IST)</span>
            <DailyCountdown />
          </div>
        )}
        {snapshotUrl && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <img src={snapshotUrl} alt="Final board snapshot" width="120" height="120" style={{ borderRadius: 8, objectFit: 'contain', background: '#07060B', flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>{won ? 'Winning Moment Snapshot' : 'Final Board Snapshot'}</div>
              <span className="muted" style={{ fontSize: '0.76rem' }}>Ready for WhatsApp, IG Story &amp; Share</span>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
            onClick={() => trackEvent('share', { game_slug: detectedSlug || 'unknown', channel: 'whatsapp' })}
            style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 8, borderColor: 'rgba(37, 211, 102, 0.5)', color: '#4ADE80' }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flexShrink: 0 }}>
              <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm5.82 14.13c-.25.7-1.44 1.34-2.01 1.42-.52.08-1.18.11-1.91-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.35-5.15-4.55-.15-.2-1.23-1.64-1.23-3.13s.78-2.22 1.06-2.52c.28-.3.61-.38.81-.38.2 0 .41.01.58.01.19 0 .44-.07.69.53.25.61.85 2.09.92 2.24.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.31.31-.13.62.18.3.79 1.3 1.7 2.11 1.17 1.04 2.15 1.36 2.46 1.52.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.35.08.13.08.73-.17 1.43z" />
            </svg>
            <span>WhatsApp</span>
          </a>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 8 }}
            onClick={handleShareCard}
            disabled={cardState === 'busy'}
          >
            <Icon name={cardState === 'saved' ? 'ui-copied' : 'ui-story'} size={20} alt="" />
            <span>{cardState === 'busy' ? 'Rendering...' : cardState === 'saved' ? 'Story Ready!' : 'Share Image / IG'}</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 8 }}
            onClick={handleInviteFriend}
          >
            <Icon name={inviteCopied ? 'ui-copied' : 'ui-invite'} size={20} alt="" />
            <span>{inviteCopied ? 'Challenge Link Copied!' : 'Challenge a Friend'}</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 8 }}
            onClick={handleShare}
          >
            <Icon name={copied ? 'ui-copied' : 'ui-share'} size={20} alt="" />
            <span>{copied ? 'Copied!' : 'Share'}</span>
          </button>
          {onRestart && (
            <button type="button" className="btn btn-primary btn-sm" style={{ minHeight: 44 }} onClick={onRestart}>
              {restartLabel}
            </button>
          )}
          <Link href="/games" className="btn btn-secondary btn-sm" style={{ minHeight: 44 }}>
            Next game →
          </Link>
        </div>
      </div>
    </div>
  );

  if (modalOpen) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={outcomeTitle}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 95,
          background: 'rgba(7, 6, 11, 0.84)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
          overflowY: 'auto'
        }}
      >
        {cardBody}
      </div>
    );
  }

  return (
    <div style={{ marginTop: 14, display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
      <button type="button" className="btn btn-primary btn-sm" onClick={() => setModalOpen(true)}>
        View Result Card
      </button>
      {onRestart && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRestart}>
          {restartLabel}
        </button>
      )}
    </div>
  );
}
