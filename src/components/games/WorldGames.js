'use client';

import { useState, useEffect } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { fetchLiveDailyPuzzle, submitLiveDailyAttempt } from '@/lib/dailyClient';
import GameResultBanner from './GameResultBanner';

const FLAGS = [
  { name: 'India', stripes: ['#FF9933', '#FFFFFF', '#138808'], dir: 'h', options: ['India', 'Ireland', 'Italy', 'Hungary'] },
  { name: 'France', stripes: ['#0055A4', '#FFFFFF', '#EF4135'], dir: 'v', options: ['France', 'Netherlands', 'Belgium', 'Romania'] },
  { name: 'Germany', stripes: ['#000000', '#DD0000', '#FFCE00'], dir: 'h', options: ['Germany', 'Belgium', 'Spain', 'Austria'] },
  { name: 'Ireland', stripes: ['#169B62', '#FFFFFF', '#FF883E'], dir: 'v', options: ['Italy', 'Ireland', 'Nigeria', 'Mexico'] }
];

export function FlagGuessGame() {
  const [idx, setIdx] = useState(0);
  const [streak, setStreak] = useState(0);
  const [liveDaily, setLiveDaily] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [tries, setTries] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(null);
  const localItem = FLAGS[idx % FLAGS.length];

  const isLive = Boolean(liveDaily && idx === 0 && Array.isArray(liveDaily.puzzle?.public_payload?.stripes));
  const stripes = isLive ? liveDaily.puzzle.public_payload.stripes : localItem.stripes;
  const dir = isLive ? (liveDaily.puzzle.public_payload.dir || 'h') : localItem.dir;
  const options = isLive ? (liveDaily.puzzle.public_payload.options || []) : localItem.options;

  useEffect(() => {
    let mounted = true;
    fetchLiveDailyPuzzle('flag-guess').then((res) => {
      if (!mounted || !Array.isArray(res?.puzzle?.public_payload?.stripes)) return;
      setLiveDaily(res);
      if (res.session) {
        setSessionId(res.session.sessionId);
        setTries(res.session.attemptsUsed || 0);
        if (res.session.completed) setFinished({ won: res.session.won, score: res.session.score || 0, answer: res.session.answer });
      }
    });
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

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: '0.8rem' }}>
        <span className="badge badge-lime">{isLive ? `Live Daily · ${liveDaily.puzzleDate} IST` : 'Local Practice Mode'}</span>
        {!isLive && <span className="muted">Streak: <strong style={{ color: 'var(--lime)' }}>{streak}</strong></span>}
      </div>
      <div
        style={{
          width: 240,
          height: 150,
          margin: '0 auto 22px',
          borderRadius: 10,
          overflow: 'hidden',
          border: '1px solid var(--border-strong)',
          display: 'flex',
          flexDirection: dir === 'h' ? 'column' : 'row'
        }}
        role="img"
        aria-label="Flag clue"
      >
        {stripes.map((c, i) => (
          <div key={i} style={{ flex: 1, background: c }} />
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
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
          onRestart={() => { setIdx((i) => (isLive ? 1 : 0)); setStreak(0); setFeedback(''); setFinished(null); }}
        />
      )}
    </div>
  );
}

const COUNTRIES = [
  { name: 'Japan', clues: ['Region: East Asia', 'Capital: Tokyo', 'Known for Shinkansen bullet trains & Mount Fuji'] },
  { name: 'Brazil', clues: ['Region: South America', 'Capital: Brasília', 'Home to the largest share of the Amazon rainforest'] },
  { name: 'India', clues: ['Region: South Asia', 'Capital: New Delhi', 'World’s largest democracy with 28 states'] }
];

export function CountryGuessGame() {
  const [idx, setIdx] = useState(0);
  const localCountry = COUNTRIES[idx % COUNTRIES.length];
  const [liveDaily, setLiveDaily] = useState(null);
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
        if (res.session.completed) setFinished({ won: res.session.won, score: res.session.score || 0, answer: res.session.answer });
      }
    });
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

    if (g.toLowerCase() === localCountry.name.toLowerCase()) {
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

  return (
    <div className="panel game-stage">
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: '0.8rem' }}>
        <span className="badge badge-lime">{isLive ? `Live Daily · ${liveDaily.puzzleDate} IST` : 'Local Practice Mode'}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
        {clues.slice(0, revealed).map((c, i) => (
          <div key={i} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 14px' }}>
            <strong style={{ color: 'var(--lime)' }}>Clue {i + 1}:</strong> {c}
          </div>
        ))}
      </div>
      {!finished && (
        <form onSubmit={submit} style={{ display: 'flex', gap: 10 }}>
          <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type country name..." />
          <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Checking…' : 'Guess'}</button>
        </form>
      )}
      {feedback && <p style={{ color: 'var(--amber)', marginTop: 10 }}>{feedback}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          onRestart={() => { setIdx((i) => i + 1); setRevealed(1); setInput(''); setFeedback(''); setFinished(null); }}
        />
      )}
    </div>
  );
}

const STATS = [
  { label: 'India Population', value: 1428, unit: 'M' },
  { label: 'Japan Population', value: 123, unit: 'M' },
  { label: 'Brazil Population', value: 216, unit: 'M' },
  { label: 'United States Population', value: 335, unit: 'M' },
  { label: 'Australia Population', value: 27, unit: 'M' },
  { label: 'Indonesia Population', value: 277, unit: 'M' }
];

export function HigherOrLowerGame() {
  const [idx, setIdx] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(null);

  const a = STATS[idx % STATS.length];
  const b = STATS[(idx + 1) % STATS.length];

  function call(choice) {
    const ok = (choice === 'higher' && b.value >= a.value) || (choice === 'lower' && b.value <= a.value);
    if (ok) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setIdx((i) => i + 1);
    } else {
      const score = streak * 250;
      recordLocalGameResult({ slug: 'higher-or-lower', won: streak > 0, score });
      setFinished({ won: streak > 0, score, revealed: `${b.label}: ${b.value}${b.unit}` });
    }
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div className="muted" style={{ marginBottom: 14 }}>Streak: <strong style={{ color: 'var(--lime)' }}>{streak}</strong></div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 18 }}>
        <div className="stat-box">
          <div className="stat-label">{a.label}</div>
          <div className="stat-value">{a.value}{a.unit}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">{b.label}</div>
          <div className="stat-value">{finished ? `${b.value}${b.unit}` : '???'}</div>
        </div>
      </div>
      {!finished && (
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={() => call('higher')}>Higher ▲</button>
          <button type="button" className="btn btn-secondary" onClick={() => call('lower')}>Lower ▼</button>
        </div>
      )}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.revealed}
          onRestart={() => { setIdx(0); setStreak(0); setFinished(null); }}
        />
      )}
    </div>
  );
}
