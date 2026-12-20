'use client';

import { useState, useEffect, useCallback } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { playSound } from '@/lib/sound';
import GameResultBanner from './GameResultBanner';

// Standard 52-cell outer loop (row, col on 15x15 grid)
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
  cyan: [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]]
};

const START_OFFSET = { red: 0, cyan: 26 };
const SAFE_GLOBAL = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const FAST_MODE_SECS = 300; // 5-minute Fast Mode

function getTokenCoord(player, progress, idx) {
  if (progress < 0) {
    const base = player === 'red' ? [[2,2],[2,3],[3,2],[3,3]] : [[11,11],[11,12],[12,11],[12,12]];
    return base[idx];
  }
  if (progress >= 57) return [7, 7];
  if (progress >= 51) return HOME_STRETCH[player][progress - 51];
  const gIdx = (START_OFFSET[player] + progress) % 52;
  return OUTER_PATH[gIdx];
}

export function LudoGame() {
  const [vsBot, setVsBot] = useState(true);
  const [tokens, setTokens] = useState({ red: [-1, -1, -1, -1], cyan: [-1, -1, -1, -1] });
  const [turn, setTurn] = useState('red');
  const [dice, setDice] = useState(null);
  const [timeLeft, setTimeLeft] = useState(FAST_MODE_SECS);
  const [status, setStatus] = useState('Roll the dice to begin!');
  const [finished, setFinished] = useState(null);

  const redHome = tokens.red.filter((p) => p >= 57).length;
  const cyanHome = tokens.cyan.filter((p) => p >= 57).length;

  const reset = useCallback((bot = vsBot) => {
    setVsBot(bot);
    setTokens({ red: [-1, -1, -1, -1], cyan: [-1, -1, -1, -1] });
    setTurn('red');
    setDice(null);
    setTimeLeft(FAST_MODE_SECS);
    setStatus('Roll the dice to begin!');
    setFinished(null);
  }, [vsBot]);

  useEffect(() => {
    if (finished) return undefined;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          const rScore = tokens.red.reduce((s, p) => s + Math.max(0, p), 0);
          const cScore = tokens.cyan.reduce((s, p) => s + Math.max(0, p), 0);
          const won = rScore >= cScore;
          const pts = won ? 750 : 200;
          recordLocalGameResult({ slug: 'ludo', won, score: pts });
          setFinished({ won, score: pts, answer: `5-Min Time Up! Red ${redHome}/4 · Cyan ${cyanHome}/4` });
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [finished, tokens, redHome, cyanHome]);

  const canMoveToken = useCallback((player, tIdx, roll) => {
    const p = tokens[player][tIdx];
    if (p >= 57) return false;
    if (p < 0) return roll === 6;
    return p + roll <= 57;
  }, [tokens]);

  const moveToken = useCallback((player, tIdx, roll) => {
    if (!canMoveToken(player, tIdx, roll)) return;
    const opp = player === 'red' ? 'cyan' : 'red';
    const nextTokens = { red: [...tokens.red], cyan: [...tokens.cyan] };
    const cur = nextTokens[player][tIdx];
    const nextPos = cur < 0 ? 0 : cur + roll;
    nextTokens[player][tIdx] = nextPos;

    let captured = false;
    if (nextPos >= 0 && nextPos < 51) {
      const gIdx = (START_OFFSET[player] + nextPos) % 52;
      if (!SAFE_GLOBAL.has(gIdx)) {
        nextTokens[opp] = nextTokens[opp].map((op) => {
          if (op >= 0 && op < 51 && (START_OFFSET[opp] + op) % 52 === gIdx) {
            captured = true;
            return -1;
          }
          return op;
        });
      }
    }

    setTokens(nextTokens);
    setDice(null);
    playSound(captured || nextPos >= 57 ? 'correct' : 'tap');

    if (nextTokens[player].every((p) => p >= 57)) {
      const won = !vsBot || player === 'red';
      const pts = won ? 900 : 0;
      recordLocalGameResult({ slug: 'ludo', won, score: pts });
      setFinished({ won, score: pts, answer: `${player === 'red' ? 'Red' : 'Cyan'} brought all 4 tokens home!` });
      return;
    }

    if (roll === 6 || captured) {
      setStatus(`${player === 'red' ? 'Red' : 'Cyan'} gets a bonus roll!`);
    } else {
      const nextTurn = opp;
      setTurn(nextTurn);
      setStatus(`${nextTurn === 'red' ? 'Red' : vsBot ? 'Bot (Cyan)' : 'Cyan'}'s turn — Roll Dice`);
    }
  }, [tokens, canMoveToken, vsBot]);

  const rollDice = useCallback(() => {
    if (finished || dice !== null) return;
    const roll = Math.floor(Math.random() * 6) + 1;
    setDice(roll);
    playSound('tap');
    const movable = [0, 1, 2, 3].filter((i) => canMoveToken(turn, i, roll));
    if (movable.length === 0) {
      setStatus(`${turn === 'red' ? 'Red' : 'Cyan'} rolled ${roll} — No valid moves.`);
      setTimeout(() => {
        setDice(null);
        const opp = turn === 'red' ? 'cyan' : 'red';
        setTurn(opp);
        setStatus(`${opp === 'red' ? 'Red' : vsBot ? 'Bot (Cyan)' : 'Cyan'}'s turn`);
      }, 650);
    } else if (movable.length === 1 && !(vsBot && turn === 'cyan')) {
      setTimeout(() => moveToken(turn, movable[0], roll), 300);
    } else {
      setStatus(`Rolled ${roll}! Tap a glowing token to move.`);
    }
  }, [finished, dice, turn, canMoveToken, moveToken, vsBot]);

  useEffect(() => {
    if (!vsBot || turn !== 'cyan' || finished) return undefined;
    if (dice === null) {
      const id = setTimeout(rollDice, 450);
      return () => clearTimeout(id);
    }
    const movable = [0, 1, 2, 3].filter((i) => canMoveToken('cyan', i, dice));
    if (movable.length > 0) {
      const id = setTimeout(() => {
        const best = movable.sort((a, b) => tokens.cyan[b] - tokens.cyan[a])[0];
        moveToken('cyan', best, dice);
      }, 450);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [vsBot, turn, finished, dice, rollDice, canMoveToken, moveToken, tokens.cyan]);

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.84rem', fontWeight: 700 }}>
          <span style={{ color: '#FF2EA6' }}>Red: {redHome}/4</span>
          <span style={{ color: '#00E5FF' }}>Cyan: {cyanHome}/4</span>
          <span style={{ color: 'var(--amber)' }}>⏱ {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}</span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={`pill${vsBot ? ' active' : ''}`} style={{ minHeight: 34, padding: '0 10px', fontSize: '0.76rem' }} onClick={() => reset(true)}>vs Bot</button>
          <button type="button" className={`pill${!vsBot ? ' active' : ''}`} style={{ minHeight: 34, padding: '0 10px', fontSize: '0.76rem' }} onClick={() => reset(false)}>2P Pass &amp; Play</button>
        </div>
      </div>

      <svg viewBox="0 0 300 300" style={{ width: '100%', maxWidth: 340, margin: '0 auto 12px', display: 'block', borderRadius: 12, border: '2px solid var(--border-strong)', background: '#0e0c16' }}>
        {/* Home yards */}
        <rect x="0" y="0" width="120" height="120" fill="rgba(255,46,166,0.16)" stroke="#FF2EA6" strokeWidth="1" />
        <rect x="180" y="0" width="120" height="120" fill="rgba(163,230,53,0.1)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        <rect x="0" y="180" width="120" height="120" fill="rgba(245,158,11,0.1)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        <rect x="180" y="180" width="120" height="120" fill="rgba(0,229,255,0.16)" stroke="#00E5FF" strokeWidth="1" />
        {/* Center trophy zone */}
        <rect x="120" y="120" width="60" height="60" fill="rgba(197,243,106,0.14)" stroke="var(--lime)" strokeWidth="1.5" />
        <text x="150" y="156" textAnchor="middle" fill="#F2F0E9" fontSize="18">👑</text>

        {/* Track cells */}
        {OUTER_PATH.map(([r, c], gi) => (
          <rect
            key={gi}
            x={c * 20}
            y={r * 20}
            width="20"
            height="20"
            fill={SAFE_GLOBAL.has(gi) ? 'rgba(245,158,11,0.22)' : 'rgba(255,255,255,0.04)'}
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="0.6"
          />
        ))}
        {HOME_STRETCH.red.slice(0, 5).map(([r, c], i) => (
          <rect key={`rh-${i}`} x={c * 20} y={r * 20} width="20" height="20" fill="rgba(255,46,166,0.28)" stroke="rgba(255,46,166,0.5)" strokeWidth="0.6" />
        ))}
        {HOME_STRETCH.cyan.slice(0, 5).map(([r, c], i) => (
          <rect key={`ch-${i}`} x={c * 20} y={r * 20} width="20" height="20" fill="rgba(0,229,255,0.28)" stroke="rgba(0,229,255,0.5)" strokeWidth="0.6" />
        ))}

        {/* Tokens */}
        {['red', 'cyan'].map((pl) =>
          tokens[pl].map((prog, idx) => {
            const [r, c] = getTokenCoord(pl, prog, idx);
            const movable = dice !== null && turn === pl && !(vsBot && pl === 'cyan') && canMoveToken(pl, idx, dice);
            return (
              <g key={`${pl}-${idx}`} onClick={() => movable && moveToken(pl, idx, dice)} style={{ cursor: movable ? 'pointer' : 'default' }}>
                <circle
                  cx={c * 20 + 10}
                  cy={r * 20 + 10}
                  r={movable ? 8.5 : 7}
                  fill={pl === 'red' ? '#FF2EA6' : '#00E5FF'}
                  stroke={movable ? '#C5F36A' : '#07060B'}
                  strokeWidth={movable ? 2.5 : 1.5}
                />
              </g>
            );
          })
        )}
      </svg>

      {!finished ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={dice !== null || (vsBot && turn === 'cyan')}
            onClick={rollDice}
          >
            {dice !== null ? `🎲 Rolled: ${dice}` : vsBot && turn === 'cyan' ? 'Bot Rolling...' : '🎲 Roll Dice'}
          </button>
          <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>{status}</p>
        </div>
      ) : (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          gameTitle="LUDO"
          shareText={`TRENDPLAY · Ludo (5-Min Fast)\n🎲 ${finished.answer} · Score: ${finished.score}`}
          onRestart={() => reset(vsBot)}
        />
      )}
    </div>
  );
}
