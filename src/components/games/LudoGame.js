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

function Dice3DRedSvg({ value, rolling, rollTick = 0 }) {
  const pipMap = {
    1: [[24, 14]],
    2: [[17, 10], [31, 18]],
    3: [[17, 10], [24, 14], [31, 18]],
    4: [[17, 10], [31, 10], [17, 18], [31, 18]],
    5: [[17, 10], [31, 10], [24, 14], [17, 18], [31, 18]],
    6: [[17, 9], [31, 9], [17, 14], [31, 14], [17, 19], [31, 19]]
  };
  const pips = pipMap[value] || [[24, 14]];
  const angle = rolling ? (rollTick % 2 === 0 ? -24 : 24) : 0;
  const scale = rolling ? 1.15 : 1;
  return (
    <svg
      width="42"
      height="42"
      viewBox="0 0 48 48"
      aria-hidden="true"
      style={{
        transform: `rotate(${angle}deg) scale(${scale})`,
        transition: 'transform 0.08s ease',
        filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.45))'
      }}
    >
      <defs>
        <linearGradient id="redDiceTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF4D5E" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
        <linearGradient id="redDiceLeft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <linearGradient id="redDiceRight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B91C1C" />
          <stop offset="100%" stopColor="#7F1D1D" />
        </linearGradient>
      </defs>
      <polygon points="24,3 45,14 24,25 3,14" fill="url(#redDiceTop)" stroke="#FCA5A5" strokeWidth="0.9" strokeLinejoin="round" />
      <polygon points="3,14 24,25 24,45 3,34" fill="url(#redDiceLeft)" stroke="#7F1D1D" strokeWidth="0.8" strokeLinejoin="round" />
      <polygon points="45,14 24,25 24,45 45,34" fill="url(#redDiceRight)" stroke="#7F1D1D" strokeWidth="0.8" strokeLinejoin="round" />
      {pips.map(([cx, cy], i) => (
        <ellipse key={i} cx={cx} cy={cy} rx="2.7" ry="1.9" fill="#FFFFFF" />
      ))}
      <circle cx="9.5" cy="27" r="1.9" fill="#FFFFFF" />
      <circle cx="17.5" cy="33" r="1.9" fill="#FFFFFF" />
      <circle cx="30" cy="34" r="1.9" fill="#FFFFFF" />
      <circle cx="38" cy="27" r="1.9" fill="#FFFFFF" />
      <circle cx="34" cy="30.5" r="1.9" fill="#FFFFFF" />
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
  const [isRolling, setIsRolling] = useState(false);
  const [rollFace, setRollFace] = useState(5);
  const [rollTick, setRollTick] = useState(0);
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
    if (finished || dice !== null || isRolling) return;
    setIsRolling(true);
    playSound('tap');
    let step = 0;
    const anim = setInterval(() => {
      step += 1;
      setRollFace(Math.floor(Math.random() * 6) + 1);
      setRollTick(step);
      if (step >= 6) {
        clearInterval(anim);
        const roll = Math.floor(Math.random() * 6) + 1;
        setIsRolling(false);
        setRollFace(roll);
        setDice(roll);
        const movable = [0, 1, 2, 3].filter((i) => canMoveToken(turn, i, roll));
        if (movable.length === 0) {
          setStatus(`${LUDO_PLAYERS[turn].name} rolled ${roll} — No valid moves.`);
          setTimeout(() => {
            setDice(null);
            const nextTurn = activePlayers[(activePlayers.indexOf(turn) + 1) % activePlayers.length];
            setTurn(nextTurn);
            const isBotNext = vsBot && nextTurn !== 'red';
            setStatus(`${isBotNext ? `${LUDO_PLAYERS[nextTurn].name} Bot` : LUDO_PLAYERS[nextTurn].name}'s turn`);
          }, 2000);
        } else if (movable.length === 1 && !(vsBot && turn !== 'red')) {
          setStatus(`Rolled ${roll}! Moving pawn...`);
          setTimeout(() => moveToken(turn, movable[0], roll), 2000);
        } else {
          setStatus(`Rolled ${roll}! Tap a glowing pawn to move.`);
        }
      }
    }, 85);
  }, [finished, dice, isRolling, turn, canMoveToken, moveToken, activePlayers, vsBot]);

  useEffect(() => {
    if (!vsBot || turn === 'red' || finished || isRolling) return undefined;
    if (dice === null) {
      const id = setTimeout(rollDice, 500);
      return () => clearTimeout(id);
    }
    const movable = [0, 1, 2, 3].filter((i) => canMoveToken(turn, i, dice));
    if (movable.length > 0) {
      const id = setTimeout(() => {
        const best = movable.sort((a, b) => tokens[turn][b] - tokens[turn][a])[0];
        moveToken(turn, best, dice);
      }, 2000);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [vsBot, turn, finished, dice, isRolling, rollDice, canMoveToken, moveToken, tokens]);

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

      {/* === CLASSIC PLAY-STORE LUDO BOARD WITH CENTER ROLLING 3D DICE === */}
      <div style={{ position: 'relative', width: '100%', maxWidth: 360, margin: '0 auto 14px' }}>
        <svg viewBox="0 0 300 300" style={{ width: '100%', display: 'block', borderRadius: 16, border: '3px solid #1F2937', background: '#FFFFFF', boxShadow: '0 16px 40px rgba(0,0,0,0.55)' }}>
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

        {/* 3D Cone Pawn-Style Gotis */}
        {activePlayers.map((pl) =>
          tokens[pl].map((prog, idx) => {
            const [cx, cy] = getTokenPixel(pl, prog, idx);
            const movable = dice !== null && turn === pl && !(vsBot && pl !== 'red') && canMoveToken(pl, idx, dice);
            const cfg = LUDO_PLAYERS[pl];
            return (
              <g
                key={`${pl}-${idx}`}
                onClick={() => movable && moveToken(pl, idx, dice)}
                style={{
                  cursor: movable ? 'pointer' : 'default',
                  transform: movable ? 'translateY(-2px)' : 'none',
                  transition: 'transform 0.15s ease'
                }}
              >
                <ellipse cx={cx} cy={cy + 6.5} rx="6.8" ry="2.8" fill="rgba(0,0,0,0.45)" />
                {/* Tapered Pawn Cone Body */}
                <path
                  d={`M ${cx - 6.2},${cy + 5} Q ${cx},${cy + 8.5} ${cx + 6.2},${cy + 5} L ${cx + 2.5},${cy - 4.5} L ${cx - 2.5},${cy - 4.5} Z`}
                  fill={`url(#goti-${pl})`}
                  stroke={movable ? '#07060B' : '#FFFFFF'}
                  strokeWidth={movable ? 1.8 : 1}
                />
                {/* Spherical Pawn Head */}
                <circle
                  cx={cx}
                  cy={cy - 6.2}
                  r={movable ? 4.8 : 4.2}
                  fill={`url(#goti-${pl})`}
                  stroke={movable ? '#07060B' : cfg.dark}
                  strokeWidth={movable ? 1.6 : 0.8}
                />
                <circle cx={cx - 1.3} cy={cy - 7.4} r="1.4" fill="rgba(255,255,255,0.85)" />
              </g>
            );
          })
        )}
      </svg>

        {(isRolling || dice !== null) && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: `translate(-50%, ${isRolling ? '-62%' : '-50%'}) scale(${isRolling ? 1.25 : 1})`,
              transition: 'transform 0.14s cubic-bezier(0.34, 1.56, 0.64, 1)',
              pointerEvents: 'none',
              zIndex: 5,
              padding: 8,
              borderRadius: 18,
              background: 'rgba(7, 6, 11, 0.48)',
              backdropFilter: 'blur(3px)',
              boxShadow: '0 12px 30px rgba(0,0,0,0.55)'
            }}
          >
            <div style={{ transform: 'scale(1.45)', transformOrigin: 'center' }}>
              <Dice3DRedSvg value={isRolling ? rollFace : dice} rolling={isRolling} rollTick={rollTick} />
            </div>
          </div>
        )}
      </div>

      {!finished ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ gap: 12, padding: '10px 22px', minHeight: 56 }}
            disabled={dice !== null || isRolling || (vsBot && turn !== 'red')}
            onClick={rollDice}
          >
            <Dice3DRedSvg value={isRolling ? rollFace : (dice || rollFace)} rolling={isRolling} rollTick={rollTick} />
            <span style={{ fontSize: '1rem', fontWeight: 800 }}>
              {isRolling ? 'Rolling...' : dice !== null ? `Rolled ${dice}` : vsBot && turn !== 'red' ? `${LUDO_PLAYERS[turn].name} Bot...` : 'Roll Dice'}
            </span>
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
