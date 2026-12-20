'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { readEconomy } from '@/lib/economy';
import { playSound } from '@/lib/sound';
import {
  TRACK_LEN,
  RULE_DESC,
  createJackarooState,
  getActivePlayers,
  getLegalMoves,
  applyJackarooMove
} from '@/lib/jackarooRules';
import GameResultBanner from './GameResultBanner';

const PLAYER_COLORS = {
  p1: { name: 'Gold', main: '#F59E0B', hi: '#FEF08A', dark: '#92400E' },
  p2: { name: 'Blue', main: '#0EA5E9', hi: '#BAE6FD', dark: '#0369A1' },
  p3: { name: 'Red', main: '#EF4444', hi: '#FCA5A5', dark: '#991B1B' },
  p4: { name: 'Green', main: '#22C55E', hi: '#BBF7D0', dark: '#15803D' }
};

function CardSpecialCenter({ rank, color }) {
  if (rank === '4') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
        <span style={{ fontSize: '1.15rem', fontWeight: 900, color }}>-4</span>
        <span style={{ fontSize: '0.58rem', fontWeight: 800, color }}>◀◀◀</span>
      </div>
    );
  }
  if (rank === 'A' || rank === '2' || rank === 'K') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1, gap: 2 }}>
        <span style={{ fontSize: '0.6rem', color }}>▼</span>
        <span style={{ width: 11, height: 11, borderRadius: '50%', background: color, display: 'inline-block' }} />
        <span style={{ fontSize: '0.56rem', fontWeight: 900, color }}>
          {rank === 'A' ? '1/11' : rank === 'K' ? '13/KILL' : '2'}
        </span>
      </div>
    );
  }
  if (rank === '7') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
        <span style={{ fontSize: '1.15rem', fontWeight: 900, color }}>7</span>
        <span style={{ fontSize: '0.55rem', fontWeight: 800, color }}>SPLIT</span>
      </div>
    );
  }
  if (rank === 'J') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
        <span style={{ fontSize: '1rem', fontWeight: 900, color }}>●⇄●</span>
        <span style={{ fontSize: '0.55rem', fontWeight: 800, color }}>SWAP</span>
      </div>
    );
  }
  if (rank === '10') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
        <span style={{ fontSize: '1.1rem', fontWeight: 900, color }}>10</span>
        <span style={{ fontSize: '0.52rem', fontWeight: 800, color }}>OR DROP</span>
      </div>
    );
  }
  if (rank === 'Q') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
        <span style={{ fontSize: '1.1rem', fontWeight: 900, color }}>Q</span>
        <span style={{ fontSize: '0.55rem', fontWeight: 800, color }}>DROP</span>
      </div>
    );
  }
  return <div style={{ fontSize: '1.3rem', fontWeight: 900, lineHeight: 1, color }}>{rank}</div>;
}

const TRACK_2P = [
  [102, 104], [102, 88], [102, 72], [102, 56], [102, 40],
  [102, 24], [116, 24], [130, 24], [144, 24], [158, 24],
  [158, 40], [158, 56], [158, 72], [158, 88], [158, 104],
  [173, 114], [189, 126], [203, 142], [213, 160], [216, 180], [213, 200], [203, 218], [189, 234], [173, 246],
  [158, 256], [158, 272], [158, 288], [158, 304], [158, 320],
  [158, 336], [144, 336], [130, 336], [116, 336], [102, 336],
  [102, 320], [102, 304], [102, 288], [102, 272], [102, 256],
  [87, 246], [71, 234], [57, 218], [47, 200], [44, 180], [47, 160], [57, 142], [71, 126], [87, 114]
];

const ARM_4P_BASE = [
  [184, 248], [184, 266], [184, 284],
  [172, 288], [160, 288], [148, 288],
  [136, 284], [136, 266], [136, 248],
  [124, 232], [106, 214], [88, 196]
];
const TRACK_4P = [0, 1, 2, 3].flatMap((q) =>
  ARM_4P_BASE.map(([x, y]) => {
    let rx = x - 160;
    let ry = y - 160;
    for (let k = 0; k < q; k++) {
      const nx = -ry;
      const ny = rx;
      rx = nx;
      ry = ny;
    }
    return [160 + rx, 160 + ry];
  })
);

function getPoint(playerCount, pl, pos) {
  if (playerCount === 2) {
    if (pos >= 100) {
      const slot = pos - 100;
      return pl === 'p1' ? [130, 314 - slot * 18] : [130, 46 + slot * 18];
    }
    return TRACK_2P[((pos % TRACK_LEN) + TRACK_LEN) % TRACK_LEN];
  }
  if (pos >= 100) {
    const s = Math.max(0, Math.min(3, pos - 100));
    if (pl === 'p1') return [160, 268 - s * 16];
    if (pl === 'p2') return [52 + s * 16, 160];
    if (pl === 'p3') return [160, 52 + s * 16];
    return [268 - s * 16, 160];
  }
  return TRACK_4P[((pos % TRACK_LEN) + TRACK_LEN) % TRACK_LEN];
}

export function JackarooGame({ lobbyConfig }) {
  const initialCount = lobbyConfig?.playerCount === 4 ? 4 : 2;
  const playMode = lobbyConfig?.mode || 'bot';
  const [game, setGame] = useState(() => createJackarooState({ playerCount: initialCount, mode: playMode }));
  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedBall, setSelectedBall] = useState(null);
  const [splitA, setSplitA] = useState(3);
  const [isHopping, setIsHopping] = useState(false);
  const [hopOverride, setHopOverride] = useState(null); // { player, ballIdx, pos }
  const [showHelp, setShowHelp] = useState(false);
  const [turnTimer, setTurnTimer] = useState(30);
  const [status, setStatus] = useState('52 cards shuffled! Pick a card from your hand.');
  const [marbleSkin, setMarbleSkin] = useState('marble-gold');
  const timersRef = useRef([]);

  useEffect(() => {
    const eco = readEconomy();
    if (eco.equippedMarble) setMarbleSkin(eco.equippedMarble);
    return () => timersRef.current.forEach(clearTimeout);
  }, []);

  const activePlayers = getActivePlayers(game.playerCount);
  const currentMoves = selectedCard ? getLegalMoves(game, game.turn, selectedCard) : [];
  const lastPlayed = game.discardPile[game.discardPile.length - 1] || null;

  useEffect(() => {
    if (game.winner) return;
    setTurnTimer(30);
    const id = setInterval(() => {
      setTurnTimer((t) => (t <= 1 ? 30 : t - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [game.turn, game.winner]);

  const executeMove = useCallback((player, card, move) => {
    if (isHopping || game.winner) return;

    const finishMove = () => {
      const { state: next, log } = applyJackarooMove(game, player, card.id, move);
      setGame(next);
      setSelectedCard(null);
      setSelectedBall(null);
      setHopOverride(null);
      setIsHopping(false);
      setStatus(log);
      if (move.kills?.length) playSound('capture');
      else playSound('tap');

      if (next.winner) {
        const won = next.winner === 'p1' || next.winner === 'team_1_3';
        recordLocalGameResult('jackaroo', won ? 420 : 120, won, 1);
      }
    };

    if (move.type === 'move' && Array.isArray(move.path) && move.path.length > 0) {
      setIsHopping(true);
      const tp = move.targetPlayer || player;
      move.path.forEach((pos, idx) => {
        const tid = setTimeout(() => {
          playSound('tap');
          setHopOverride({ player: tp, ballIdx: move.ballIdx, pos });
          if (idx === move.path.length - 1) {
            const endTid = setTimeout(finishMove, 140);
            timersRef.current.push(endTid);
          }
        }, idx * 180);
        timersRef.current.push(tid);
      });
    } else {
      finishMove();
    }
  }, [game, isHopping]);

  // Bot turn
  useEffect(() => {
    if (game.winner || isHopping || game.mode === 'passplay' || game.turn === 'p1') return;
    const tid = setTimeout(() => {
      const hand = game.hands[game.turn];
      if (!hand || hand.length === 0) return;
      let chosenCard = hand[0];
      let chosenMove = getLegalMoves(game, game.turn, chosenCard)[0];
      for (const c of hand) {
        const ms = getLegalMoves(game, game.turn, c);
        const nonBurn = ms.find((m) => m.type !== 'burn');
        if (nonBurn) {
          chosenCard = c;
          chosenMove = nonBurn;
          break;
        }
      }
      if (chosenMove) executeMove(game.turn, chosenCard, chosenMove);
    }, 750);
    return () => clearTimeout(tid);
  }, [game, isHopping, executeMove]);

  const restartGame = (count = game.playerCount) => {
    timersRef.current.forEach(clearTimeout);
    setGame(createJackarooState({ playerCount: count, mode: game.mode }));
    setSelectedCard(null);
    setSelectedBall(null);
    setHopOverride(null);
    setIsHopping(false);
    setStatus('New 52-card Jackaroo match started!');
  };

  const getDisplayPos = (pl, idx) => {
    if (hopOverride && hopOverride.player === pl && hopOverride.ballIdx === idx) return hopOverride.pos;
    return game.marbles[pl][idx];
  };

  const isHumanTurn = game.mode === 'passplay' ? true : game.turn === 'p1';
  const activeHand = game.hands[game.turn] || [];
  const opponents = activePlayers.filter((p) => p !== 'p1');
  const splitMoves = currentMoves.filter((m) => m.type === 'split7');

  return (
    <div
      style={{
        textAlign: 'center',
        background: 'radial-gradient(circle at 50% 40%, #0D4A31 0%, #06281A 100%)',
        borderRadius: 20,
        padding: '14px 12px 18px',
        border: '1px solid rgba(250, 204, 21, 0.28)',
        position: 'relative'
      }}
    >
      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          {lobbyConfig?.onBackToLobby && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={lobbyConfig.onBackToLobby}>
              ← Lobby
            </button>
          )}
          <span style={{ fontSize: '0.74rem', fontWeight: 800, padding: '4px 9px', borderRadius: 99, background: 'rgba(0,0,0,0.45)', color: '#FDE68A' }}>
            DECK {game.deck.length}/52
          </span>
          <span style={{ fontSize: '0.74rem', fontWeight: 800, padding: '4px 9px', borderRadius: 99, background: 'rgba(0,0,0,0.45)', color: '#A7F3D0' }}>
            DISCARD {game.discardPile.length}
          </span>
          <span style={{ fontSize: '0.74rem', fontWeight: 800, padding: '4px 9px', borderRadius: 99, background: 'rgba(255,46,166,0.2)', color: '#FF9AD5' }}>
            {PLAYER_COLORS[game.turn].name}’s Turn · {turnTimer}s
          </span>
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowHelp(true)}>
            ? Card Rules
          </button>
          {[2, 4].map((c) => (
            <button
              key={c}
              type="button"
              className={`pill ${game.playerCount === c ? 'active' : ''}`}
              onClick={() => restartGame(c)}
            >
              {c}P
            </button>
          ))}
        </div>
      </div>

      {/* Opponents Face-Down Card Counts */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
        {opponents.map((opp) => (
          <div
            key={opp}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              borderRadius: 99,
              background: game.turn === opp ? 'rgba(250,204,21,0.2)' : 'rgba(0,0,0,0.35)',
              border: game.turn === opp ? `1px solid ${PLAYER_COLORS[opp].main}` : '1px solid rgba(255,255,255,0.1)',
              fontSize: '0.74rem',
              fontWeight: 700
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: PLAYER_COLORS[opp].main }} />
            <span>{opp.toUpperCase()}</span>
            <span style={{ opacity: 0.8 }}>🂠 × {game.hands[opp].length}</span>
          </div>
        ))}
      </div>

      {/* Board SVG */}
      {game.playerCount === 2 ? (
        <svg viewBox="0 0 260 360" style={{ width: '100%', maxWidth: 280, margin: '0 auto 10px', display: 'block', filter: 'drop-shadow(0 14px 26px rgba(0,0,0,0.55))' }}>
          <defs>
            <linearGradient id="oakBoard2P" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F1D8AE" />
              <stop offset="100%" stopColor="#D7AE71" />
            </linearGradient>
            {Object.entries(PLAYER_COLORS).map(([pl, cfg]) => (
              <radialGradient key={pl} id={`jmarble-${pl}`} cx="32%" cy="28%" r="70%">
                <stop offset="0%" stopColor={cfg.hi} />
                <stop offset="55%" stopColor={cfg.main} />
                <stop offset="100%" stopColor={cfg.dark} />
              </radialGradient>
            ))}
          </defs>
          <path d="M84,14 Q130,6 176,14 Q202,38 228,62 Q248,120 248,180 Q248,240 228,298 Q202,322 176,346 Q130,354 84,346 Q58,322 32,298 Q12,240 12,180 Q12,120 32,62 Q58,38 84,14 Z" fill="url(#oakBoard2P)" stroke="#FACC15" strokeWidth="4" />
          <path d="M87,19 Q130,12 173,19 Q198,42 223,66 Q242,122 242,180 Q242,238 223,294 Q198,318 173,341 Q130,348 87,341 Q62,318 37,294 Q18,238 18,180 Q18,122 37,66 Q62,42 87,19 Z" fill="none" stroke="#15803D" strokeWidth="2" />

          {Array.from({ length: TRACK_LEN }).map((_, i) => {
            const [x, y] = TRACK_2P[i];
            const isDest = currentMoves.some((m) => m.dest === i && (selectedBall === null || m.ballIdx === selectedBall));
            return <circle key={i} cx={x} cy={y} r={isDest ? 5.8 : 4.5} fill={isDest ? '#C5F36A' : '#7D522D'} stroke="#5A391E" strokeWidth="0.9" />;
          })}

          {[0, 1, 2, 3].map((slot) => (
            <g key={`lane-${slot}`}>
              <circle cx="130" cy={314 - slot * 18} r="5.4" fill="#7D522D" stroke={PLAYER_COLORS.p1.main} strokeWidth="2" />
              <circle cx="130" cy={46 + slot * 18} r="5.4" fill="#7D522D" stroke={PLAYER_COLORS.p2.main} strokeWidth="2" />
            </g>
          ))}

          {lastPlayed && (
            <g transform="translate(130 180) rotate(-8)">
              <rect x="-18" y="-26" width="36" height="52" rx="5" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.4" />
              <text x="0" y="6" textAnchor="middle" fill={lastPlayed.suit === '♥' || lastPlayed.suit === '♦' ? '#DC2626' : '#111827'} fontSize="15" fontWeight="900">
                {lastPlayed.rank === '4' ? '-4' : `${lastPlayed.rank}${lastPlayed.suit}`}
              </text>
            </g>
          )}

          {['p1', 'p2'].map((pl) =>
            [0, 1, 2, 3].map((idx) => {
              const pos = getDisplayPos(pl, idx);
              const baseCoords = pl === 'p1' ? [[54, 282], [68, 296], [54, 310], [40, 296]] : [[206, 50], [220, 64], [206, 78], [192, 64]];
              const [cx, cy] = pos < 0 ? baseCoords[idx] : getPoint(2, pl, pos);
              const isMovable = isHumanTurn && pl === game.turn && currentMoves.some((m) => m.ballIdx === idx);
              return (
                <g
                  key={`${pl}-${idx}`}
                  onClick={() => {
                    if (!isMovable || !selectedCard) return;
                    const matching = currentMoves.filter((m) => m.ballIdx === idx);
                    if (matching.length === 1) executeMove(game.turn, selectedCard, matching[0]);
                    else setSelectedBall(idx);
                  }}
                  style={{ cursor: isMovable ? 'pointer' : 'default' }}
                >
                  <circle cx={cx} cy={cy} r={isMovable ? 8.4 : 6.8} fill={`url(#jmarble-${pl})`} stroke={isMovable ? '#C5F36A' : '#FFFFFF'} strokeWidth={isMovable ? 2.2 : 1.1} />
                  <circle cx={cx - 2} cy={cy - 2} r="2" fill="rgba(255,255,255,0.85)" />
                </g>
              );
            })
          )}
        </svg>
      ) : (
        <svg viewBox="0 0 320 320" style={{ width: '100%', maxWidth: 320, margin: '0 auto 10px', display: 'block', filter: 'drop-shadow(0 14px 26px rgba(0,0,0,0.55))' }}>
          <defs>
            <linearGradient id="woodCream" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F1D8AE" />
              <stop offset="100%" stopColor="#D7AE71" />
            </linearGradient>
            {Object.entries(PLAYER_COLORS).map(([pl, cfg]) => (
              <radialGradient key={pl} id={`jmarble4-${pl}`} cx="32%" cy="28%" r="70%">
                <stop offset="0%" stopColor={cfg.hi} />
                <stop offset="55%" stopColor={cfg.main} />
                <stop offset="100%" stopColor={cfg.dark} />
              </radialGradient>
            ))}
          </defs>
          <path d="M116,18 Q160,10 204,18 Q218,22 222,42 Q242,46 258,62 Q274,78 278,98 Q298,102 302,116 Q310,160 302,204 Q298,218 278,222 Q274,242 258,258 Q242,274 222,278 Q218,298 204,302 Q160,310 116,302 Q102,298 98,278 Q78,274 62,258 Q46,242 42,222 Q22,218 18,204 Q10,160 18,116 Q22,102 42,98 Q46,78 62,62 Q78,46 98,42 Q102,22 116,18 Z" fill="url(#woodCream)" stroke="#FACC15" strokeWidth="4" />
          {Array.from({ length: TRACK_LEN }).map((_, i) => {
            const [x, y] = TRACK_4P[i];
            const isDest = currentMoves.some((m) => m.dest === i);
            return <circle key={i} cx={x} cy={y} r={isDest ? 5.6 : 4.2} fill={isDest ? '#C5F36A' : '#7D522D'} stroke="#5A391E" strokeWidth="0.9" />;
          })}
          {[0, 1, 2, 3].map((slot) =>
            activePlayers.map((pl) => {
              const [hx, hy] = getPoint(4, pl, 100 + slot);
              return <circle key={`h-${pl}-${slot}`} cx={hx} cy={hy} r="4.8" fill="#7D522D" stroke={PLAYER_COLORS[pl].main} strokeWidth="1.8" />;
            })
          )}
          {lastPlayed && (
            <g transform="translate(160 160) rotate(-8)">
              <rect x="-16" y="-23" width="32" height="46" rx="4" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.2" />
              <text x="0" y="5" textAnchor="middle" fill={lastPlayed.suit === '♥' || lastPlayed.suit === '♦' ? '#DC2626' : '#111827'} fontSize="14" fontWeight="900">
                {lastPlayed.rank === '4' ? '-4' : `${lastPlayed.rank}${lastPlayed.suit}`}
              </text>
            </g>
          )}
          {activePlayers.map((pl) =>
            [0, 1, 2, 3].map((idx) => {
              const pos = getDisplayPos(pl, idx);
              const baseCenters = { p1: [68, 252], p2: [68, 68], p3: [252, 68], p4: [252, 252] };
              const offsets = [[0, -11], [11, 0], [0, 11], [-11, 0]];
              const [cx, cy] = pos < 0 ? [baseCenters[pl][0] + offsets[idx][0], baseCenters[pl][1] + offsets[idx][1]] : getPoint(4, pl, pos);
              const isMovable = isHumanTurn && pl === game.turn && currentMoves.some((m) => m.ballIdx === idx);
              return (
                <g
                  key={`${pl}-${idx}`}
                  onClick={() => {
                    if (!isMovable || !selectedCard) return;
                    const matching = currentMoves.filter((m) => m.ballIdx === idx);
                    if (matching.length === 1) executeMove(game.turn, selectedCard, matching[0]);
                    else setSelectedBall(idx);
                  }}
                  style={{ cursor: isMovable ? 'pointer' : 'default' }}
                >
                  <circle cx={cx} cy={cy} r={isMovable ? 7.6 : 6.2} fill={`url(#jmarble4-${pl})`} stroke={isMovable ? '#C5F36A' : '#FFFFFF'} strokeWidth={isMovable ? 2 : 1.1} />
                  <circle cx={cx - 1.8} cy={cy - 1.8} r="1.8" fill="rgba(255,255,255,0.85)" />
                </g>
              );
            })
          )}
        </svg>
      )}

      {!game.winner ? (
        <>
          <p style={{ fontSize: '0.84rem', marginBottom: 10, color: '#ECFDF5', fontWeight: 600 }}>{status}</p>

          {/* Fanned Hand */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            {activeHand.map((card, i) => {
              const active = selectedCard?.id === card.id;
              const isRed = card.suit === '♥' || card.suit === '♦';
              const ink = isRed ? '#DC2626' : '#111827';
              const tilt = (i - (activeHand.length - 1) / 2) * 3;
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={!isHumanTurn || isHopping}
                  onClick={() => {
                    setSelectedCard(card);
                    setSelectedBall(null);
                  }}
                  style={{
                    width: 68,
                    height: 98,
                    borderRadius: 11,
                    padding: '5px 6px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    border: active ? '2.5px solid #C5F36A' : '1px solid #D1D5DB',
                    background: '#FFFFFF',
                    color: ink,
                    boxShadow: active ? '0 0 18px rgba(197,243,106,0.55)' : '0 6px 14px rgba(0,0,0,0.45)',
                    transform: active ? 'translateY(-10px) scale(1.04)' : `rotate(${tilt}deg)`,
                    transition: 'transform 0.15s ease',
                    cursor: isHumanTurn ? 'pointer' : 'default'
                  }}
                >
                  <div style={{ alignSelf: 'flex-start', lineHeight: 1, fontWeight: 900, fontSize: '0.82rem' }}>
                    {card.rank}<span style={{ fontSize: '0.7rem', marginLeft: 1 }}>{card.suit}</span>
                  </div>
                  <CardSpecialCenter rank={card.rank} color={ink} />
                  <div style={{ alignSelf: 'flex-end', lineHeight: 1, fontWeight: 900, fontSize: '0.82rem', transform: 'rotate(180deg)' }}>
                    {card.rank}<span style={{ fontSize: '0.7rem', marginLeft: 1 }}>{card.suit}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Action Panel for Selected Card */}
          {selectedCard && isHumanTurn && (
            <div style={{ padding: 12, borderRadius: 12, background: 'rgba(6, 38, 26, 0.9)', border: '1px solid rgba(250,204,21,0.35)', maxWidth: 480, margin: '0 auto' }}>
              <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#FDE68A', marginBottom: 8 }}>
                {selectedCard.id}: {RULE_DESC[selectedCard.rank]}
              </div>

              {selectedCard.rank === '7' && splitMoves.length > 0 && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.8rem', color: '#ECFDF5' }}>Split 7:</span>
                  <input type="range" min={1} max={6} value={splitA} onChange={(e) => setSplitA(Number(e.target.value))} />
                  <span style={{ fontWeight: 800, color: '#C5F36A' }}>{splitA} + {7 - splitA}</span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const match = splitMoves.find((m) => m.stepsA === splitA) || splitMoves[0];
                      executeMove(game.turn, selectedCard, match);
                    }}
                  >
                    Confirm Split
                  </button>
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                {currentMoves
                  .filter((m) => m.type !== 'split7')
                  .slice(0, 6)
                  .map((m, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`btn btn-sm ${m.type === 'burn' ? 'btn-secondary' : 'btn-primary'}`}
                      onClick={() => executeMove(game.turn, selectedCard, m)}
                    >
                      {m.type === 'enter'
                        ? `Enter Ball #${m.ballIdx + 1}`
                        : m.type === 'move'
                          ? `Move ${m.targetPlayer?.toUpperCase()} #${m.ballIdx + 1} (${m.steps > 0 ? `+${m.steps}` : m.steps})`
                          : m.type === 'swap'
                            ? `Swap #${m.myBallIdx + 1} ⇄ ${m.oppPlayer.toUpperCase()} #${m.oppBallIdx + 1}`
                            : m.type === 'discard_opp'
                              ? `Force ${m.oppPlayer.toUpperCase()} Discard`
                              : 'Discard Card'}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <GameResultBanner
          slug="jackaroo"
          won={game.winner === 'p1' || game.winner === 'team_1_3'}
          score={game.winner === 'p1' || game.winner === 'team_1_3' ? 420 : 120}
          detail={`Winner: ${game.winner.toUpperCase()}`}
          onPlayAgain={() => restartGame(game.playerCount)}
        />
      )}

      {/* Card Rules Help Modal */}
      {showHelp && (
        <div className="tp-modal-backdrop" onClick={() => setShowHelp(false)}>
          <div className="tp-modal-card" style={{ maxWidth: 460, textAlign: 'left' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>Jackaroo Card Rules</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowHelp(false)}>Close</button>
            </div>
            <div style={{ display: 'grid', gap: 6, fontSize: '0.84rem' }}>
              {Object.entries(RULE_DESC).map(([rk, desc]) => (
                <div key={rk} style={{ display: 'flex', gap: 10 }}>
                  <strong style={{ minWidth: 28, color: '#FDE68A' }}>{rk}</strong>
                  <span>{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
