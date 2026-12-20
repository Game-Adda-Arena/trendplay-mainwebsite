'use client';

import { useState, useEffect, useCallback } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { playSound } from '@/lib/sound';
import GameResultBanner from './GameResultBanner';

const OUTER_PATH = [
  [6,1],[6,2],[6,3],[6,4],[6,5],
  [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],
  [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],
  [8,13],[8,12],[8,11],[8,10],[8,9],
  [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],
  [13,6],[12,6],[11,6],[10,6],[9,6],
  [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]
];

const HOME_STRETCH = {
  red: [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
  blue: [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
  yellow: [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
  green: [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]
};

const START_OFFSET = { red: 0, blue: 13, yellow: 26, green: 39 };
const SAFE_GLOBAL = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const FAST_MODE_SECS = 300;

const LUDO_PLAYERS = {
  red: { name: 'Red', hex: '#EF233C', hi: '#FCA5A5', dark: '#991B1B', basePx: [[44,44],[76,44],[44,76],[76,76]] },
  blue: { name: 'Blue', hex: '#0095FF', hi: '#93C5FD', dark: '#075985', basePx: [[224,44],[256,44],[224,76],[256,76]] },
  yellow: { name: 'Yellow', hex: '#FFB800', hi: '#FEF08A', dark: '#92400E', basePx: [[224,224],[256,224],[224,256],[256,256]] },
  green: { name: 'Green', hex: '#18C918', hi: '#86EFAC', dark: '#14532D', basePx: [[44,224],[76,224],[44,256],[76,256]] }
};

function getTokenPixel(player, progress, idx) {
  if (progress < 0) return LUDO_PLAYERS[player].basePx[idx];
  if (progress >= 57) return [150, 150];
  if (progress >= 51) {
    const [r, c] = HOME_STRETCH[player][progress - 51];
    return [c * 20 + 10, r * 20 + 10];
  }
  const gIdx = (START_OFFSET[player] + progress) % 52;
  const [r, c] = OUTER_PATH[gIdx];
  return [c * 20 + 10, r * 20 + 10];
}

function Dice3DSvg({ value, rolling }) {
  const pipMap = {
    1: [[24, 15]],
    2: [[17, 11], [31, 19]],
    3: [[17, 11], [24, 15], [31, 19]],
    4: [[17, 11], [31, 11], [17, 19], [31, 19]],
    5: [[17, 11], [31, 11], [24, 15], [17, 19], [31, 19]],
    6: [[17, 10], [31, 10], [17, 15], [31, 15], [17, 20], [31, 20]]
  };
  const pips = pipMap[value] || [[24, 15]];
  return (
    <svg width="38" height="38" viewBox="0 0 48 48" aria-hidden="true" style={{ transform: rolling ? 'rotate(18deg) scale(1.06)' : 'none', transition: 'transform 0.15s ease' }}>
      <polygon points="24,4 44,14 24,24 4,14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
      <polygon points="4,14 24,24 24,44 4,34" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
      <polygon points="44,14 24,24 24,44 44,34" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="1" />
      {pips.map(([cx, cy], i) => (
        <ellipse key={i} cx={cx} cy={cy} rx="2.6" ry="1.8" fill="#1E293B" />
      ))}
      <circle cx="10" cy="27" r="1.8" fill="#475569" />
      <circle cx="18" cy="33" r="1.8" fill="#475569" />
      <circle cx="30" cy="33" r="1.8" fill="#475569" />
      <circle cx="38" cy="27" r="1.8" fill="#475569" />
      <circle cx="34" cy="30" r="1.8" fill="#475569" />
    </svg>
  );
}

export function LudoGame() {
  const [playerCount, setPlayerCount] = useState(2);
  const [vsBot, setVsBot] = useState(true);
  const [tokens, setTokens] = useState({
    red: [-1, -1, -1, -1],
    blue: [-1, -1, -1, -1],
    yellow: [-1, -1, -1, -1],
    green: [-1, -1, -1, -1]
  });
  const [turn, setTurn] = useState('red');
  const [dice, setDice] = useState(null);
  const [timeLeft, setTimeLeft] = useState(FAST_MODE_SECS);
  const [status, setStatus] = useState('Roll the dice to begin!');
  const [finished, setFinished] = useState(null);

  const activePlayers = playerCount === 4 ? ['red', 'blue', 'yellow', 'green'] : ['red', 'yellow'];
  const redHome = tokens.red.filter((p) => p >= 57).length;
  const yellowHome = tokens.yellow.filter((p) => p >= 57).length;

  const reset = useCallback((bot = vsBot, count = playerCount) => {
    setVsBot(bot);
    setPlayerCount(count);
    setTokens({
      red: [-1, -1, -1, -1],
      blue: [-1, -1, -1, -1],
      yellow: [-1, -1, -1, -1],
      green: [-1, -1, -1, -1]
    });
    setTurn('red');
    setDice(null);
    setTimeLeft(FAST_MODE_SECS);
    setStatus('Roll the dice to begin!');
    setFinished(null);
  }, [vsBot, playerCount]);

  useEffect(() => {
    if (finished) return undefined;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          const rScore = tokens.red.reduce((s, p) => s + Math.max(0, p), 0);
          const bestOpp = activePlayers
            .filter((pl) => pl !== 'red')
            .reduce((mx, pl) => Math.max(mx, tokens[pl].reduce((s, p) => s + Math.max(0, p), 0)), 0);
          const won = rScore >= bestOpp;
          const pts = won ? 750 : 200;
          recordLocalGameResult({ slug: 'ludo', won, score: pts });
          setFinished({ won, score: pts, answer: `5-Min Time Up! Red ${redHome}/4 · Yellow ${yellowHome}/4` });
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [finished, tokens, activePlayers, redHome, yellowHome]);

  const canMoveToken = useCallback((player, tIdx, roll) => {
    const p = tokens[player][tIdx];
    if (p >= 57) return false;
    if (p < 0) return roll === 6;
    return p + roll <= 57;
  }, [tokens]);

  const moveToken = useCallback((player, tIdx, roll) => {
    if (!canMoveToken(player, tIdx, roll)) return;
    const nextTokens = {
      red: [...tokens.red],
      blue: [...tokens.blue],
      yellow: [...tokens.yellow],
      green: [...tokens.green]
    };
    const cur = nextTokens[player][tIdx];
    const nextPos = cur < 0 ? 0 : cur + roll;
    nextTokens[player][tIdx] = nextPos;

    let captured = false;
    if (nextPos >= 0 && nextPos < 51) {
      const gIdx = (START_OFFSET[player] + nextPos) % 52;
      if (!SAFE_GLOBAL.has(gIdx)) {
        for (const opp of activePlayers) {
          if (opp === player) continue;
          nextTokens[opp] = nextTokens[opp].map((op) => {
            if (op >= 0 && op < 51 && (START_OFFSET[opp] + op) % 52 === gIdx) {
              captured = true;
              return -1;
            }
            return op;
          });
        }
      }
    }

    setTokens(nextTokens);
    setDice(null);
    playSound(captured || nextPos >= 57 ? 'correct' : 'tap');

    if (nextTokens[player].every((p) => p >= 57)) {
      const won = !vsBot || player === 'red';
      const pts = won ? 900 : 0;
      recordLocalGameResult({ slug: 'ludo', won, score: pts });
      setFinished({ won, score: pts, answer: `${LUDO_PLAYERS[player].name} brought all 4 tokens home!` });
      return;
    }

    if (roll === 6 || captured) {
      setStatus(`${LUDO_PLAYERS[player].name} gets a bonus roll!`);
    } else {
      const nextTurn = activePlayers[(activePlayers.indexOf(player) + 1) % activePlayers.length];
      setTurn(nextTurn);
      const isBotNext = vsBot && nextTurn !== 'red';
      setStatus(`${isBotNext ? `${LUDO_PLAYERS[nextTurn].name} Bot` : LUDO_PLAYERS[nextTurn].name}'s turn — Roll Dice`);
    }
  }, [tokens, canMoveToken, activePlayers, vsBot]);

  const rollDice = useCallback(() => {
    if (finished || dice !== null) return;
    const roll = Math.floor(Math.random() * 6) + 1;
    setDice(roll);
    playSound('tap');
    const movable = [0, 1, 2, 3].filter((i) => canMoveToken(turn, i, roll));
    if (movable.length === 0) {
      setStatus(`${LUDO_PLAYERS[turn].name} rolled ${roll} — No valid moves.`);
      setTimeout(() => {
        setDice(null);
        const nextTurn = activePlayers[(activePlayers.indexOf(turn) + 1) % activePlayers.length];
        setTurn(nextTurn);
        const isBotNext = vsBot && nextTurn !== 'red';
        setStatus(`${isBotNext ? `${LUDO_PLAYERS[nextTurn].name} Bot` : LUDO_PLAYERS[nextTurn].name}'s turn`);
      }, 600);
    } else if (movable.length === 1 && !(vsBot && turn !== 'red')) {
      setTimeout(() => moveToken(turn, movable[0], roll), 280);
    } else {
      setStatus(`Rolled ${roll}! Tap a glowing goti to move.`);
    }
  }, [finished, dice, turn, canMoveToken, moveToken, activePlayers, vsBot]);

  useEffect(() => {
    if (!vsBot || turn === 'red' || finished) return undefined;
    if (dice === null) {
      const id = setTimeout(rollDice, 420);
      return () => clearTimeout(id);
    }
    const movable = [0, 1, 2, 3].filter((i) => canMoveToken(turn, i, dice));
    if (movable.length > 0) {
      const id = setTimeout(() => {
        const best = movable.sort((a, b) => tokens[turn][b] - tokens[turn][a])[0];
        moveToken(turn, best, dice);
      }, 420);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [vsBot, turn, finished, dice, rollDice, canMoveToken, moveToken, tokens]);

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: '0.82rem', fontWeight: 700, flexWrap: 'wrap' }}>
          {activePlayers.map((pl) => (
            <span key={pl} style={{ color: LUDO_PLAYERS[pl].hex }}>
              {LUDO_PLAYERS[pl].name}: {tokens[pl].filter((p) => p >= 57).length}/4
            </span>
          ))}
          <span style={{ color: 'var(--amber)' }}>⏱ {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}</span>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className={`pill${playerCount === 2 ? ' active' : ''}`} style={{ minHeight: 34, padding: '0 10px', fontSize: '0.75rem' }} onClick={() => reset(vsBot, 2)}>2P</button>
          <button type="button" className={`pill${playerCount === 4 ? ' active' : ''}`} style={{ minHeight: 34, padding: '0 10px', fontSize: '0.75rem' }} onClick={() => reset(vsBot, 4)}>4P</button>
          <button type="button" className={`pill${vsBot ? ' active' : ''}`} style={{ minHeight: 34, padding: '0 10px', fontSize: '0.75rem' }} onClick={() => reset(true, playerCount)}>vs Bot</button>
          <button type="button" className={`pill${!vsBot ? ' active' : ''}`} style={{ minHeight: 34, padding: '0 10px', fontSize: '0.75rem' }} onClick={() => reset(false, playerCount)}>Pass &amp; Play</button>
        </div>
      </div>

      {/* === CLASSIC PLAY-STORE LUDO BOARD === */}
      <svg viewBox="0 0 300 300" style={{ width: '100%', maxWidth: 360, margin: '0 auto 14px', display: 'block', borderRadius: 16, border: '3px solid #1F2937', background: '#FFFFFF', boxShadow: '0 16px 40px rgba(0,0,0,0.55)' }}>
        <defs>
          {Object.entries(LUDO_PLAYERS).map(([pl, cfg]) => (
            <radialGradient key={pl} id={`goti-${pl}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor={cfg.hi} />
              <stop offset="55%" stopColor={cfg.hex} />
              <stop offset="100%" stopColor={cfg.dark} />
            </radialGradient>
          ))}
        </defs>

        {/* 4 Classic Solid Quadrants with Rounded White Inner Boxes */}
        <rect x="0" y="0" width="120" height="120" fill="#EF233C" stroke="#4B5563" strokeWidth="1" />
        <rect x="18" y="18" width="84" height="84" rx="16" fill="#FFFFFF" />
        {LUDO_PLAYERS.red.basePx.map(([cx, cy], i) => (
          <circle key={`rb-${i}`} cx={cx} cy={cy} r="11" fill="#EF233C" />
        ))}

        <rect x="180" y="0" width="120" height="120" fill="#0095FF" stroke="#4B5563" strokeWidth="1" />
        <rect x="198" y="18" width="84" height="84" rx="16" fill="#FFFFFF" />
        {LUDO_PLAYERS.blue.basePx.map(([cx, cy], i) => (
          <circle key={`bb-${i}`} cx={cx} cy={cy} r="11" fill="#0095FF" />
        ))}

        <rect x="0" y="180" width="120" height="120" fill="#18C918" stroke="#4B5563" strokeWidth="1" />
        <rect x="18" y="198" width="84" height="84" rx="16" fill="#FFFFFF" />
        {LUDO_PLAYERS.green.basePx.map(([cx, cy], i) => (
          <circle key={`gb-${i}`} cx={cx} cy={cy} r="11" fill="#18C918" />
        ))}

        <rect x="180" y="180" width="120" height="120" fill="#FFB800" stroke="#4B5563" strokeWidth="1" />
        <rect x="198" y="198" width="84" height="84" rx="16" fill="#FFFFFF" />
        {LUDO_PLAYERS.yellow.basePx.map(([cx, cy], i) => (
          <circle key={`yb-${i}`} cx={cx} cy={cy} r="11" fill="#FFB800" />
        ))}

        {/* Crisp White Track Cells + Colored Start Cells + Safe Stars */}
        {OUTER_PATH.map(([r, c], gi) => {
          let fill = '#FFFFFF';
          if (gi === 0) fill = '#EF233C';
          else if (gi === 13) fill = '#0095FF';
          else if (gi === 26) fill = '#FFB800';
          else if (gi === 39) fill = '#18C918';
          const isSafe = SAFE_GLOBAL.has(gi);
          return (
            <g key={gi}>
              <rect x={c * 20} y={r * 20} width="20" height="20" fill={fill} stroke="#6B7280" strokeWidth="0.7" />
              {isSafe && (
                <text x={c * 20 + 10} y={r * 20 + 14.5} textAnchor="middle" fill={fill === '#FFFFFF' ? '#6B7280' : '#FFFFFF'} fontSize="13" fontWeight="700">☆</text>
              )}
            </g>
          );
        })}

        {/* Colored Home Stretches */}
        {HOME_STRETCH.red.slice(0, 5).map(([r, c], i) => (
          <rect key={`rh-${i}`} x={c * 20} y={r * 20} width="20" height="20" fill="#EF233C" stroke="#4B5563" strokeWidth="0.7" />
        ))}
        {HOME_STRETCH.blue.slice(0, 5).map(([r, c], i) => (
          <rect key={`bh-${i}`} x={c * 20} y={r * 20} width="20" height="20" fill="#0095FF" stroke="#4B5563" strokeWidth="0.7" />
        ))}
        {HOME_STRETCH.yellow.slice(0, 5).map(([r, c], i) => (
          <rect key={`yh-${i}`} x={c * 20} y={r * 20} width="20" height="20" fill="#FFB800" stroke="#4B5563" strokeWidth="0.7" />
        ))}
        {HOME_STRETCH.green.slice(0, 5).map(([r, c], i) => (
          <rect key={`gh-${i}`} x={c * 20} y={r * 20} width="20" height="20" fill="#18C918" stroke="#4B5563" strokeWidth="0.7" />
        ))}

        {/* 4-Color Center Home Triangles */}
        <polygon points="120,120 150,150 120,180" fill="#EF233C" stroke="#374151" strokeWidth="1" />
        <polygon points="120,120 180,120 150,150" fill="#0095FF" stroke="#374151" strokeWidth="1" />
        <polygon points="180,120 180,180 150,150" fill="#FFB800" stroke="#374151" strokeWidth="1" />
        <polygon points="120,180 180,180 150,150" fill="#18C918" stroke="#374151" strokeWidth="1" />

        {/* 3D Glossy Pin-Style Gotis */}
        {activePlayers.map((pl) =>
          tokens[pl].map((prog, idx) => {
            const [cx, cy] = getTokenPixel(pl, prog, idx);
            const movable = dice !== null && turn === pl && !(vsBot && pl !== 'red') && canMoveToken(pl, idx, dice);
            return (
              <g key={`${pl}-${idx}`} onClick={() => movable && moveToken(pl, idx, dice)} style={{ cursor: movable ? 'pointer' : 'default' }}>
                <ellipse cx={cx} cy={cy + 6} rx="6" ry="2.6" fill="rgba(0,0,0,0.45)" />
                <circle
                  cx={cx}
                  cy={cy}
                  r={movable ? 9 : 7.5}
                  fill={`url(#goti-${pl})`}
                  stroke={movable ? '#07060B' : '#FFFFFF'}
                  strokeWidth={movable ? 2.4 : 1.5}
                />
                <circle cx={cx - 2.2} cy={cy - 2.2} r="2.2" fill="rgba(255,255,255,0.8)" />
              </g>
            );
          })
        )}
      </svg>

      {!finished ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ gap: 10 }}
            disabled={dice !== null || (vsBot && turn !== 'red')}
            onClick={rollDice}
          >
            <Dice3DSvg value={dice || 5} rolling={dice !== null} />
            <span>{dice !== null ? `Rolled ${dice}` : vsBot && turn !== 'red' ? `${LUDO_PLAYERS[turn].name} Bot...` : 'Roll Dice'}</span>
          </button>
          <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>{status}</p>
        </div>
      ) : (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          gameTitle="LUDO"
          shareText={`TRENDPLAY · Ludo (${playerCount}P Fast)\n🎲 ${finished.answer} · Score: ${finished.score}`}
          onRestart={() => reset(vsBot, playerCount)}
        />
      )}
    </div>
  );
}
