'use client';

import { useState, useEffect, useMemo } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { fetchLiveDailyPuzzle, submitLiveDailyAttempt } from '@/lib/dailyClient';
import GameResultBanner from './GameResultBanner';
import HintTokenButton from './HintTokenButton';

const FLAGS = [
  { code: 'IN', name: 'India', options: ['India', 'Ireland', 'Italy', 'Japan'] },
  { code: 'JP', name: 'Japan', options: ['Japan', 'South Korea', 'Canada', 'Brazil'] },
  { code: 'FR', name: 'France', options: ['France', 'Italy', 'Germany', 'United Kingdom'] },
  { code: 'DE', name: 'Germany', options: ['Germany', 'Brazil', 'Canada', 'Australia'] },
  { code: 'BR', name: 'Brazil', options: ['Brazil', 'India', 'Australia', 'Italy'] },
  { code: 'CA', name: 'Canada', options: ['Canada', 'Japan', 'United Kingdom', 'France'] },
  { code: 'IT', name: 'Italy', options: ['Italy', 'Ireland', 'France', 'India'] },
  { code: 'IE', name: 'Ireland', options: ['Ireland', 'India', 'Italy', 'Germany'] },
  { code: 'GB', name: 'United Kingdom', options: ['United Kingdom', 'Australia', 'United States', 'France'] },
  { code: 'US', name: 'United States', options: ['United States', 'United Kingdom', 'Canada', 'Australia'] },
  { code: 'KR', name: 'South Korea', options: ['South Korea', 'Japan', 'Canada', 'Brazil'] },
  { code: 'AU', name: 'Australia', options: ['Australia', 'United Kingdom', 'United States', 'Brazil'] }
];

const CODE_BY_ANSWER = Object.fromEntries(FLAGS.map((f) => [f.name.toLowerCase(), f.code]));

function FlagSvg({ code, stripes, dir }) {
  const c = String(code || '').toUpperCase();
  if (c === 'IN') {
    return (
      <svg viewBox="0 0 300 200" width="220" height="146" role="img" aria-label="Flag clue">
        <rect width="300" height="66.7" y="0" fill="#FF9933" />
        <rect width="300" height="66.7" y="66.7" fill="#FFFFFF" />
        <rect width="300" height="66.7" y="133.3" fill="#138808" />
        <circle cx="150" cy="100" r="22" fill="none" stroke="#000080" strokeWidth="3.5" />
        <circle cx="150" cy="100" r="4" fill="#000080" />
      </svg>
    );
  }
  if (c === 'JP') {
    return (
      <svg viewBox="0 0 300 200" width="220" height="146" role="img" aria-label="Flag clue">
        <rect width="300" height="200" fill="#FFFFFF" />
        <circle cx="150" cy="100" r="56" fill="#BC002D" />
      </svg>
    );
  }
  if (c === 'FR') {
    return (
      <svg viewBox="0 0 300 200" width="220" height="146" role="img" aria-label="Flag clue">
        <rect width="100" height="200" x="0" fill="#0055A4" />
        <rect width="100" height="200" x="100" fill="#FFFFFF" />
        <rect width="100" height="200" x="200" fill="#EF4135" />
      </svg>
    );
  }
  if (c === 'DE') {
    return (
      <svg viewBox="0 0 300 200" width="220" height="146" role="img" aria-label="Flag clue">
        <rect width="300" height="66.7" y="0" fill="#000000" />
        <rect width="300" height="66.7" y="66.7" fill="#DD0000" />
        <rect width="300" height="66.7" y="133.3" fill="#FFCE00" />
      </svg>
    );
  }
  if (c === 'IT') {
    return (
      <svg viewBox="0 0 300 200" width="220" height="146" role="img" aria-label="Flag clue">
        <rect width="100" height="200" x="0" fill="#009246" />
        <rect width="100" height="200" x="100" fill="#FFFFFF" />
        <rect width="100" height="200" x="200" fill="#CE2B37" />
      </svg>
    );
  }
  if (c === 'IE') {
    return (
      <svg viewBox="0 0 300 200" width="220" height="146" role="img" aria-label="Flag clue">
        <rect width="100" height="200" x="0" fill="#169B62" />
        <rect width="100" height="200" x="100" fill="#FFFFFF" />
        <rect width="100" height="200" x="200" fill="#FF883E" />
      </svg>
    );
  }
  if (c === 'BR') {
    return (
      <svg viewBox="0 0 300 200" width="220" height="146" role="img" aria-label="Flag clue">
        <rect width="300" height="200" fill="#009C3B" />
        <polygon points="150,24 274,100 150,176 26,100" fill="#FFDF00" />
        <circle cx="150" cy="100" r="42" fill="#002776" />
      </svg>
    );
  }
  if (c === 'CA') {
    return (
      <svg viewBox="0 0 300 200" width="220" height="146" role="img" aria-label="Flag clue">
        <rect width="75" height="200" x="0" fill="#FF0000" />
        <rect width="150" height="200" x="75" fill="#FFFFFF" />
        <rect width="75" height="200" x="225" fill="#FF0000" />
        <polygon points="150,45 162,82 198,74 176,104 195,126 158,124 150,155 142,124 105,126 124,104 102,74 138,82" fill="#FF0000" />
      </svg>
    );
  }
  if (c === 'GB') {
    return (
      <svg viewBox="0 0 300 200" width="220" height="146" role="img" aria-label="Flag clue">
        <rect width="300" height="200" fill="#012169" />
        <path d="M0,0 L300,200 M300,0 L0,200" stroke="#FFFFFF" strokeWidth="36" />
        <path d="M0,0 L300,200 M300,0 L0,200" stroke="#C8102E" strokeWidth="18" />
        <path d="M150,0 V200 M0,100 H300" stroke="#FFFFFF" strokeWidth="52" />
        <path d="M150,0 V200 M0,100 H300" stroke="#C8102E" strokeWidth="30" />
      </svg>
    );
  }
  if (c === 'US') {
    return (
      <svg viewBox="0 0 300 200" width="220" height="146" role="img" aria-label="Flag clue">
        {Array.from({ length: 13 }).map((_, i) => (
          <rect key={i} width="300" height={200 / 13} y={(i * 200) / 13} fill={i % 2 === 0 ? '#B22234' : '#FFFFFF'} />
        ))}
        <rect width="125" height={(200 * 7) / 13} fill="#3C3B6E" />
      </svg>
    );
  }
  if (c === 'KR') {
    return (
      <svg viewBox="0 0 300 200" width="220" height="146" role="img" aria-label="Flag clue">
        <rect width="300" height="200" fill="#FFFFFF" />
        <circle cx="150" cy="100" r="46" fill="#C60C30" />
        <path d="M104,100 A46,46 0 0,0 196,100 A23,23 0 0,0 150,100 A23,23 0 0,1 104,100 Z" fill="#003478" />
      </svg>
    );
  }
  if (c === 'AU') {
    return (
      <svg viewBox="0 0 300 200" width="220" height="146" role="img" aria-label="Flag clue">
        <rect width="300" height="200" fill="#00008B" />
        <rect width="140" height="90" fill="#012169" />
        <path d="M0,0 L140,90 M140,0 L0,90" stroke="#FFFFFF" strokeWidth="14" />
        <path d="M70,0 V90 M0,45 H140" stroke="#FFFFFF" strokeWidth="22" />
        <path d="M70,0 V90 M0,45 H140" stroke="#C8102E" strokeWidth="12" />
        <circle cx="225" cy="55" r="9" fill="#FFFFFF" />
        <circle cx="255" cy="95" r="9" fill="#FFFFFF" />
        <circle cx="215" cy="145" r="10" fill="#FFFFFF" />
        <circle cx="70" cy="145" r="14" fill="#FFFFFF" />
      </svg>
    );
  }
  const s = Array.isArray(stripes) ? stripes : ['#333', '#666', '#999'];
  return (
    <div style={{ width: 220, height: 146, display: 'flex', flexDirection: dir === 'h' ? 'column' : 'row' }}>
      {s.map((col, i) => <div key={i} style={{ flex: 1, background: col }} />)}
    </div>
  );
}

export function FlagGuessGame() {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * 100));
  const [streak, setStreak] = useState(0);
  const [liveDaily, setLiveDaily] = useState(null);
  const [dailyReady, setDailyReady] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [tries, setTries] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(null);
  const localItem = FLAGS[idx % FLAGS.length];

  const isLive = Boolean(liveDaily && idx === 0 && (liveDaily.puzzle?.public_payload?.countryCode || Array.isArray(liveDaily.puzzle?.public_payload?.stripes)));
  const flagCode = isLive
    ? (liveDaily.puzzle.public_payload.countryCode || CODE_BY_ANSWER[String(liveDaily.puzzle.public_payload.options?.[0] || '').toLowerCase()])
    : localItem.code;
  const stripes = isLive ? liveDaily.puzzle.public_payload.stripes : null;
  const dir = isLive ? (liveDaily.puzzle.public_payload.dir || 'h') : 'h';
  const options = isLive ? (liveDaily.puzzle.public_payload.options || []) : localItem.options;

  useEffect(() => {
    let mounted = true;
    fetchLiveDailyPuzzle('flag-guess').then((res) => {
      if (!mounted || !res?.puzzle?.public_payload) return;
      if (!res.puzzle.public_payload.countryCode && !Array.isArray(res.puzzle.public_payload.stripes)) return;
      setLiveDaily(res);
      if (res.session) {
        setSessionId(res.session.sessionId);
        setTries(res.session.attemptsUsed || 0);
        if (res.session.completed) setFinished({ won: res.session.won, score: res.session.score || 0, answer: res.session.answer, restored: true });
      }
    }).finally(() => { if (mounted) setDailyReady(true); });
    return () => { mounted = false; };
  }, []);

  async function pick(choice) {
    if (finished || submitting) return;
    if (isLive) {
      setSubmitting(true);
      setFeedback('');
      try {
        const res = await submitLiveDailyAttempt('flag-guess', choice, sessionId, { guestAttemptsUsed: tries });
        setSessionId(res.sessionId);
        setTries(res.attemptNumber ?? tries + 1);
        if (res.completed) {
          recordLocalGameResult({ slug: 'flag-guess', won: res.won, score: res.score || 0 });
          setFinished({ won: res.won, score: res.score || 0, answer: res.answer });
        } else {
          setFeedback(`Try again (${res.attemptsRemaining} left).`);
        }
      } catch (err) {
        setFeedback(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (choice === localItem.name) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      recordLocalGameResult({ slug: 'flag-guess', won: true, score: nextStreak * 250 });
      if (idx + 1 >= FLAGS.length) {
        setFinished({ won: true, score: nextStreak * 250, answer: localItem.name });
      } else {
        setIdx((i) => i + 1);
      }
    } else {
      recordLocalGameResult({ slug: 'flag-guess', won: false, score: streak * 250 });
      setFinished({ won: false, score: streak * 250, answer: localItem.name });
    }
  }

  if (!dailyReady) {
    return (
      <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: '56px 20px' }}>
        Preparing puzzle…
      </div>
    );
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: '0.8rem' }}>
        <span className="badge badge-lime">{isLive ? 'Daily Challenge' : 'Practice Mode'}</span>
        {!isLive && <span className="muted">Streak: {streak}</span>}
      </div>
      <div style={{ width: 220, height: 146, margin: '0 auto 20px', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border-strong)' }}>
        <FlagSvg code={flagCode} stripes={stripes} dir={dir} />
      </div>
      <HintTokenButton
        slug="flag-guess"
        resetKey={idx}
        disabled={Boolean(finished)}
        getClue={() => {
          const ans = isLive ? '' : localItem.name;
          const wrong = options.filter((o) => !ans || o !== ans);
          if (ans) return `50-50: Not "${wrong[0]}"${wrong[1] ? ` or "${wrong[1]}"` : ''}`;
          return `Look at the flag colors & layout (${options.length} choices).`;
        }}
      />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
        {options.map((opt) => (
          <button key={opt} type="button" className="btn btn-secondary" onClick={() => pick(opt)} disabled={Boolean(finished) || submitting}>
            {opt}
          </button>
        ))}
      </div>
      {feedback && <p style={{ color: 'var(--amber)', marginTop: 10 }}>{feedback}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          initialModalOpen={!finished.restored}
          onRestart={() => { setIdx((i) => i + 1); setStreak(0); setTries(0); setFeedback(''); setFinished(null); }}
        />
      )}
    </div>
  );
}

function normalizeCountry(val) {
  return String(val || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const COUNTRIES = [
  { name: 'India', aliases: ['bharat', 'republic of india'], clues: ['Continent: Asia', 'Capital: New Delhi', 'Famous for: The Taj Mahal & Himalayas', 'Currency: Rupee'] },
  { name: 'Japan', aliases: ['nippon'], clues: ['Continent: Asia', 'Capital: Tokyo', 'Famous for: Mount Fuji & Bullet Trains', 'Currency: Yen'] },
  { name: 'Brazil', aliases: ['brasil'], clues: ['Continent: South America', 'Capital: Brasília', 'Famous for: Amazon Rainforest & Carnival', 'Currency: Real'] },
  { name: 'France', aliases: [], clues: ['Continent: Europe', 'Capital: Paris', 'Famous for: Eiffel Tower & Louvre', 'Currency: Euro'] },
  { name: 'Germany', aliases: ['deutschland'], clues: ['Continent: Europe', 'Capital: Berlin', 'Famous for: Brandenburg Gate & Autobahn', 'Currency: Euro'] },
  { name: 'Italy', aliases: ['italia'], clues: ['Continent: Europe', 'Capital: Rome', 'Famous for: Colosseum & Venice Canals', 'Currency: Euro'] },
  { name: 'Canada', aliases: [], clues: ['Continent: North America', 'Capital: Ottawa', 'Famous for: Maple Leaf & Niagara Falls', 'Currency: Canadian Dollar'] },
  { name: 'Australia', aliases: [], clues: ['Continent: Oceania', 'Capital: Canberra', 'Famous for: Great Barrier Reef & Sydney Opera House', 'Currency: Australian Dollar'] },
  { name: 'Egypt', aliases: ['misr'], clues: ['Continent: Africa', 'Capital: Cairo', 'Famous for: Great Pyramids of Giza & Nile', 'Currency: Egyptian Pound'] },
  { name: 'Mexico', aliases: ['méxico'], clues: ['Continent: North America', 'Capital: Mexico City', 'Famous for: Chichen Itza & Mariachi', 'Currency: Peso'] },
  { name: 'South Korea', aliases: ['korea', 'republic of korea'], clues: ['Continent: Asia', 'Capital: Seoul', 'Famous for: Gyeongbokgung Palace & K-Pop', 'Currency: Won'] },
  { name: 'United Kingdom', aliases: ['uk', 'britain', 'great britain', 'england'], clues: ['Continent: Europe', 'Capital: London', 'Famous for: Big Ben & Stonehenge', 'Currency: Pound Sterling'] },
  { name: 'Spain', aliases: ['espana', 'españa'], clues: ['Continent: Europe', 'Capital: Madrid', 'Famous for: Sagrada Família & Flamenco', 'Currency: Euro'] },
  { name: 'Argentina', aliases: [], clues: ['Continent: South America', 'Capital: Buenos Aires', 'Famous for: Patagonia & Tango', 'Currency: Argentine Peso'] },
  { name: 'Thailand', aliases: ['siam'], clues: ['Continent: Asia', 'Capital: Bangkok', 'Famous for: Grand Palace & Phuket', 'Currency: Baht'] }
];

export function CountryGuessGame() {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * COUNTRIES.length));
  const localCountry = COUNTRIES[idx % COUNTRIES.length];
  const [liveDaily, setLiveDaily] = useState(null);
  const [dailyReady, setDailyReady] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [revealed, setRevealed] = useState(1);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(null);

  const isLive = Boolean(liveDaily && idx === 0 && Array.isArray(liveDaily.puzzle?.public_payload?.clues));
  const clues = isLive ? liveDaily.puzzle.public_payload.clues : localCountry.clues;

  useEffect(() => {
    let mounted = true;
    fetchLiveDailyPuzzle('country-guess').then((res) => {
      if (!mounted || !Array.isArray(res?.puzzle?.public_payload?.clues)) return;
      setLiveDaily(res);
      if (res.session) {
        setSessionId(res.session.sessionId);
        setRevealed(Math.min(res.puzzle.public_payload.clues.length, (res.session.attemptsUsed || 0) + 1));
        if (res.session.completed) setFinished({ won: res.session.won, score: res.session.score || 0, answer: res.session.answer, restored: true });
      }
    }).finally(() => { if (mounted) setDailyReady(true); });
    return () => { mounted = false; };
  }, []);

  async function submit(e) {
    e.preventDefault();
    const g = input.trim();
    if (!g || submitting) return;

    if (isLive) {
      setSubmitting(true);
      setFeedback('');
      try {
        const res = await submitLiveDailyAttempt('country-guess', g, sessionId, { guestAttemptsUsed: Math.max(0, revealed - 1) });
        setSessionId(res.sessionId);
        setInput('');
        if (res.completed) {
          recordLocalGameResult({ slug: 'country-guess', won: res.won, score: res.score || 0 });
          setFinished({ won: res.won, score: res.score || 0, answer: res.answer });
        } else {
          setRevealed((r) => Math.min(clues.length, r + 1));
          setFeedback(`Not quite (${res.attemptsRemaining} attempts left).`);
        }
      } catch (err) {
        setFeedback(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const norm = normalizeCountry(g);
    const accepted = [localCountry.name, ...localCountry.aliases].map(normalizeCountry);
    if (accepted.includes(norm)) {
      const score = Math.max(300, 1200 - (revealed - 1) * 300);
      recordLocalGameResult({ slug: 'country-guess', won: true, score });
      setFinished({ won: true, score, answer: localCountry.name });
    } else if (revealed < clues.length) {
      setRevealed((r) => r + 1);
      setInput('');
    } else {
      recordLocalGameResult({ slug: 'country-guess', won: false, score: 0 });
      setFinished({ won: false, score: 0, answer: localCountry.name });
    }
  }

  if (!dailyReady) {
    return (
      <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: '56px 20px' }}>
        Preparing puzzle…
      </div>
    );
  }

  return (
    <div className="panel game-stage">
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: '0.8rem' }}>
        <span className="badge badge-lime">{isLive ? 'Daily Challenge' : 'Practice Mode'}</span>
      </div>
      <HintTokenButton
        slug="country-guess"
        resetKey={idx}
        disabled={Boolean(finished)}
        getClue={() => {
          if (revealed < clues.length) return clues[revealed];
          const ans = isLive ? '' : localCountry.name;
          return ans ? `Starts with "${ans[0]}" (${ans.length} letters)` : 'Use the revealed clues above!';
        }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
        {clues.slice(0, revealed).map((c, i) => (
          <div key={i} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 14px' }}>
            <strong style={{ color: 'var(--lime)' }}>Clue {i + 1}:</strong> {c}
          </div>
        ))}
      </div>
      {!finished && (
        <form onSubmit={submit} style={{ display: 'flex', gap: 10 }}>
          <input
            className="input"
            list="country-suggestions"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type country name..."
            aria-label="Country name"
          />
          <datalist id="country-suggestions">
            {COUNTRIES.map((c) => <option key={c.name} value={c.name} />)}
          </datalist>
          <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Checking…' : 'Guess'}</button>
        </form>
      )}
      {feedback && <p style={{ color: 'var(--amber)', marginTop: 10 }}>{feedback}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          initialModalOpen={!finished.restored}
          onRestart={() => { setIdx((i) => i + 1); setRevealed(1); setInput(''); setFeedback(''); setFinished(null); }}
        />
      )}
    </div>
  );
}

const STATS = [
  { category: 'Population', label: 'India Population', value: 1428, unit: 'M' },
  { category: 'Population', label: 'China Population', value: 1410, unit: 'M' },
  { category: 'Population', label: 'United States Population', value: 335, unit: 'M' },
  { category: 'Population', label: 'Indonesia Population', value: 277, unit: 'M' },
  { category: 'Population', label: 'Brazil Population', value: 216, unit: 'M' },
  { category: 'Population', label: 'Japan Population', value: 123, unit: 'M' },
  { category: 'Population', label: 'Germany Population', value: 84, unit: 'M' },
  { category: 'Population', label: 'Australia Population', value: 27, unit: 'M' },
  { category: 'Box Office', label: 'Avatar (2009) Box Office', value: 2923, unit: 'M USD' },
  { category: 'Box Office', label: 'Avengers: Endgame Box Office', value: 2799, unit: 'M USD' },
  { category: 'Box Office', label: 'Titanic (1997) Box Office', value: 2264, unit: 'M USD' },
  { category: 'Box Office', label: 'Dangal Worldwide Gross', value: 311, unit: 'M USD' },
  { category: 'Box Office', label: 'RRR Worldwide Gross', value: 160, unit: 'M USD' },
  { category: 'Land Area', label: 'Russia Land Area', value: 17.1, unit: 'M km²' },
  { category: 'Land Area', label: 'Canada Land Area', value: 9.98, unit: 'M km²' },
  { category: 'Land Area', label: 'India Land Area', value: 3.29, unit: 'M km²' },
  { category: 'Land Area', label: 'Japan Land Area', value: 0.38, unit: 'M km²' },
  { category: 'Followers', label: 'Cristiano Ronaldo IG Followers', value: 640, unit: 'M' },
  { category: 'Followers', label: 'Lionel Messi IG Followers', value: 504, unit: 'M' },
  { category: 'Followers', label: 'Virat Kohli IG Followers', value: 270, unit: 'M' }
];

function pickRandomIndex(excludeIdx, categoryFilter) {
  const candidates = STATS.map((s, i) => ({ s, i })).filter(({ s, i }) => i !== excludeIdx && (!categoryFilter || s.category === categoryFilter));
  const pool = candidates.length > 0 ? candidates : STATS.map((s, i) => ({ s, i })).filter(({ i }) => i !== excludeIdx);
  return pool[Math.floor(Math.random() * pool.length)].i;
}

export function HigherOrLowerGame() {
  const [pair, setPair] = useState([0, 1]);
  const [streak, setStreak] = useState(0);
  const [reveal, setReveal] = useState(null); // { ok, valueLabel }
  const [finished, setFinished] = useState(null);

  const a = STATS[pair[0]];
  const b = STATS[pair[1]];

  function call(choice) {
    if (finished || reveal) return;
    // Ties count as correct for both Higher and Lower
    const ok = (choice === 'higher' && b.value >= a.value) || (choice === 'lower' && b.value <= a.value);
    setReveal({ ok, text: `${b.value} ${b.unit}` });
    setTimeout(() => {
      setReveal(null);
      if (ok) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        const nextIdx = pickRandomIndex(pair[1], b.category);
        setPair([pair[1], nextIdx]);
      } else {
        const score = streak * 250;
        recordLocalGameResult({ slug: 'higher-or-lower', won: streak > 0, score });
        setFinished({ won: streak > 0, score, revealed: `${b.label}: ${b.value} ${b.unit}` });
      }
    }, 850);
  }

  const nextCategory = useMemo(() => b.category, [b.category]);

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
        <span className="badge badge-lime">Category: {nextCategory}</span>
        <span className="muted">Streak: <strong style={{ color: 'var(--lime)' }}>{streak}</strong> · Score: <strong style={{ color: 'var(--cyan)' }}>{streak * 250}</strong> · Ties count</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 18 }}>
        <div className="panel" style={{ background: 'var(--bg)' }}>
          <div className="muted" style={{ fontSize: '0.84rem' }}>{a.label}</div>
          <div className="stat-value" style={{ marginTop: 6 }}>{a.value} {a.unit}</div>
        </div>
        <button
          type="button"
          className="panel"
          onClick={() => call('higher')}
          disabled={Boolean(finished) || Boolean(reveal)}
          style={{
            background: reveal ? (reveal.ok ? 'rgba(34, 197, 94, 0.14)' : 'rgba(248, 113, 113, 0.14)') : 'var(--bg)',
            borderColor: reveal ? (reveal.ok ? '#22C55E' : 'var(--danger)') : 'var(--border-strong)',
            color: 'var(--text)',
            cursor: finished ? 'default' : 'pointer'
          }}
        >
          <div className="muted" style={{ fontSize: '0.84rem' }}>{b.label}</div>
          <div className="stat-value" style={{ marginTop: 6, color: reveal ? (reveal.ok ? '#4ADE80' : 'var(--danger)') : 'var(--text)' }}>
            {reveal ? reveal.text : '???'}
          </div>
          {!finished && !reveal && (
            <div className="muted" style={{ fontSize: '0.72rem', marginTop: 6 }}>Tap card for Higher ↑ or choose below</div>
          )}
        </button>
      </div>
      {!finished && (
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={() => call('higher')} disabled={Boolean(reveal)}>Higher ↑</button>
          <button type="button" className="btn btn-secondary" onClick={() => call('lower')} disabled={Boolean(reveal)}>Lower ↓</button>
        </div>
      )}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.revealed}
          onRestart={() => {
            const first = Math.floor(Math.random() * STATS.length);
            const second = pickRandomIndex(first, STATS[first].category);
            setPair([first, second]);
            setStreak(0);
            setFinished(null);
          }}
        />
      )}
    </div>
  );
}
