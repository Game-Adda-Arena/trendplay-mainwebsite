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
  5: 'Move ANY open ball (yours or Bot) 5 steps',
  6: 'Move 6 steps',
  7: 'Split 7 steps across 2 balls (4 + 3)',
  8: 'Move 8 steps',
  9: 'Move 9 steps',
  10: 'Move 10 steps OR force Bot discard',
  J: 'Swap your ball with Bot’s open ball',
  Q: 'Discard 1 random card from Bot’s hand',
  K: 'Move 13 steps (kill-all on path) OR New Ball'
};

function buildDeck52() {
  const deck = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      deck.push({ id: `${r}${s}`, rank: r, suit: s });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const MARBLE_STYLES = {
  'marble-neon': { p1Light: '#FF9AD5', p1Main: '#FF2EA6', p1Dark: '#9D0B5E', p2Light: '#B8F6FF', p2Main: '#00E5FF', p2Dark: '#007A8A', glyph: null },
  'marble-gold': { p1Light: '#FEF08A', p1Main: '#F59E0B', p1Dark: '#92400E', p2Light: '#B8F6FF', p2Main: '#00E5FF', p2Dark: '#007A8A', glyph: '🟡' },
  'marble-fire': { p1Light: '#FDBA74', p1Main: '#EF4444', p1Dark: '#7F1D1D', p2Light: '#B8F6FF', p2Main: '#00E5FF', p2Dark: '#007A8A', glyph: '🔥' },
  'marble-emoji': { p1Light: '#FF9AD5', p1Main: '#FF2EA6', p1Dark: '#9D0B5E', p2Light: '#B8F6FF', p2Main: '#00E5FF', p2Dark: '#007A8A', glyph: '😎' }
};

function getTrackPoint(pos) {
  // 48-hole rounded-square / diamond-chamfered Jackaroo track on 300x300 viewBox
  const angle = (pos / TRACK_LEN) * Math.PI * 2 + Math.PI / 2;
  const r = 112;
  return [150 + Math.cos(angle) * r, 150 + Math.sin(angle) * r];
}

export function JackarooGame() {
  const [deck, setDeck] = useState(() => buildDeck52());
  const [hands, setHands] = useState({ p1: [], bot: [] });
  const [marbles, setMarbles] = useState({ p1: [-1, -1, -1, -1], bot: [-1, -1, -1, -1] });
  const [turn, setTurn] = useState('p1');
  const [selectedCard, setSelectedCard] = useState(null);
  const [marbleSkin, setMarbleSkin] = useState('marble-neon');
  const [status, setStatus] = useState('Pick a card from your hand to play!');
  const [finished, setFinished] = useState(null);

  const dealHands = useCallback((currentDeck) => {
    let d = [...currentDeck];
    if (d.length < 8) d = buildDeck52();
    setDeck(d.slice(8));
    setHands({ p1: d.slice(0, 4), bot: d.slice(4, 8) });
  }, []);

  useEffect(() => {
    const eco = readEconomy();
    setMarbleSkin(eco.equippedMarble || 'marble-neon');
    dealHands(buildDeck52());
  }, [dealHands]);

  const reset = useCallback(() => {
    setMarbles({ p1: [-1, -1, -1, -1], bot: [-1, -1, -1, -1] });
    setTurn('p1');
    setSelectedCard(null);
    setFinished(null);
    setStatus('Pick a card from your hand to play!');
    dealHands(buildDeck52());
  }, [dealHands]);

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
      setFinished({ won, score, answer: won ? 'All 4 Marbles Home!' : 'Bot Completed Jackaroo!' });
      return;
    }

    if (updatedHands.p1.length === 0 && updatedHands.bot.length === 0) {
      dealHands(deck);
    } else {
      setHands(updatedHands);
    }

    const nextActor = actor === 'p1' ? 'bot' : 'p1';
    setTurn(nextActor);
    setStatus(nextActor === 'p1' ? 'Your turn — select a card!' : 'Bot is playing...');
  }, [deck, dealHands]);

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

  function applyCardAction(actor, card, mode, ballIdx = 0, targetBotBall = 0) {
    const opp = actor === 'p1' ? 'bot' : 'p1';
    const nextM = { p1: [...marbles.p1], bot: [...marbles.bot] };
    const nextH = { p1: [...hands.p1], bot: [...hands.bot] };

    if (mode === 'new_ball') {
      const baseIdx = nextM[actor].findIndex((m) => m < 0);
      if (baseIdx < 0) return;
      nextM[actor][baseIdx] = actor === 'p1' ? 0 : 24;
      playSound('correct');
    } else if (mode === 'discard_opp') {
      if (nextH[opp].length > 0) {
        const dropIdx = Math.floor(Math.random() * nextH[opp].length);
        nextH[opp].splice(dropIdx, 1);
      }
      playSound('tap');
    } else if (mode === 'swap') {
      const myVal = nextM[actor][ballIdx];
      const oppVal = nextM[opp][targetBotBall];
      if (myVal < 0 || myVal >= 48 || oppVal < 0 || oppVal >= 48) return;
      nextM[actor][ballIdx] = oppVal;
      nextM[opp][targetBotBall] = myVal;
      playSound('correct');
    } else if (mode === 'move_any_5') {
      nextM[opp] = moveForward(nextM[opp], ballIdx, 5);
      playSound('tap');
    } else {
      const steps = Number(mode);
      const oldPos = nextM[actor][ballIdx];
      nextM[actor] = moveForward(nextM[actor], ballIdx, steps);
      const newPos = nextM[actor][ballIdx];
      if (card.rank === 'K' && steps === 13) {
        nextM[opp] = nextM[opp].map((op) => (op >= oldPos && op <= newPos && op < 48 ? -1 : op));
      } else if (newPos < 48) {
        nextM[opp] = nextM[opp].map((op) => (op === newPos ? -1 : op));
      }
      playSound('tap');
    }

    finishCardTurn(actor, card.id, nextM, nextH);
  }

  useEffect(() => {
    if (turn !== 'bot' || finished || hands.bot.length === 0) return undefined;
    const id = setTimeout(() => {
      const card = hands.bot[0];
      const hasBase = marbles.bot.some((m) => m < 0);
      const openIdx = marbles.bot.findIndex((m) => m >= 0 && m < 48);

      if ((card.rank === 'A' || card.rank === '2' || card.rank === 'K') && hasBase) {
        applyCardAction('bot', card, 'new_ball');
      } else if (card.rank === 'Q' && hands.p1.length > 0) {
        applyCardAction('bot', card, 'discard_opp');
      } else if (openIdx >= 0) {
        const steps = card.rank === '4' ? -4 : card.rank === 'A' ? 11 : card.rank === 'K' ? 13 : card.rank === 'J' ? 1 : card.rank === 'Q' ? 1 : Number(card.rank) || 3;
        applyCardAction('bot', card, steps, openIdx);
      } else {
        finishCardTurn('bot', card.id, marbles, hands);
      }
    }, 650);
    return () => clearTimeout(id);
  });

  const skin = MARBLE_STYLES[marbleSkin] || MARBLE_STYLES['marble-neon'];
  const p1Open = marbles.p1.map((m, i) => (m >= 0 && m < 48 ? i : -1)).filter((i) => i >= 0);
  const botOpen = marbles.bot.map((m, i) => (m >= 0 && m < 48 ? i : -1)).filter((i) => i >= 0);
  const p1HasBase = marbles.p1.some((m) => m < 0);

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <span className="badge badge-lime">52 Cards · No Jokers</span>
        <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>
          <span style={{ color: skin.p1Main }}>You Home: {marbles.p1.filter((m) => m >= 48).length}/4</span>
          {' · '}
          <span style={{ color: skin.p2Main }}>Bot Home: {marbles.bot.filter((m) => m >= 48).length}/4</span>
        </div>
      </div>

      {/* Authentic Carved Jackaroo Octagon Marble Board */}
      <svg viewBox="0 0 300 300" style={{ width: '100%', maxWidth: 340, margin: '0 auto 14px', display: 'block', filter: 'drop-shadow(0 12px 28px rgba(0,0,0,0.55))' }}>
        <defs>
          <radialGradient id="jack-p1" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={skin.p1Light} />
            <stop offset="55%" stopColor={skin.p1Main} />
            <stop offset="100%" stopColor={skin.p1Dark} />
          </radialGradient>
          <radialGradient id="jack-p2" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={skin.p2Light} />
            <stop offset="55%" stopColor={skin.p2Main} />
            <stop offset="100%" stopColor={skin.p2Dark} />
          </radialGradient>
        </defs>

        {/* Carved Octagon Board Frame */}
        <polygon points="88,8 212,8 292,88 292,212 212,292 88,292 8,212 8,88" fill="#1C1510" stroke="#F59E0B" strokeOpacity="0.45" strokeWidth="3" />
        <polygon points="94,18 206,18 282,94 282,206 206,282 94,282 18,206 18,94" fill="#130E0A" stroke="rgba(242,240,233,0.12)" strokeWidth="1" />

        {/* Outer 48 Engraved Track Holes */}
        <circle cx="150" cy="150" r="112" fill="none" stroke="rgba(245,158,11,0.16)" strokeWidth="18" />
        {Array.from({ length: TRACK_LEN }).map((_, i) => {
          const [x, y] = getTrackPoint(i);
          const isP1Start = i === 0;
          const isBotStart = i === 24;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={isP1Start || isBotStart ? 5.5 : 4.2}
              fill="#090706"
              stroke={isP1Start ? skin.p1Main : isBotStart ? skin.p2Main : 'rgba(242,240,233,0.28)'}
              strokeWidth={isP1Start || isBotStart ? 1.8 : 0.9}
            />
          );
        })}

        {/* Inner Safe Home Lanes (4 slots each) */}
        {[0, 1, 2, 3].map((slot) => (
          <g key={`safe-${slot}`}>
            <circle cx="150" cy={240 - slot * 20} r="5.5" fill="#090706" stroke={skin.p1Main} strokeWidth="1.4" />
            <circle cx="150" cy={60 + slot * 20} r="5.5" fill="#090706" stroke={skin.p2Main} strokeWidth="1.4" />
          </g>
        ))}

        {/* Corner Home Bases (4 recessed holes each) */}
        {[0, 1, 2, 3].map((idx) => (
          <g key={`base-${idx}`}>
            <circle cx={42 + idx * 18} cy={272} r="6.5" fill="#090706" stroke={skin.p1Main} strokeOpacity="0.55" strokeWidth="1.2" />
            <circle cx={204 + idx * 18} cy={28} r="6.5" fill="#090706" stroke={skin.p2Main} strokeOpacity="0.55" strokeWidth="1.2" />
          </g>
        ))}

        {/* 3D Glossy Marble Spheres */}
        {marbles.p1.map((pos, idx) => {
          let cx, cy;
          if (pos < 0) { cx = 42 + idx * 18; cy = 272; }
          else if (pos >= 48) { cx = 150; cy = 240 - (pos - 48) * 20; }
          else { [cx, cy] = getTrackPoint(pos); }
          return (
            <g key={`p1-${idx}`}>
              <circle cx={cx} cy={cy} r="7.2" fill="url(#jack-p1)" stroke="#FFFFFF" strokeWidth="0.9" />
              <circle cx={cx - 2} cy={cy - 2} r="2" fill="rgba(255,255,255,0.8)" />
            </g>
          );
        })}
        {marbles.bot.map((pos, idx) => {
          let cx, cy;
          if (pos < 0) { cx = 204 + idx * 18; cy = 28; }
          else if (pos >= 48) { cx = 150; cy = 60 + (pos - 48) * 20; }
          else { [cx, cy] = getTrackPoint(pos); }
          return (
            <g key={`bot-${idx}`}>
              <circle cx={cx} cy={cy} r="7.2" fill="url(#jack-p2)" stroke="#FFFFFF" strokeWidth="0.9" />
              <circle cx={cx - 2} cy={cy - 2} r="2" fill="rgba(255,255,255,0.8)" />
            </g>
          );
        })}

        {/* Center Emblem */}
        <circle cx="150" cy="150" r="24" fill="#1C1510" stroke="#F59E0B" strokeWidth="1.5" />
        <text x="150" y="154" textAnchor="middle" fill="#F2F0E9" fontSize="10" fontWeight="800" letterSpacing="1">
          {skin.glyph ? `${skin.glyph}` : 'JACK'}
        </text>
      </svg>

      {!finished ? (
        <>
          <p className="muted" style={{ fontSize: '0.84rem', marginBottom: 10 }}>{status}</p>

          {/* Real Styled Playing Cards */}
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
                    position: 'relative',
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
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => applyCardAction('p1', selectedCard, 'discard_opp')}>
                    Discard Bot Card
                  </button>
                )}
                {selectedCard.rank === '10' && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyCardAction('p1', selectedCard, 'discard_opp')}>
                    Force Discard
                  </button>
                )}
                {selectedCard.rank === 'J' && p1Open.length > 0 && botOpen.length > 0 && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => applyCardAction('p1', selectedCard, 'swap', p1Open[0], botOpen[0])}>
                    Swap Ball #{p1Open[0] + 1} ↔ Bot #{botOpen[0] + 1}
                  </button>
                )}
                {selectedCard.rank === '5' && botOpen.length > 0 && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyCardAction('p1', selectedCard, 'move_any_5', botOpen[0])}>
                    Move Bot Ball +5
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
          shareText={`TRENDPLAY · Jackaroo\n🃏 ${finished.answer} · Score: ${finished.score}`}
          onRestart={reset}
        />
      )}
    </div>
  );
}
