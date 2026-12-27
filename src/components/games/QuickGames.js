'use client';

import { useState, useRef, useEffect } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { trackEvent } from '@/lib/analytics';
import GameResultBanner from './GameResultBanner';

const SYMBOLS = ['◆', '▲', '●', '★', '⬡', '✦', '✚', '❖'];

function buildDeck() {
  const pair = [...SYMBOLS, ...SYMBOLS];
  for (let i = pair.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pair[i], pair[j]] = [pair[j], pair[i]];
  }
  return pair.map((symbol, id) => ({ id, symbol }));
}

export function MemoryMatchGame() {
  const [deck, setDeck] = useState(buildDeck);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);
  const [finished, setFinished] = useState(null);

  function flip(id) {
    if (finished || flipped.length === 2 || flipped.includes(id) || matched.includes(id)) return;
    const nextFlipped = [...flipped, id];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [a, b] = nextFlipped.map((i) => deck[i]);
      if (a.symbol === b.symbol) {
        const nextMatched = [...matched, a.id, b.id];
        setMatched(nextMatched);
        setFlipped([]);
        if (nextMatched.length === deck.length) {
          const score = Math.max(200, 1400 - Math.max(0, nextMoves - 8) * 80);
          recordLocalGameResult({ slug: 'memory-match', won: true, score });
          setFinished({ won: true, score });
        }
      } else {
        setTimeout(() => setFlipped([]), 650);
      }
    }
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div className="muted" style={{ marginBottom: 14 }}>Moves: <strong style={{ color: 'var(--lime)' }}>{moves}</strong> · Pairs: {matched.length / 2}/8</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(60px, 1fr))', gap: 10, maxWidth: 360, margin: '0 auto' }}>
        {deck.map((card) => {
          const open = flipped.includes(card.id) || matched.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => flip(card.id)}
              aria-label={open ? card.symbol : 'Hidden card'}
              style={{
                height: 70,
                borderRadius: 12,
                border: matched.includes(card.id) ? '1px solid var(--lime)' : '1px solid var(--border-strong)',
                background: matched.includes(card.id) ? 'var(--lime-dim)' : open ? '#222626' : 'var(--bg)',
                color: matched.includes(card.id) ? 'var(--lime)' : 'var(--text)',
                fontSize: '1.65rem'
              }}
            >
              {open ? card.symbol : '?'}
            </button>
          );
        })}
      </div>
      {finished && (
        <GameResultBanner
          won={true}
          score={finished.score}
          shareText={`TRENDPLAY · Memory Match · ${moves} moves · Score ${finished.score}`}
          onRestart={() => { setDeck(buildDeck()); setFlipped([]); setMatched([]); setMoves(0); setFinished(null); }}
        />
      )}
    </div>
  );
}

export function ReactionSpeedGame() {
  const [phase, setPhase] = useState('idle'); // idle | waiting | ready | early
  const [times, setTimes] = useState([]);
  const [lastMs, setLastMs] = useState(null);
  const [finished, setFinished] = useState(null);
  const startRef = useRef(0);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  function arm() {
    clearTimeout(timerRef.current);
    setPhase('waiting');
    const delay = 1200 + Math.random() * 2400;
    timerRef.current = setTimeout(() => {
      startRef.current = performance.now();
      setPhase('ready');
    }, delay);
  }

  function handleTap() {
    if (finished) return;
    if (phase === 'idle' || phase === 'early') {
      arm();
      return;
    }
    if (phase === 'waiting') {
      clearTimeout(timerRef.current);
      setPhase('early');
      return;
    }
    if (phase === 'ready') {
      const ms = Math.round(performance.now() - startRef.current);
      setLastMs(ms);
      const nextTimes = [...times, ms];
      setTimes(nextTimes);
      if (nextTimes.length >= 5) {
        const avg = Math.round(nextTimes.reduce((s, n) => s + n, 0) / nextTimes.length);
        const score = Math.max(100, Math.min(1000, 1000 - Math.max(0, avg - 160) * 2));
        recordLocalGameResult({ slug: 'reaction-speed', won: true, score });
        setFinished({ won: true, score, avg });
        setPhase('idle');
      } else {
        setPhase('idle');
      }
    }
  }

  const bg = phase === 'ready' ? 'var(--lime)' : phase === 'waiting' ? '#2c1f1f' : phase === 'early' ? '#4a1b1b' : '#141616';
  const fg = phase === 'ready' ? '#080909' : 'var(--text)';
  const label =
    phase === 'ready'
      ? 'STRIKE NOW!'
      : phase === 'waiting'
        ? 'HOLD... WAIT FOR NEON'
        : phase === 'early'
          ? 'TOO EARLY — TAP TO RETRY'
          : finished
            ? `5 ROUNDS COMPLETE · AVG ${finished.avg} ms`
            : times.length > 0
              ? `${lastMs} ms — TAP FOR ROUND ${times.length + 1}/5`
              : 'TAP TO START (5 ROUNDS)';

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <button
        type="button"
        onClick={handleTap}
        disabled={Boolean(finished)}
        style={{
          width: '100%',
          minHeight: 210,
          borderRadius: 16,
          border: '1px solid var(--border-strong)',
          background: bg,
          color: fg,
          fontFamily: 'var(--font-space-grotesk)',
          fontSize: '1.5rem',
          fontWeight: 700,
          transition: 'background 0.08s ease'
        }}
      >
        {label}
      </button>
      {times.length > 0 && (
        <div className="muted" style={{ marginTop: 14 }}>
          Rounds: {times.map((t) => `${t}ms`).join(' · ')}
        </div>
      )}
      {finished && (
        <GameResultBanner
          won={true}
          score={finished.score}
          answer={`Average ${finished.avg} ms`}
          shareText={`TRENDPLAY · Reaction Speed · Avg ${finished.avg} ms · Score ${finished.score}`}
          onRestart={() => { setTimes([]); setLastMs(null); setFinished(null); setPhase('idle'); }}
        />
      )}
    </div>
  );
}

const DILEMMAS = [
  { a: 'Play one perfect 10-hour AAA story game every year', b: 'Play 16 crisp daily mini-games with friends forever', splitA: 38, splitB: 62 },
  { a: 'Always know the exact movie dialogue', b: 'Always guess the soundtrack in 2 seconds', splitA: 46, splitB: 54 },
  { a: '1,000-day unbroken streak', b: 'Hold #1 on the global Arena leaderboard once', splitA: 58, splitB: 42 }
];

export function WouldYouRatherGame() {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * DILEMMAS.length));
  const [picked, setPicked] = useState(null);
  const [votesCount, setVotesCount] = useState(0);
  const item = DILEMMAS[idx % DILEMMAS.length];

  function vote(side) {
    if (picked) return;
    setPicked(side);
    setVotesCount((v) => v + 1);
    trackEvent('game_finish', { game_slug: 'would-you-rather', mode: 'poll' });
  }

  return (
    <div className="panel game-stage">
      <div className="muted" style={{ fontSize: '0.84rem', marginBottom: 12, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <span>Party Poll · Non-Competitive (no ranked score awarded)</span>
        <span>Dilemma {(idx % DILEMMAS.length) + 1}/{DILEMMAS.length} · Session Votes: {votesCount}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <button
          type="button"
          className="panel"
          onClick={() => vote('a')}
          style={{ textAlign: 'left', color: 'var(--text)', cursor: 'pointer', borderColor: picked === 'a' ? 'var(--lime)' : 'var(--border-strong)', background: picked === 'a' ? 'var(--lime-dim)' : 'var(--bg)' }}
        >
          <div style={{ fontWeight: 700, marginBottom: 8 }}>{item.a}</div>
          {picked && <div style={{ color: 'var(--lime)', fontWeight: 700 }}>{item.splitA}% sample poll split (demo){picked === 'a' ? ' · Your pick' : ''}</div>}
        </button>
        <button
          type="button"
          className="panel"
          onClick={() => vote('b')}
          style={{ textAlign: 'left', color: 'var(--text)', cursor: 'pointer', borderColor: picked === 'b' ? 'var(--lime)' : 'var(--border-strong)', background: picked === 'b' ? 'var(--lime-dim)' : 'var(--bg)' }}
        >
          <div style={{ fontWeight: 700, marginBottom: 8 }}>{item.b}</div>
          {picked && <div style={{ color: 'var(--lime)', fontWeight: 700 }}>{item.splitB}% sample poll split (demo){picked === 'b' ? ' · Your pick' : ''}</div>}
        </button>
      </div>
      {picked && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setIdx(0); setPicked(null); setVotesCount(0); }}>
            Reset Poll
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => { setIdx((i) => i + 1); setPicked(null); }}>
            Next Dilemma →
          </button>
        </div>
      )}
    </div>
  );
}
