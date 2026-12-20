'use client';

import { useState, useEffect, useCallback } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { readEconomy } from '@/lib/economy';
import { playSound } from '@/lib/sound';
import GameResultBanner from './GameResultBanner';

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const TRACK_LEN = 48; // 48-slot circular track + 4 home slots per player

const RULE_DESC = {
  A: 'Move 1 or 11 steps, OR bring out a New Ball',
  2: 'Move 2 steps, OR bring out a New Ball',
  3: 'Move 3 steps',
  4: 'Move -4 steps (backwards)',
  5: 'Move ANY open ball (yours or Bot) 5 steps',
  6: 'Move 6 steps',
  7: 'Split 7 steps across 2 balls (e.g. 4 + 3)',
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
  'marble-neon': { p1: '#FF2EA6', p2: '#00E5FF', glyph: null },
  'marble-gold': { p1: '#F59E0B', p2: '#00E5FF', glyph: '🟡' },
  'marble-fire': { p1: '#EF4444', p2: '#00E5FF', glyph: '🔥' },
  'marble-emoji': { p1: '#FF2EA6', p2: '#00E5FF', glyph: '😎' }
};

export function JackarooGame() {
  const [deck, setDeck] = useState(() => buildDeck52());
  const [hands, setHands] = useState({ p1: [], bot: [] });
  // Marble position: -1 = in base, 0..47 = track, 48..51 = safe home
  const [marbles, setMarbles] = useState({ p1: [-1, -1, -1, -1], bot: [-1, -1, -1, -1] });
  const [turn, setTurn] = useState('p1');
  const [selectedCard, setSelectedCard] = useState(null);
  const [splitStep, setSplitStep] = useState(null); // For 7 split: { firstBall, firstSteps }
  const [marbleSkin, setMarbleSkin] = useState('marble-neon');
  const [status, setStatus] = useState('Pick a card to play!');
  const [finished, setFinished] = useState(null);

  const dealHands = useCallback((currentDeck) => {
    let d = [...currentDeck];
    if (d.length < 8) d = buildDeck52();
    const p1 = d.slice(0, 4);
    const bot = d.slice(4, 8);
    setDeck(d.slice(8));
    setHands({ p1, bot });
  }, []);

  useEffect(() => {
    const eco = readEconomy();
    setMarbleSkin(eco.equippedMarble || 'marble-neon');
    dealHands(buildDeck52());
  }, [dealHands]);

  const reset = useCallback(() => {
    const fresh = buildDeck52();
    setMarbles({ p1: [-1, -1, -1, -1], bot: [-1, -1, -1, -1] });
    setTurn('p1');
    setSelectedCard(null);
    setSplitStep(null);
    setFinished(null);
    setStatus('Pick a card to play!');
    dealHands(fresh);
  }, [dealHands]);

  const finishCardTurn = useCallback((actor, cardId, nextMarbles, nextHands) => {
    const updatedHands = {
      ...nextHands,
      [actor]: nextHands[actor].filter((c) => c.id !== cardId)
    };
    setMarbles(nextMarbles);
    setSelectedCard(null);
    setSplitStep(null);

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
      // King kill-all on path or landing capture
      if (card.rank === 'K' && steps === 13) {
        nextM[opp] = nextM[opp].map((op) => (op >= oldPos && op <= newPos && op < 48 ? -1 : op));
      } else if (newPos < 48) {
        nextM[opp] = nextM[opp].map((op) => (op === newPos ? -1 : op));
      }
      playSound('tap');
    }

    finishCardTurn(actor, card.id, nextM, nextH);
  }

  // Bot turn automation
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
        // Burn card if no open marble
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
          <span style={{ color: skin.p1 }}>You Home: {marbles.p1.filter((m) => m >= 48).length}/4</span>
          {' · '}
          <span style={{ color: skin.p2 }}>Bot Home: {marbles.bot.filter((m) => m >= 48).length}/4</span>
        </div>
      </div>

      {/* Circular Jackaroo Marble Track SVG */}
      <svg viewBox="0 0 280 280" style={{ width: '100%', maxWidth: 300, margin: '0 auto 12px', display: 'block' }}>
        <circle cx="140" cy="140" r="108" fill="none" stroke="rgba(242,240,233,0.14)" strokeWidth="14" />
        {Array.from({ length: TRACK_LEN }).map((_, i) => {
          const angle = (i / TRACK_LEN) * Math.PI * 2 - Math.PI / 2;
          const x = 140 + Math.cos(angle) * 108;
          const y = 140 + Math.sin(angle) * 108;
          return <circle key={i} cx={x} cy={y} r="3.5" fill={i === 0 ? skin.p1 : i === 24 ? skin.p2 : 'rgba(242,240,233,0.28)'} />;
        })}

        {marbles.p1.map((pos, idx) => {
          const cx = pos < 0 ? 40 + idx * 18 : pos >= 48 ? 140 : 140 + Math.cos((pos / TRACK_LEN) * Math.PI * 2 - Math.PI / 2) * 108;
          const cy = pos < 0 ? 255 : pos >= 48 ? 120 + idx * 12 : 140 + Math.sin((pos / TRACK_LEN) * Math.PI * 2 - Math.PI / 2) * 108;
          return <circle key={`p1-${idx}`} cx={cx} cy={cy} r="7.5" fill={skin.p1} stroke="#07060B" strokeWidth="1.5" />;
        })}

        {marbles.bot.map((pos, idx) => {
          const cx = pos < 0 ? 185 + idx * 18 : pos >= 48 ? 140 : 140 + Math.cos((pos / TRACK_LEN) * Math.PI * 2 - Math.PI / 2) * 108;
          const cy = pos < 0 ? 25 : pos >= 48 ? 155 + idx * 12 : 140 + Math.sin((pos / TRACK_LEN) * Math.PI * 2 - Math.PI / 2) * 108;
          return <circle key={`bot-${idx}`} cx={cx} cy={cy} r="7.5" fill={skin.p2} stroke="#07060B" strokeWidth="1.5" />;
        })}

        <text x="140" y="145" textAnchor="middle" fill="#F2F0E9" fontSize="13" fontWeight="700">
          {skin.glyph ? `${skin.glyph} JACKAROO` : 'JACKAROO'}
        </text>
      </svg>

      {!finished ? (
        <>
          <p className="muted" style={{ fontSize: '0.84rem', marginBottom: 10 }}>{status}</p>

          {/* Hand of Cards */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            {hands.p1.map((card) => {
              const active = selectedCard?.id === card.id;
              const isRed = card.suit === '♥' || card.suit === '♦';
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={turn !== 'p1'}
                  onClick={() => { setSelectedCard(card); setSplitStep(null); }}
                  style={{
                    minWidth: 58,
                    minHeight: 78,
                    borderRadius: 10,
                    border: active ? '2px solid var(--lime)' : '1px solid var(--border-strong)',
                    background: active ? 'rgba(197,243,106,0.12)' : 'var(--bg)',
                    color: isRed ? '#FF5C7A' : '#F2F0E9',
                    fontWeight: 800,
                    fontSize: '1.1rem',
                    cursor: turn === 'p1' ? 'pointer' : 'default'
                  }}
                >
                  <div>{card.rank}</div>
                  <div style={{ fontSize: '0.9rem' }}>{card.suit}</div>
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
                {selectedCard.rank === '7' && p1Open.length >= 2 && !splitStep && (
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
