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
  'marble-neon': { p1: '#F59E0B', p1Hi: '#FEF08A', p1Dark: '#92400E' },
  'marble-gold': { p1: '#F59E0B', p1Hi: '#FEF08A', p1Dark: '#92400E' },
  'marble-fire': { p1: '#EF4444', p1Hi: '#FDBA74', p1Dark: '#991B1B' },
  'marble-emoji': { p1: '#FF2EA6', p1Hi: '#FF9AD5', p1Dark: '#9D0B5E' }
};

function CardSpecialCenter({ rank, suit, color }) {
  if (rank === '4') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
        <span style={{ fontSize: '1.25rem', fontWeight: 900, color }}>-4</span>
        <span style={{ fontSize: '0.62rem', fontWeight: 800, color, letterSpacing: -1 }}>◀◀◀</span>
      </div>
    );
  }
  if (rank === 'A' || rank === '2' || rank === 'K') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1, gap: 2 }}>
        <span style={{ fontSize: '0.65rem', color }}>▼</span>
        <span style={{ width: 12, height: 12, borderRadius: '50%', background: color, display: 'inline-block', boxShadow: 'inset -2px -2px 3px rgba(0,0,0,0.35)' }} />
        <span style={{ fontSize: '0.58rem', fontWeight: 900, borderTop: `1.5px solid ${color}`, paddingTop: 1, width: 22, textAlign: 'center', color }}>
          {rank === 'A' ? '1/11' : rank === 'K' ? '13' : '2'}
        </span>
      </div>
    );
  }
  if (rank === '7') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
        <span style={{ fontSize: '1.2rem', fontWeight: 900, color }}>7</span>
        <span style={{ fontSize: '0.58rem', fontWeight: 800, color }}>●+●</span>
      </div>
    );
  }
  if (rank === 'J') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
        <span style={{ fontSize: '1.05rem', fontWeight: 900, color }}>●⇄●</span>
        <span style={{ fontSize: '0.56rem', fontWeight: 800, color }}>SWAP</span>
      </div>
    );
  }
  if (rank === '10') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
        <span style={{ fontSize: '1.15rem', fontWeight: 900, color }}>10</span>
        <span style={{ fontSize: '0.56rem', fontWeight: 800, color }}>OR ✕</span>
      </div>
    );
  }
  if (rank === 'Q') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
        <span style={{ fontSize: '1.1rem', fontWeight: 900, color }}>Q</span>
        <span style={{ fontSize: '0.56rem', fontWeight: 800, color }}>DROP</span>
      </div>
    );
  }
  return <div style={{ fontSize: '1.35rem', fontWeight: 900, lineHeight: 1, color }}>{rank}</div>;
}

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
  const [playerCount, setPlayerCount] = useState(2); // 2 or 4 players
  const [deck, setDeck] = useState([]);
  const [hands, setHands] = useState({ p1: [], p2: [], p3: [], p4: [] });
  const [marbles, setMarbles] = useState({
    p1: [-1, -1, -1, -1],
    p2: [-1, -1, -1, -1],
    p3: [-1, -1, -1, -1],
    p4: [-1, -1, -1, -1]
  });
  const [turn, setTurn] = useState('p1');
  const [selectedCard, setSelectedCard] = useState(null);
  const [lastPlayed, setLastPlayed] = useState(null);
  const [isHopping, setIsHopping] = useState(false);
  const [previewBall, setPreviewBall] = useState(null);
  const [marbleSkin, setMarbleSkin] = useState('marble-gold');
  const [status, setStatus] = useState('52 cards shuffled! Select a card from your hand.');
  const [finished, setFinished] = useState(null);

  const activePlayers = playerCount === 2 ? ['p1', 'p2'] : ['p1', 'p2', 'p3', 'p4'];

  const dealHands = useCallback((currentDeck, count) => {
    let d = [...currentDeck];
    let reshuffled = false;
    const needed = count * 4;
    if (d.length < needed) {
      d = buildDeck52();
      reshuffled = true;
    }
    const nextH = { p1: [], p2: [], p3: [], p4: [] };
    const list = count === 2 ? ['p1', 'p2'] : ['p1', 'p2', 'p3', 'p4'];
    list.forEach((pl, idx) => {
      nextH[pl] = d.slice(idx * 4, (idx + 1) * 4);
    });
    setDeck(d.slice(needed));
    setHands(nextH);
    return reshuffled;
  }, []);

  useEffect(() => {
    const eco = readEconomy();
    if (eco.equippedMarble) setMarbleSkin(eco.equippedMarble);
    dealHands(buildDeck52(), 2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    setLastPlayed(null);
    setFinished(null);
    setStatus(`${count}-Player Jackaroo · 52 cards shuffled! Pick a card.`);
    dealHands(buildDeck52(), count);
  }, [playerCount, dealHands]);

  const finishCardTurn = useCallback((actor, cardObj, nextMarbles, nextHands) => {
    const updatedHands = {
      ...nextHands,
      [actor]: nextHands[actor].filter((c) => c.id !== cardObj.id)
    };
    setMarbles(nextMarbles);
    setLastPlayed(cardObj);
    setSelectedCard(null);

    if (nextMarbles[actor].every((m) => m >= 48)) {
      const won = actor === 'p1';
      const score = won ? 1200 : 0;
      recordLocalGameResult({ slug: 'jackaroo', won, score });
      setFinished({ won, score, answer: won ? 'You Won Jackaroo!' : `${actor.toUpperCase()} Bot Won!` });
      return;
    }

    const allEmpty = activePlayers.every((p) => updatedHands[p].length === 0);
    let reshuffled = false;
    if (allEmpty) {
      reshuffled = dealHands(deck, playerCount);
    } else {
      setHands(updatedHands);
    }

    const nextIdx = (activePlayers.indexOf(actor) + 1) % activePlayers.length;
    const nextActor = activePlayers[nextIdx];
    setTurn(nextActor);
    if (reshuffled) {
      setStatus(`Deck finished — 52 cards reshuffled & dealt! ${nextActor === 'p1' ? 'Your turn.' : `${nextActor.toUpperCase()} Bot playing...`}`);
    } else if (allEmpty) {
      setStatus(`Next 4 cards dealt! ${nextActor === 'p1' ? 'Your turn.' : `${nextActor.toUpperCase()} Bot playing...`}`);
    } else {
      setStatus(nextActor === 'p1' ? 'Your turn — pick a card!' : `${nextActor.toUpperCase()} Bot playing...`);
    }
  }, [activePlayers, deck, playerCount, dealHands]);

  const startHoleMap = playerCount === 2 ? { p1: 33, p2: 9 } : { p1: 0, p2: 12, p3: 24, p4: 36 };
  const toGlobal = useCallback((pl, prog) => {
    if (prog < 0 || prog >= 48) return -1;
    return (startHoleMap[pl] + prog) % TRACK_LEN;
  }, [startHoleMap]);

  function moveForward(arr, idx, steps) {
    const next = [...arr];
    const cur = next[idx];
    if (cur < 0) return next;
    let target = cur + steps;
    if (target < 0) target = Math.max(0, TRACK_LEN + target);
    else if (target > 51) target = 51;
    next[idx] = target;
    return next;
  }

  const isPathBlocked = useCallback((actor, ballIdx, steps) => {
    const cur = marbles[actor][ballIdx];
    if (cur < 0) return false;
    const dir = steps >= 0 ? 1 : -1;
    const abs = Math.abs(steps);
    for (let s = 1; s <= abs; s++) {
      const p = cur + dir * s;
      if (p < 0 || p > 51) continue;
      if (marbles[actor].some((other, oi) => oi !== ballIdx && other === p)) return true;
    }
    return false;
  }, [marbles]);

  const getMoveOutcome = useCallback((actor, ballIdx, steps) => {
    const cur = marbles[actor][ballIdx];
    if (cur < 0) return null;
    let target = cur + steps;
    if (target < 0) target = Math.max(0, TRACK_LEN + target);
    else if (target > 51) target = 51;
    if (target >= 48) return { prog: target, label: 'Finish 🏆', color: '#C5F36A' };
    const glob = toGlobal(actor, target);
    const hitsRival = activePlayers.some((opp) => opp !== actor && marbles[opp].some((op) => op >= 0 && op < 48 && toGlobal(opp, op) === glob));
    return {
      prog: target,
      label: hitsRival ? 'Kill Rival 💥' : 'Safe Move',
      color: hitsRival ? '#FF2EA6' : '#00E5FF'
    };
  }, [marbles, activePlayers, toGlobal]);

  const canCardPlay = useCallback((actor, card) => {
    if (!card) return false;
    const hasBase = marbles[actor].some((m) => m < 0);
    const openIdxs = marbles[actor].map((m, i) => (m >= 0 && m < 48 ? i : -1)).filter((i) => i >= 0);
    const hasOpen = openIdxs.length > 0;
    if (card.rank === 'A' || card.rank === '2' || card.rank === 'K') return hasBase || hasOpen;
    if (card.rank === 'Q') return activePlayers.some((p) => p !== actor && hands[p]?.length > 0);
    if (card.rank === 'J') {
      return hasOpen && activePlayers.some((p) => p !== actor && marbles[p].some((m) => m >= 0 && m < 48));
    }
    if (card.rank === '5') {
      return activePlayers.some((p) => marbles[p].some((m) => m >= 0 && m < 48));
    }
    if (card.rank === '10') {
      return hasOpen || activePlayers.some((p) => p !== actor && hands[p]?.length > 0);
    }
    const steps = card.rank === '4' ? -4 : Number(card.rank) || 1;
    return openIdxs.some((bi) => !isPathBlocked(actor, bi, steps));
  }, [marbles, hands, activePlayers, isPathBlocked]);

  function applyCardAction(actor, card, mode, ballIdx = 0, targetOpp = 'p2', targetBall = 0) {
    if (isHopping) return;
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

    if (mode === 'new_ball') {
      const baseIdx = nextM[actor].findIndex((m) => m < 0);
      if (baseIdx < 0) return;
      nextM[actor][baseIdx] = 0; // personal progress 0 = player's own start hole
      playSound('correct');
      finishCardTurn(actor, card, nextM, nextH);
      return;
    }
    if (mode === 'discard_opp') {
      if (nextH[targetOpp]?.length > 0) {
        const dropIdx = Math.floor(Math.random() * nextH[targetOpp].length);
        nextH[targetOpp].splice(dropIdx, 1);
      }
      playSound('tap');
      finishCardTurn(actor, card, nextM, nextH);
      return;
    }
    if (mode === 'swap') {
      const myGlob = toGlobal(actor, nextM[actor][ballIdx]);
      const oppGlob = toGlobal(targetOpp, nextM[targetOpp][targetBall]);
      if (myGlob < 0 || oppGlob < 0) return;
      nextM[actor][ballIdx] = (oppGlob - startHoleMap[actor] + TRACK_LEN) % TRACK_LEN;
      nextM[targetOpp][targetBall] = (myGlob - startHoleMap[targetOpp] + TRACK_LEN) % TRACK_LEN;
      playSound('correct');
      finishCardTurn(actor, card, nextM, nextH);
      return;
    }
    if (mode === 'move_any_5') {
      nextM[targetOpp] = moveForward(nextM[targetOpp], ballIdx, 5);
      playSound('tap');
      finishCardTurn(actor, card, nextM, nextH);
      return;
    }

    const steps = Number(mode);
    if (isPathBlocked(actor, ballIdx, steps)) {
      if (actor === 'p1') setStatus('Blocked! You cannot overtake your own marble.');
      return;
    }

    // Animate 1 hole at a time so user sees each hop clearly
    const oldProg = nextM[actor][ballIdx];
    const dir = steps >= 0 ? 1 : -1;
    const totalHops = Math.abs(steps);
    setIsHopping(true);
    setPreviewBall(null);
    let hop = 0;
    const timer = setInterval(() => {
      hop += 1;
      const stepProg = oldProg + dir * hop;
      const clamped = stepProg < 0 ? Math.max(0, TRACK_LEN + stepProg) : Math.min(51, stepProg);
      setMarbles((prev) => {
        const arr = [...prev[actor]];
        arr[ballIdx] = clamped;
        return { ...prev, [actor]: arr };
      });
      playSound('tap');

      if (hop >= totalHops) {
        clearInterval(timer);
        setIsHopping(false);
        nextM[actor][ballIdx] = clamped;
        const newGlob = toGlobal(actor, clamped);
        for (const opp of activePlayers) {
          if (opp === actor) continue;
          if (card.rank === 'K' && steps === 13) {
            const passed = new Set();
            for (let s = 1; s <= 13; s++) {
              const p = oldProg + s;
              if (p < 48) passed.add((startHoleMap[actor] + p) % TRACK_LEN);
            }
            nextM[opp] = nextM[opp].map((op) => (op >= 0 && op < 48 && passed.has(toGlobal(opp, op)) ? -1 : op));
          } else if (newGlob >= 0) {
            nextM[opp] = nextM[opp].map((op) => (op >= 0 && op < 48 && toGlobal(opp, op) === newGlob ? -1 : op));
          }
        }
        finishCardTurn(actor, card, nextM, nextH);
      }
    }, 130);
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
        finishCardTurn(turn, card, marbles, hands);
      }
    }, 550);
    return () => clearTimeout(id);
  });

  const skin = MARBLE_STYLES[marbleSkin] || MARBLE_STYLES['marble-gold'];
  const PLAYER_COLORS = {
    p1: { main: skin.p1, hi: skin.p1Hi, dark: skin.p1Dark || '#92400E', label: 'You' },
    p2: { main: '#0EA5E9', hi: '#BAE6FD', dark: '#0369A1', label: 'Blue' },
    p3: { main: '#EF4444', hi: '#FCA5A5', dark: '#991B1B', label: 'Red' },
    p4: { main: '#22C55E', hi: '#BBF7D0', dark: '#15803D', label: 'Green' }
  };

  const p1Open = marbles.p1.map((m, i) => (m >= 0 && m < 48 ? i : -1)).filter((i) => i >= 0);
  const p2Open = marbles.p2.map((m, i) => (m >= 0 && m < 48 ? i : -1)).filter((i) => i >= 0);
  const p1HasBase = marbles.p1.some((m) => m < 0);

  const canClickMarbleOnBoard = (bIdx) => {
    if (!selectedCard || turn !== 'p1') return false;
    const pos = marbles.p1[bIdx];
    if (pos < 0) return selectedCard.rank === 'A' || selectedCard.rank === '2' || selectedCard.rank === 'K';
    if (pos < 48) return selectedCard.rank !== 'J' && selectedCard.rank !== 'Q';
    return false;
  };

  const handleBoardMarbleClick = (bIdx) => {
    if (!canClickMarbleOnBoard(bIdx)) return;
    const pos = marbles.p1[bIdx];
    if (pos < 0) {
      applyCardAction('p1', selectedCard, 'new_ball');
    } else {
      const steps = selectedCard.rank === '4' ? -4 : selectedCard.rank === 'A' ? 11 : selectedCard.rank === 'K' ? 13 : Number(selectedCard.rank) || 1;
      applyCardAction('p1', selectedCard, steps, bIdx);
    }
  };

  return (
    <div
      className="panel game-stage"
      style={{
        textAlign: 'center',
        background: 'radial-gradient(circle at 50% 35%, #126947 0%, #0A3E2A 68%, #06261A 100%)',
        border: '1.5px solid rgba(250, 204, 21, 0.35)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span className="badge" style={{ background: 'rgba(0,0,0,0.45)', color: '#FDE68A', border: '1px solid rgba(250,204,21,0.35)' }}>
            Deck: {deck.length}/52
          </span>
          <span className="badge" style={{ background: 'rgba(0,0,0,0.45)', color: '#BAE6FD', border: '1px solid rgba(56,189,248,0.35)' }}>
            Rival: {hands.p2.length} cards
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={`pill${playerCount === 2 ? ' active' : ''}`} style={{ minHeight: 34, padding: '0 10px', fontSize: '0.76rem' }} onClick={() => reset(2)}>
            2P Octagon
          </button>
          <button type="button" className={`pill${playerCount === 4 ? ' active' : ''}`} style={{ minHeight: 34, padding: '0 10px', fontSize: '0.76rem' }} onClick={() => reset(4)}>
            4P Cross
          </button>
        </div>
      </div>

      {playerCount === 2 ? (
        /* === 2-PLAYER OAK & GOLD SCALLOPED JACKAROO BOARD === */
        <svg viewBox="0 0 260 360" style={{ width: '100%', maxWidth: 290, margin: '0 auto 10px', display: 'block', filter: 'drop-shadow(0 14px 28px rgba(0,0,0,0.55))' }}>
          <defs>
            <linearGradient id="oakBoard2P" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F1D8AE" />
              <stop offset="50%" stopColor="#E4C18A" />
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
          {/* Scalloped Gold-Trimmed Oak Board */}
          <path
            d="M84,14 Q130,6 176,14 Q202,38 228,62 Q248,120 248,180 Q248,240 228,298 Q202,322 176,346 Q130,354 84,346 Q58,322 32,298 Q12,240 12,180 Q12,120 32,62 Q58,38 84,14 Z"
            fill="url(#oakBoard2P)"
            stroke="#FACC15"
            strokeWidth="4"
          />
          <path
            d="M87,19 Q130,12 173,19 Q198,42 223,66 Q242,122 242,180 Q242,238 223,294 Q198,318 173,341 Q130,348 87,341 Q62,318 37,294 Q18,238 18,180 Q18,122 37,66 Q62,42 87,19 Z"
            fill="none"
            stroke="#15803D"
            strokeWidth="2"
          />

          {/* Curved Dashed Home Entry Arrows */}
          <path d="M108,108 Q130,96 152,108" fill="none" stroke="#9A7248" strokeWidth="1.4" strokeDasharray="3 3" />
          <path d="M152,252 Q130,264 108,252" fill="none" stroke="#9A7248" strokeWidth="1.4" strokeDasharray="3 3" />

          {/* Center Last Played Card */}
          {lastPlayed && (
            <g transform="translate(130 180) rotate(-10)">
              <rect x="-18" y="-26" width="36" height="52" rx="5" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.4" />
              <text x="0" y="6" textAnchor="middle" fill={lastPlayed.suit === '♥' || lastPlayed.suit === '♦' ? '#DC2626' : '#111827'} fontSize="16" fontWeight="900">
                {lastPlayed.rank === '4' ? '-4' : `${lastPlayed.rank}${lastPlayed.suit}`}
              </text>
            </g>
          )}

          {/* 48 Carved Holes */}
          {Array.from({ length: TRACK_LEN }).map((_, i) => {
            const [x, y] = get2PTrackPoint(i);
            return <circle key={i} cx={x} cy={y} r="4.6" fill="#7D522D" stroke="#5A391E" strokeWidth="0.9" />;
          })}

          {/* Top & Bottom 4-Hole Home Lanes */}
          {[0, 1, 2, 3].map((slot) => (
            <g key={`lane-${slot}`}>
              <circle cx="130" cy={314 - slot * 18} r="5.6" fill="#7D522D" stroke={PLAYER_COLORS.p1.main} strokeWidth="2.2" />
              <circle cx="130" cy={46 + slot * 18} r="5.6" fill="#7D522D" stroke={PLAYER_COLORS.p2.main} strokeWidth="2.2" />
            </g>
          ))}

          {/* 2 Diamond Corner Bases (Bottom-Left P1, Top-Right P2) */}
          <polygon points="54,274 78,296 54,318 30,296" fill="rgba(245,158,11,0.18)" stroke="#D97706" strokeWidth="1.2" />
          {[[54, 282], [68, 296], [54, 310], [40, 296]].map(([bx, by], i) => (
            <circle key={`b1-${i}`} cx={bx} cy={by} r="6.2" fill="#7D522D" stroke={PLAYER_COLORS.p1.main} strokeWidth="1.4" />
          ))}
          <polygon points="206,42 230,64 206,86 182,64" fill="rgba(14,165,233,0.18)" stroke="#0284C7" strokeWidth="1.2" />
          {[[206, 50], [220, 64], [206, 78], [192, 64]].map(([bx, by], i) => (
            <circle key={`b2-${i}`} cx={bx} cy={by} r="6.2" fill="#7D522D" stroke={PLAYER_COLORS.p2.main} strokeWidth="1.4" />
          ))}

          {/* 3D Glass Marbles */}
          {marbles.p1.map((prog, idx) => {
            const baseCoords = [[54, 282], [68, 296], [54, 310], [40, 296]];
            const [cx, cy] = prog < 0 ? baseCoords[idx] : prog >= 48 ? [130, 314 - (prog - 48) * 18] : get2PTrackPoint(toGlobal('p1', prog));
            const active = canClickMarbleOnBoard(idx);
            return (
              <g key={`m1-${idx}`} onClick={() => handleBoardMarbleClick(idx)} style={{ cursor: active ? 'pointer' : 'default' }}>
                <circle cx={cx} cy={cy} r={active ? 8.2 : 6.8} fill="url(#jmarble-p1)" stroke={active ? '#C5F36A' : '#FFFFFF'} strokeWidth={active ? 2.2 : 1.1} />
                <circle cx={cx - 2} cy={cy - 2} r="2" fill="rgba(255,255,255,0.85)" />
              </g>
            );
          })}
          {marbles.p2.map((prog, idx) => {
            const baseCoords = [[206, 50], [220, 64], [206, 78], [192, 64]];
            const [cx, cy] = prog < 0 ? baseCoords[idx] : prog >= 48 ? [130, 46 + (prog - 48) * 18] : get2PTrackPoint(toGlobal('p2', prog));
            return (
              <g key={`m2-${idx}`}>
                <circle cx={cx} cy={cy} r="6.8" fill="url(#jmarble-p2)" stroke="#FFFFFF" strokeWidth="1.1" />
                <circle cx={cx - 2} cy={cy - 2} r="2" fill="rgba(255,255,255,0.85)" />
              </g>
            );
          })}
          {previewBall !== null && selectedCard && (() => {
            const steps = selectedCard.rank === '4' ? -4 : selectedCard.rank === 'A' ? 11 : selectedCard.rank === 'K' ? 13 : Number(selectedCard.rank) || 1;
            const out = getMoveOutcome('p1', previewBall, steps);
            if (!out) return null;
            const [px, py] = out.prog >= 48 ? [130, 314 - (out.prog - 48) * 18] : get2PTrackPoint(toGlobal('p1', out.prog));
            return <circle cx={px} cy={py} r="9" fill="none" stroke={out.color} strokeWidth="2.5" strokeDasharray="3 2" />;
          })()}
        </svg>
      ) : (
        /* === 4-PLAYER SCALLOPED OAK & GOLD CROSS BOARD === */
        <svg viewBox="0 0 320 320" style={{ width: '100%', maxWidth: 340, margin: '0 auto 10px', display: 'block', filter: 'drop-shadow(0 14px 28px rgba(0,0,0,0.55))' }}>
          <defs>
            <linearGradient id="woodCream" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F1D8AE" />
              <stop offset="50%" stopColor="#E4C18A" />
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
          <path
            d="M116,18 Q160,10 204,18 Q218,22 222,42 Q242,46 258,62 Q274,78 278,98 Q298,102 302,116 Q310,160 302,204 Q298,218 278,222 Q274,242 258,258 Q242,274 222,278 Q218,298 204,302 Q160,310 116,302 Q102,298 98,278 Q78,274 62,258 Q46,242 42,222 Q22,218 18,204 Q10,160 18,116 Q22,102 42,98 Q46,78 62,62 Q78,46 98,42 Q102,22 116,18 Z"
            fill="url(#woodCream)"
            stroke="#FACC15"
            strokeWidth="4"
          />
          <path
            d="M118,23 Q160,16 202,23 Q214,27 218,46 Q237,50 253,66 Q269,82 273,101 Q292,105 296,118 Q304,160 296,202 Q292,215 273,219 Q269,238 253,254 Q237,270 218,274 Q214,293 202,297 Q160,304 118,297 Q106,293 102,274 Q83,270 67,254 Q51,238 47,219 Q28,215 24,202 Q16,160 24,118 Q28,105 47,101 Q51,82 67,66 Q83,50 102,46 Q106,27 118,23 Z"
            fill="none"
            stroke="#15803D"
            strokeWidth="1.8"
          />

          {/* 48 Carved Holes */}
          {Array.from({ length: TRACK_LEN }).map((_, i) => {
            const [x, y] = get4PTrackPoint(i);
            return <circle key={i} cx={x} cy={y} r="4.3" fill="#7D522D" stroke="#5A391E" strokeWidth="0.9" />;
          })}

          {/* 4 Inner Safe Home Lanes */}
          {[0, 1, 2, 3].map((slot) => {
            const p1c = get4PHomePoint('p1', slot);
            const p2c = get4PHomePoint('p2', slot);
            const p3c = get4PHomePoint('p3', slot);
            const p4c = get4PHomePoint('p4', slot);
            return (
              <g key={`safe4-${slot}`}>
                <circle cx={p1c[0]} cy={p1c[1]} r="5" fill="#7D522D" stroke={PLAYER_COLORS.p1.main} strokeWidth="2" />
                <circle cx={p2c[0]} cy={p2c[1]} r="5" fill="#7D522D" stroke={PLAYER_COLORS.p2.main} strokeWidth="2" />
                <circle cx={p3c[0]} cy={p3c[1]} r="5" fill="#7D522D" stroke={PLAYER_COLORS.p3.main} strokeWidth="2" />
                <circle cx={p4c[0]} cy={p4c[1]} r="5" fill="#7D522D" stroke={PLAYER_COLORS.p4.main} strokeWidth="2" />
              </g>
            );
          })}

          {/* 4 Corner Diamond Bases */}
          {[
            { pl: 'p1', cx: 68, cy: 252 },
            { pl: 'p2', cx: 68, cy: 68 },
            { pl: 'p3', cx: 252, cy: 68 },
            { pl: 'p4', cx: 252, cy: 252 }
          ].map(({ pl, cx, cy }) => (
            <g key={pl}>
              <polygon points={`${cx},${cy - 22} ${cx + 22},${cy} ${cx},${cy + 22} ${cx - 22},${cy}`} fill="rgba(156, 107, 63, 0.22)" stroke={PLAYER_COLORS[pl].main} strokeWidth="1.2" />
              {[[0, -11], [11, 0], [0, 11], [-11, 0]].map(([dx, dy], i) => (
                <circle key={i} cx={cx + dx} cy={cy + dy} r="5.5" fill={marbles[pl][i] < 0 ? `url(#jmarble4-${pl})` : '#7D522D'} stroke="#FFFFFF" strokeWidth="1" />
              ))}
            </g>
          ))}

          {/* Center Last Played Card */}
          {lastPlayed && (
            <g transform="translate(160 160) rotate(-8)">
              <rect x="-16" y="-23" width="32" height="46" rx="4" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.2" />
              <text x="0" y="5" textAnchor="middle" fill={lastPlayed.suit === '♥' || lastPlayed.suit === '♦' ? '#DC2626' : '#111827'} fontSize="14" fontWeight="900">
                {lastPlayed.rank === '4' ? '-4' : `${lastPlayed.rank}${lastPlayed.suit}`}
              </text>
            </g>
          )}

          {/* Active Track & Home Lane 3D Glass Marbles */}
          {activePlayers.map((pl) =>
            marbles[pl].map((prog, idx) => {
              if (prog < 0) return null;
              const [cx, cy] = prog >= 48 ? get4PHomePoint(pl, prog - 48) : get4PTrackPoint(toGlobal(pl, prog));
              const active = pl === 'p1' && canClickMarbleOnBoard(idx);
              return (
                <g key={`${pl}-${idx}`} onClick={() => pl === 'p1' && handleBoardMarbleClick(idx)} style={{ cursor: active ? 'pointer' : 'default' }}>
                  <circle cx={cx} cy={cy} r={active ? 7.8 : 6.5} fill={`url(#jmarble4-${pl})`} stroke={active ? '#C5F36A' : '#FFFFFF'} strokeWidth={active ? 2.2 : 1.2} />
                  <circle cx={cx - 1.8} cy={cy - 1.8} r="1.9" fill="rgba(255,255,255,0.85)" />
                </g>
              );
            })
          )}
        </svg>
      )}

      {!finished ? (
        <>
          <p style={{ fontSize: '0.84rem', marginBottom: 10, color: '#ECFDF5', fontWeight: 600 }}>{status}</p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            {hands.p1.map((card) => {
              const active = selectedCard?.id === card.id;
              const isRed = card.suit === '♥' || card.suit === '♦';
              const ink = isRed ? '#DC2626' : '#111827';
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={turn !== 'p1'}
                  onClick={() => {
                    if (canCardPlay('p1', card)) {
                      setSelectedCard(card);
                    } else if (!hands.p1.some((c) => canCardPlay('p1', c))) {
                      playSound('tap');
                      finishCardTurn('p1', card, marbles, hands);
                    } else {
                      setStatus('You have a playable card in hand — select that card!');
                    }
                  }}
                  style={{
                    width: 72,
                    height: 102,
                    borderRadius: 11,
                    padding: '6px 7px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    border: active ? '2.5px solid #C5F36A' : '1px solid #D1D5DB',
                    background: '#FFFFFF',
                    color: ink,
                    boxShadow: active ? '0 0 18px rgba(197,243,106,0.55)' : '0 6px 14px rgba(0,0,0,0.45)',
                    transform: active ? 'translateY(-6px)' : 'none',
                    transition: 'transform 0.15s ease',
                    cursor: turn === 'p1' ? 'pointer' : 'default'
                  }}
                >
                  <div style={{ alignSelf: 'flex-start', lineHeight: 1, fontWeight: 900, fontSize: '0.86rem' }}>
                    {card.rank}<span style={{ fontSize: '0.74rem', marginLeft: 1 }}>{card.suit}</span>
                  </div>
                  <CardSpecialCenter rank={card.rank} suit={card.suit} color={ink} />
                  <div style={{ alignSelf: 'flex-end', lineHeight: 1, fontWeight: 900, fontSize: '0.86rem', transform: 'rotate(180deg)' }}>
                    {card.rank}<span style={{ fontSize: '0.74rem', marginLeft: 1 }}>{card.suit}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedCard && turn === 'p1' && (
            <div style={{ padding: 12, borderRadius: 12, background: 'rgba(6, 38, 26, 0.88)', border: '1px solid rgba(250,204,21,0.35)', maxWidth: 460, margin: '0 auto' }}>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#FDE68A', marginBottom: 8 }}>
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
                    finishCardTurn('p1', selectedCard, nextM, hands);
                  }}>
                    Split 4 + 3 Steps
                  </button>
                )}
                {p1Open.map((bIdx) => {
                  const steps = selectedCard.rank === '4' ? -4 : selectedCard.rank === 'A' ? 11 : selectedCard.rank === 'K' ? 13 : Number(selectedCard.rank) || 1;
                  if (selectedCard.rank === 'J' || selectedCard.rank === 'Q') return null;
                  const blocked = isPathBlocked('p1', bIdx, steps);
                  const outcome = getMoveOutcome('p1', bIdx, steps);
                  return (
                    <button
                      key={bIdx}
                      type="button"
                      disabled={blocked || isHopping}
                      onMouseEnter={() => setPreviewBall(bIdx)}
                      onMouseLeave={() => setPreviewBall(null)}
                      className="btn btn-primary btn-sm"
                      onClick={() => applyCardAction('p1', selectedCard, steps, bIdx)}
                    >
                      Ball #{bIdx + 1} ({steps > 0 ? `+${steps}` : steps}) · {blocked ? 'Blocked' : outcome?.label}
                    </button>
                  );
                })}
                {!canCardPlay('p1', selectedCard) && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => finishCardTurn('p1', selectedCard, marbles, hands)}>
                    Discard Card (No Valid Move)
                  </button>
                )}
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
