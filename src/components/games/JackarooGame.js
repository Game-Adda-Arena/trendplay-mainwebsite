'use client';

import { useState, useEffect, useCallback } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { readEconomy } from '@/lib/economy';
import { playSound } from '@/lib/sound';
import GameResultBanner from './GameResultBanner';

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const TRACK_LEN = 48;

const RULE_DESC = {
  A: 'Move 1 or 11 steps, OR bring out a New Ball',
  2: 'Move 2 steps, OR bring out a New Ball',
  3: 'Move 3 steps',
  4: 'Move -4 steps (backwards)',
  5: 'Move ANY open ball (yours or opponent) 5 steps',
  6: 'Move 6 steps',
  7: 'Split 7 steps across 2 balls (4 + 3)',
  8: 'Move 8 steps',
  9: 'Move 9 steps',
  10: 'Move 10 steps OR force opponent discard',
  J: 'Swap your ball with an opponent’s open ball',
  Q: 'Discard 1 random card from an opponent’s hand',
  K: 'Move 13 steps (kill-all on path) OR New Ball'
};

function buildDeck52() {
  const deck = [];
  for (const s of SUITS) for (const r of RANKS) deck.push({ id: `${r}${s}`, rank: r, suit: s });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const MARBLE_STYLES = {
  'marble-neon': { p1: '#FF2EA6', p1Hi: '#FF9AD5' },
  'marble-gold': { p1: '#F59E0B', p1Hi: '#FEF08A' },
  'marble-fire': { p1: '#EF4444', p1Hi: '#FDBA74' },
  'marble-emoji': { p1: '#FF2EA6', p1Hi: '#FF9AD5' }
};

// Precomputed 48-hole 2P Elongated Octagon track (260x360)
const TRACK_2P = [
  // Top arm left column going up (5)
  [102, 104], [102, 88], [102, 72], [102, 56], [102, 40],
  // Top cap going right (5)
  [102, 24], [116, 24], [130, 24], [144, 24], [158, 24],
  // Top arm right column going down (5)
  [158, 40], [158, 56], [158, 72], [158, 88], [158, 104],
  // Right bulge going down (9)
  [173, 114], [189, 126], [203, 142], [213, 160], [216, 180], [213, 200], [203, 218], [189, 234], [173, 246],
  // Bottom arm right column going down (5)
  [158, 256], [158, 272], [158, 288], [158, 304], [158, 320],
  // Bottom cap going left (5)
  [158, 336], [144, 336], [130, 336], [116, 336], [102, 336],
  // Bottom arm left column going up (5)
  [102, 320], [102, 304], [102, 288], [102, 272], [102, 256],
  // Left bulge going up (9)
  [87, 246], [71, 234], [57, 218], [47, 200], [44, 180], [47, 160], [57, 142], [71, 126], [87, 114]
];

function get2PTrackPoint(pos) {
  return TRACK_2P[((pos % 48) + 48) % 48];
}

// Precomputed 48-hole 4P Scalloped Cross track (320x320)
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

function get4PTrackPoint(pos) {
  return TRACK_4P[((pos % 48) + 48) % 48];
}

function get4PHomePoint(pl, slot) {
  const s = Math.max(0, Math.min(3, slot));
  if (pl === 'p1') return [160, 268 - s * 16];
  if (pl === 'p2') return [52 + s * 16, 160];
  if (pl === 'p3') return [160, 52 + s * 16];
  return [268 - s * 16, 160];
}

export function JackarooGame() {
  const [playerCount, setPlayerCount] = useState(4); // 2 or 4 players
  const [deck, setDeck] = useState(() => buildDeck52());
  const [hands, setHands] = useState({ p1: [], p2: [], p3: [], p4: [] });
  const [marbles, setMarbles] = useState({
    p1: [-1, -1, -1, -1],
    p2: [-1, -1, -1, -1],
    p3: [-1, -1, -1, -1],
    p4: [-1, -1, -1, -1]
  });
  const [turn, setTurn] = useState('p1');
  const [selectedCard, setSelectedCard] = useState(null);
  const [marbleSkin, setMarbleSkin] = useState('marble-neon');
  const [status, setStatus] = useState('Select a card from your hand!');
  const [finished, setFinished] = useState(null);

  const activePlayers = playerCount === 2 ? ['p1', 'p2'] : ['p1', 'p2', 'p3', 'p4'];

  const dealHands = useCallback((currentDeck, count = playerCount) => {
    let d = [...currentDeck];
    const needed = count * 4;
    if (d.length < needed) d = buildDeck52();
    const nextH = { p1: [], p2: [], p3: [], p4: [] };
    const list = count === 2 ? ['p1', 'p2'] : ['p1', 'p2', 'p3', 'p4'];
    list.forEach((pl, idx) => {
      nextH[pl] = d.slice(idx * 4, (idx + 1) * 4);
    });
    setDeck(d.slice(needed));
    setHands(nextH);
  }, [playerCount]);

  useEffect(() => {
    const eco = readEconomy();
    setMarbleSkin(eco.equippedMarble || 'marble-neon');
    dealHands(buildDeck52(), 4);
  }, [dealHands]);

  const reset = useCallback((count = playerCount) => {
    setPlayerCount(count);
    setMarbles({
      p1: [-1, -1, -1, -1],
      p2: [-1, -1, -1, -1],
      p3: [-1, -1, -1, -1],
      p4: [-1, -1, -1, -1]
    });
    setTurn('p1');
    setSelectedCard(null);
    setFinished(null);
    setStatus(`${count}-Player Jackaroo! Select a card.`);
    dealHands(buildDeck52(), count);
  }, [playerCount, dealHands]);

  const finishCardTurn = useCallback((actor, cardId, nextMarbles, nextHands) => {
    const updatedHands = {
      ...nextHands,
      [actor]: nextHands[actor].filter((c) => c.id !== cardId)
    };
    setMarbles(nextMarbles);
    setSelectedCard(null);

    if (nextMarbles[actor].every((m) => m >= 48)) {
      const won = actor === 'p1';
      const score = won ? 1200 : 0;
      recordLocalGameResult({ slug: 'jackaroo', won, score });
      setFinished({ won, score, answer: won ? 'You Won Jackaroo!' : `${actor.toUpperCase()} Bot Won!` });
      return;
    }

    const allEmpty = activePlayers.every((p) => updatedHands[p].length === 0);
    if (allEmpty) {
      dealHands(deck, playerCount);
    } else {
      setHands(updatedHands);
    }

    const nextIdx = (activePlayers.indexOf(actor) + 1) % activePlayers.length;
    const nextActor = activePlayers[nextIdx];
    setTurn(nextActor);
    setStatus(nextActor === 'p1' ? 'Your turn — pick a card!' : `${nextActor.toUpperCase()} Bot playing...`);
  }, [activePlayers, deck, playerCount, dealHands]);

  function moveForward(arr, idx, steps) {
    const next = [...arr];
    const cur = next[idx];
    if (cur < 0) return next;
    let target = cur + steps;
    if (target < 0) target = (target + TRACK_LEN) % TRACK_LEN;
    else if (target > 51) target = 51;
    next[idx] = target;
    return next;
  }

  function applyCardAction(actor, card, mode, ballIdx = 0, targetOpp = 'p2', targetBall = 0) {
    const nextM = {
      p1: [...marbles.p1],
      p2: [...marbles.p2],
      p3: [...marbles.p3],
      p4: [...marbles.p4]
    };
    const nextH = {
      p1: [...hands.p1],
      p2: [...hands.p2],
      p3: [...hands.p3],
      p4: [...hands.p4]
    };
    const startMap = playerCount === 2 ? { p1: 0, p2: 24 } : { p1: 0, p2: 12, p3: 24, p4: 36 };

    if (mode === 'new_ball') {
      const baseIdx = nextM[actor].findIndex((m) => m < 0);
      if (baseIdx < 0) return;
      nextM[actor][baseIdx] = startMap[actor] || 0;
      playSound('correct');
    } else if (mode === 'discard_opp') {
      if (nextH[targetOpp]?.length > 0) {
        const dropIdx = Math.floor(Math.random() * nextH[targetOpp].length);
        nextH[targetOpp].splice(dropIdx, 1);
      }
      playSound('tap');
    } else if (mode === 'swap') {
      const myVal = nextM[actor][ballIdx];
      const oppVal = nextM[targetOpp][targetBall];
      if (myVal < 0 || myVal >= 48 || oppVal < 0 || oppVal >= 48) return;
      nextM[actor][ballIdx] = oppVal;
      nextM[targetOpp][targetBall] = myVal;
      playSound('correct');
    } else if (mode === 'move_any_5') {
      nextM[targetOpp] = moveForward(nextM[targetOpp], ballIdx, 5);
      playSound('tap');
    } else {
      const steps = Number(mode);
      const oldPos = nextM[actor][ballIdx];
      nextM[actor] = moveForward(nextM[actor], ballIdx, steps);
      const newPos = nextM[actor][ballIdx];
      for (const opp of activePlayers) {
        if (opp === actor) continue;
        if (card.rank === 'K' && steps === 13) {
          nextM[opp] = nextM[opp].map((op) => (op >= oldPos && op <= newPos && op < 48 ? -1 : op));
        } else if (newPos < 48) {
          nextM[opp] = nextM[opp].map((op) => (op === newPos ? -1 : op));
        }
      }
      playSound('tap');
    }

    finishCardTurn(actor, card.id, nextM, nextH);
  }

  // Bot turn automation
  useEffect(() => {
    if (turn === 'p1' || finished || hands[turn]?.length === 0) return undefined;
    const id = setTimeout(() => {
      const card = hands[turn][0];
      const hasBase = marbles[turn].some((m) => m < 0);
      const openIdx = marbles[turn].findIndex((m) => m >= 0 && m < 48);

      if ((card.rank === 'A' || card.rank === '2' || card.rank === 'K') && hasBase) {
        applyCardAction(turn, card, 'new_ball');
      } else if (card.rank === 'Q' && hands.p1.length > 0) {
        applyCardAction(turn, card, 'discard_opp', 0, 'p1');
      } else if (openIdx >= 0) {
        const steps = card.rank === '4' ? -4 : card.rank === 'A' ? 11 : card.rank === 'K' ? 13 : card.rank === 'J' ? 1 : card.rank === 'Q' ? 1 : Number(card.rank) || 3;
        applyCardAction(turn, card, steps, openIdx);
      } else {
        finishCardTurn(turn, card.id, marbles, hands);
      }
    }, 550);
    return () => clearTimeout(id);
  });

  const skin = MARBLE_STYLES[marbleSkin] || MARBLE_STYLES['marble-neon'];
  const PLAYER_COLORS = {
    p1: { main: skin.p1, hi: skin.p1Hi, label: 'You' },
    p2: { main: '#3B82F6', hi: '#93C5FD', label: 'Blue' },
    p3: { main: '#EF4444', hi: '#FCA5A5', label: 'Red' },
    p4: { main: '#22C55E', hi: '#86EFAC', label: 'Green' }
  };

  const p1Open = marbles.p1.map((m, i) => (m >= 0 && m < 48 ? i : -1)).filter((i) => i >= 0);
  const p2Open = marbles.p2.map((m, i) => (m >= 0 && m < 48 ? i : -1)).filter((i) => i >= 0);
  const p1HasBase = marbles.p1.some((m) => m < 0);

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <span className="badge badge-lime">52 Cards · No Jokers</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={`pill${playerCount === 2 ? ' active' : ''}`} style={{ minHeight: 36, padding: '0 12px', fontSize: '0.78rem' }} onClick={() => reset(2)}>
            2 Players (Octagon)
          </button>
          <button type="button" className={`pill${playerCount === 4 ? ' active' : ''}`} style={{ minHeight: 36, padding: '0 12px', fontSize: '0.78rem' }} onClick={() => reset(4)}>
            4 Players (Cross)
          </button>
        </div>
      </div>

      {playerCount === 2 ? (
        /* === 2-PLAYER ELONGATED OCTAGON MAHOGANY BOARD === */
        <svg viewBox="0 0 260 360" style={{ width: '100%', maxWidth: 280, margin: '0 auto 12px', display: 'block', filter: 'drop-shadow(0 12px 28px rgba(0,0,0,0.55))' }}>
          <defs>
            <linearGradient id="mahoganyGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6C3328" />
              <stop offset="50%" stopColor="#52241C" />
              <stop offset="100%" stopColor="#421B14" />
            </linearGradient>
          </defs>
          <polygon points="75,8 185,8 250,75 250,285 185,352 75,352 10,285 10,75" fill="url(#mahoganyGrad)" stroke="#D4A373" strokeWidth="3" />
          <polygon points="80,15 180,15 243,78 243,282 180,345 80,345 17,282 17,78" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />

          {/* Center Tan Octagon Plaque + Fanned Cards */}
          <polygon points="130,128 182,180 130,232 78,180" fill="#B5936B" stroke="#E6C99E" strokeWidth="1.5" />
          <g transform="translate(130 180)">
            <rect x="-24" y="-14" width="24" height="34" rx="3" transform="rotate(-14)" fill="#1E3A8A" stroke="#F8FAFC" strokeWidth="1.2" />
            <rect x="-6" y="-22" width="26" height="36" rx="3" transform="rotate(8)" fill="#F9F8F3" stroke="#111827" strokeWidth="1.2" />
            <text x="8" y="-1" textAnchor="middle" transform="rotate(8)" fill="#DC2626" fontSize="11" fontWeight="800">
              {selectedCard ? `${selectedCard.rank}${selectedCard.suit}` : 'A♦'}
            </text>
          </g>

          {/* 48 Engraved Holes */}
          {Array.from({ length: TRACK_LEN }).map((_, i) => {
            const [x, y] = get2PTrackPoint(i);
            return <circle key={i} cx={x} cy={y} r="4.6" fill="#C9A87C" stroke="#2D120E" strokeWidth="1" />;
          })}

          {/* Top & Bottom 4-Hole Home Lanes */}
          {[0, 1, 2, 3].map((slot) => (
            <g key={`lane-${slot}`}>
              <circle cx="130" cy={314 - slot * 18} r="5.2" fill="#C9A87C" stroke={PLAYER_COLORS.p1.main} strokeWidth="1.8" />
              <circle cx="130" cy={46 + slot * 18} r="5.2" fill="#C9A87C" stroke={PLAYER_COLORS.p2.main} strokeWidth="1.8" />
            </g>
          ))}

          {/* 2 Corner Bases (Bottom-Left P1, Top-Right P2) */}
          {[[44, 286], [64, 286], [44, 306], [64, 306]].map(([bx, by], i) => (
            <circle key={`b1-${i}`} cx={bx} cy={by} r="6.5" fill="#1F0E0C" stroke={PLAYER_COLORS.p1.main} strokeWidth="1.4" />
          ))}
          {[[196, 54], [216, 54], [196, 74], [216, 74]].map(([bx, by], i) => (
            <circle key={`b2-${i}`} cx={bx} cy={by} r="6.5" fill="#1F0E0C" stroke={PLAYER_COLORS.p2.main} strokeWidth="1.4" />
          ))}

          {/* Marbles */}
          {marbles.p1.map((pos, idx) => {
            const baseCoords = [[44, 286], [64, 286], [44, 306], [64, 306]];
            const [cx, cy] = pos < 0 ? baseCoords[idx] : pos >= 48 ? [130, 314 - (pos - 48) * 18] : get2PTrackPoint(pos);
            return <circle key={`m1-${idx}`} cx={cx} cy={cy} r="6.8" fill={PLAYER_COLORS.p1.main} stroke="#FFFFFF" strokeWidth="1.4" />;
          })}
          {marbles.p2.map((pos, idx) => {
            const baseCoords = [[196, 54], [216, 54], [196, 74], [216, 74]];
            const [cx, cy] = pos < 0 ? baseCoords[idx] : pos >= 48 ? [130, 46 + (pos - 48) * 18] : get2PTrackPoint(pos);
            return <circle key={`m2-${idx}`} cx={cx} cy={cy} r="6.8" fill={PLAYER_COLORS.p2.main} stroke="#FFFFFF" strokeWidth="1.4" />;
          })}
        </svg>
      ) : (
        /* === 4-PLAYER SCALLOPED CREAM/WOOD CROSS BOARD === */
        <svg viewBox="0 0 320 320" style={{ width: '100%', maxWidth: 340, margin: '0 auto 12px', display: 'block', filter: 'drop-shadow(0 12px 28px rgba(0,0,0,0.55))' }}>
          <defs>
            <linearGradient id="woodCream" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5DFBE" />
              <stop offset="50%" stopColor="#EAD0A8" />
              <stop offset="100%" stopColor="#DEC094" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="312" height="312" rx="48" fill="#5A1044" stroke="#FF2EA6" strokeOpacity="0.5" strokeWidth="2.5" />
          {/* Scalloped Wood Clover Board Shape */}
          <path
            d="M116,18 Q160,12 204,18 Q218,22 222,42 Q242,46 258,62 Q274,78 278,98 Q298,102 302,116 Q308,160 302,204 Q298,218 278,222 Q274,242 258,258 Q242,274 222,278 Q218,298 204,302 Q160,308 116,302 Q102,298 98,278 Q78,274 62,258 Q46,242 42,222 Q22,218 18,204 Q12,160 18,116 Q22,102 42,98 Q46,78 62,62 Q78,46 98,42 Q102,22 116,18 Z"
            fill="url(#woodCream)"
            stroke="#9C6B3F"
            strokeWidth="3.5"
          />

          {/* 48 Magenta Carved Track Holes */}
          {Array.from({ length: TRACK_LEN }).map((_, i) => {
            const [x, y] = get4PTrackPoint(i);
            return <circle key={i} cx={x} cy={y} r="4.3" fill="#8B1D5C" stroke="#5A1044" strokeWidth="0.9" />;
          })}

          {/* 4 Inner Safe Home Lanes */}
          {[0, 1, 2, 3].map((slot) => {
            const p1c = get4PHomePoint('p1', slot);
            const p2c = get4PHomePoint('p2', slot);
            const p3c = get4PHomePoint('p3', slot);
            const p4c = get4PHomePoint('p4', slot);
            return (
              <g key={`safe4-${slot}`}>
                <circle cx={p1c[0]} cy={p1c[1]} r="5" fill={PLAYER_COLORS.p1.main} stroke="#3B1D0A" strokeWidth="1" />
                <circle cx={p2c[0]} cy={p2c[1]} r="5" fill={PLAYER_COLORS.p2.main} stroke="#3B1D0A" strokeWidth="1" />
                <circle cx={p3c[0]} cy={p3c[1]} r="5" fill={PLAYER_COLORS.p3.main} stroke="#3B1D0A" strokeWidth="1" />
                <circle cx={p4c[0]} cy={p4c[1]} r="5" fill={PLAYER_COLORS.p4.main} stroke="#3B1D0A" strokeWidth="1" />
              </g>
            );
          })}

          {/* 4 Corner Diamond/Plus Bases */}
          {[
            { pl: 'p1', cx: 68, cy: 252 },
            { pl: 'p2', cx: 68, cy: 68 },
            { pl: 'p3', cx: 252, cy: 68 },
            { pl: 'p4', cx: 252, cy: 252 }
          ].map(({ pl, cx, cy }) => (
            <g key={pl}>
              <polygon points={`${cx},${cy - 22} ${cx + 22},${cy} ${cx},${cy + 22} ${cx - 22},${cy}`} fill="rgba(156, 107, 63, 0.28)" stroke="#B68A5A" strokeWidth="1" />
              {[[0, -11], [11, 0], [0, 11], [-11, 0]].map(([dx, dy], i) => (
                <circle key={i} cx={cx + dx} cy={cy + dy} r="5.5" fill={marbles[pl][i] < 0 ? PLAYER_COLORS[pl].main : '#C9A87C'} stroke="#3B2314" strokeWidth="1.1" />
              ))}
            </g>
          ))}

          {/* Center Fanned Cards (K, A, J) */}
          <circle cx="160" cy="160" r="30" fill="#D4AF85" stroke="#9C6B3F" strokeWidth="1.5" />
          <g transform="translate(160 160)">
            <rect x="-26" y="-17" width="22" height="32" rx="3" transform="rotate(-18)" fill="#F9F8F3" stroke="#111827" strokeWidth="1" />
            <text x="-15" y="-4" textAnchor="middle" transform="rotate(-18)" fill="#111827" fontSize="9" fontWeight="800">K♣</text>
            <rect x="-11" y="-21" width="22" height="32" rx="3" fill="#F9F8F3" stroke="#111827" strokeWidth="1" />
            <text x="0" y="-6" textAnchor="middle" fill="#DC2626" fontSize="10" fontWeight="800">{selectedCard ? `${selectedCard.rank}${selectedCard.suit}` : 'A♦'}</text>
            <rect x="4" y="-16" width="22" height="32" rx="3" transform="rotate(16)" fill="#F9F8F3" stroke="#111827" strokeWidth="1" />
            <text x="15" y="-2" textAnchor="middle" transform="rotate(16)" fill="#111827" fontSize="9" fontWeight="800">J♠</text>
          </g>

          {/* Active Track & Home Lane Marbles */}
          {activePlayers.map((pl) =>
            marbles[pl].map((pos, idx) => {
              if (pos < 0) return null;
              const [cx, cy] = pos >= 48 ? get4PHomePoint(pl, pos - 48) : get4PTrackPoint(pos);
              return <circle key={`${pl}-${idx}`} cx={cx} cy={cy} r="6.5" fill={PLAYER_COLORS[pl].main} stroke="#FFFFFF" strokeWidth="1.4" />;
            })
          )}
        </svg>
      )}

      {!finished ? (
        <>
          <p className="muted" style={{ fontSize: '0.84rem', marginBottom: 10 }}>{status}</p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            {hands.p1.map((card) => {
              const active = selectedCard?.id === card.id;
              const isRed = card.suit === '♥' || card.suit === '♦';
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={turn !== 'p1'}
                  onClick={() => setSelectedCard(card)}
                  style={{
                    width: 66,
                    height: 94,
                    borderRadius: 10,
                    padding: 6,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    border: active ? '2.5px solid #C5F36A' : '1px solid rgba(255,255,255,0.35)',
                    background: '#F9F8F3',
                    color: isRed ? '#DC2626' : '#111827',
                    boxShadow: active ? '0 0 18px rgba(197,243,106,0.45)' : '0 6px 14px rgba(0,0,0,0.45)',
                    transform: active ? 'translateY(-6px)' : 'none',
                    transition: 'transform 0.15s ease',
                    cursor: turn === 'p1' ? 'pointer' : 'default'
                  }}
                >
                  <div style={{ alignSelf: 'flex-start', lineHeight: 1, fontWeight: 800, fontSize: '0.92rem' }}>
                    {card.rank}<span style={{ fontSize: '0.78rem', marginLeft: 1 }}>{card.suit}</span>
                  </div>
                  <div style={{ fontSize: '1.5rem', lineHeight: 1 }}>{card.suit}</div>
                  <div style={{ alignSelf: 'flex-end', lineHeight: 1, fontWeight: 800, fontSize: '0.92rem', transform: 'rotate(180deg)' }}>
                    {card.rank}<span style={{ fontSize: '0.78rem', marginLeft: 1 }}>{card.suit}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedCard && turn === 'p1' && (
            <div style={{ padding: 12, borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)', maxWidth: 460, margin: '0 auto' }}>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--cyan)', marginBottom: 8 }}>
                {selectedCard.rank}{selectedCard.suit}: {RULE_DESC[selectedCard.rank]}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                {(selectedCard.rank === 'A' || selectedCard.rank === '2' || selectedCard.rank === 'K') && p1HasBase && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => applyCardAction('p1', selectedCard, 'new_ball')}>
                    Bring Out New Ball
                  </button>
                )}
                {selectedCard.rank === 'Q' && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => applyCardAction('p1', selectedCard, 'discard_opp', 0, 'p2')}>
                    Discard Opponent Card
                  </button>
                )}
                {selectedCard.rank === '10' && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyCardAction('p1', selectedCard, 'discard_opp', 0, 'p2')}>
                    Force Discard
                  </button>
                )}
                {selectedCard.rank === 'J' && p1Open.length > 0 && p2Open.length > 0 && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => applyCardAction('p1', selectedCard, 'swap', p1Open[0], 'p2', p2Open[0])}>
                    Swap Ball #{p1Open[0] + 1} ↔ Rival #{p2Open[0] + 1}
                  </button>
                )}
                {selectedCard.rank === '5' && p2Open.length > 0 && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyCardAction('p1', selectedCard, 'move_any_5', p2Open[0], 'p2')}>
                    Move Rival Ball +5
                  </button>
                )}
                {selectedCard.rank === '7' && p1Open.length >= 2 && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
                    const nextM = { ...marbles, p1: moveForward(marbles.p1, p1Open[0], 4) };
                    nextM.p1 = moveForward(nextM.p1, p1Open[1], 3);
                    finishCardTurn('p1', selectedCard.id, nextM, hands);
                  }}>
                    Split 4 + 3 Steps
                  </button>
                )}
                {p1Open.map((bIdx) => {
                  const steps = selectedCard.rank === '4' ? -4 : selectedCard.rank === 'A' ? 11 : selectedCard.rank === 'K' ? 13 : Number(selectedCard.rank) || 1;
                  if (selectedCard.rank === 'J' || selectedCard.rank === 'Q') return null;
                  return (
                    <button key={bIdx} type="button" className="btn btn-primary btn-sm" onClick={() => applyCardAction('p1', selectedCard, steps, bIdx)}>
                      Move Ball #{bIdx + 1} ({steps > 0 ? `+${steps}` : steps})
                    </button>
                  );
                })}
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => finishCardTurn('p1', selectedCard.id, marbles, hands)}>
                  Burn / Pass Card
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          gameTitle="JACKAROO"
          shareText={`TRENDPLAY · Jackaroo (${playerCount}P)\n🃏 ${finished.answer} · Score: ${finished.score}`}
          onRestart={() => reset(playerCount)}
        />
      )}
    </div>
  );
}
