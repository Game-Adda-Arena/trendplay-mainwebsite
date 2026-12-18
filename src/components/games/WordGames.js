'use client';

import { useState, useMemo, useEffect } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { getIstDateString } from '@/lib/games';
import { fetchLiveDailyPuzzle, submitLiveDailyAttempt } from '@/lib/dailyClient';
import GameResultBanner from './GameResultBanner';

const SHABD_WORDS = [
  'ARENA', 'CROWN', 'BLAST', 'DRIFT', 'FLAME', 'GHOST', 'JOKER', 'KARMA',
  'MANGO', 'NEXUS', 'PULSE', 'RALLY', 'SABER', 'TEMPO', 'VALOR', 'CHILL'
];

function dailyPick(list, offset = 0) {
  const istStr = getIstDateString();
  const [y, m, d] = istStr.split('-').map(Number);
  const dayIndex = Math.floor(Date.UTC(y, m - 1, d) / 86400000) + offset;
  return list[Math.abs(dayIndex) % list.length];
}

function scoreWord(guess, target) {
  const marks = Array(target.length).fill('absent');
  const counts = {};
  for (let i = 0; i < target.length; i++) {
    if (guess[i] === target[i]) marks[i] = 'correct';
    else counts[target[i]] = (counts[target[i]] || 0) + 1;
  }
  for (let i = 0; i < target.length; i++) {
    if (marks[i] === 'correct') continue;
    if (counts[guess[i]] > 0) {
      marks[i] = 'present';
      counts[guess[i]]--;
    }
  }
  return marks;
}

export function ShabdGuessGame() {
  const [roundOffset, setRoundOffset] = useState(0);
  const target = useMemo(() => dailyPick(SHABD_WORDS, roundOffset), [roundOffset]);
  const [liveDaily, setLiveDaily] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [guesses, setGuesses] = useState([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [finished, setFinished] = useState(null);

  useEffect(() => {
    let mounted = true;
    fetchLiveDailyPuzzle('shabd-guess').then((res) => {
      if (!mounted || !res?.puzzle) return;
      setLiveDaily(res);
      if (res.session) {
        setSessionId(res.session.sessionId);
        const restored = (res.session.attempts || []).map((a) => ({
          word: String(a.submission_payload?.guess || '').toUpperCase(),
          marks: a.evaluation_payload?.marks || []
        }));
        setGuesses(restored);
        if (res.session.completed) {
          setFinished({ won: res.session.won, score: res.session.score || 0, answer: res.session.answer });
        }
      }
    });
    return () => { mounted = false; };
  }, []);

  async function submit(e) {
    e.preventDefault();
    const g = input.trim().toUpperCase();
    if (!/^[A-Z]{5}$/.test(g)) {
      setError('Enter exactly 5 letters (A–Z).');
      return;
    }
    setError('');

    if (liveDaily && roundOffset === 0) {
      setSubmitting(true);
      try {
        const res = await submitLiveDailyAttempt('shabd-guess', g, sessionId);
        setSessionId(res.sessionId);
        const next = [...guesses, { word: g, marks: res.evaluation.marks }];
        setGuesses(next);
        setInput('');
        if (res.completed) {
          recordLocalGameResult({ slug: 'shabd-guess', won: res.won, score: res.score || 0 });
          setFinished({ won: res.won, score: res.score || 0, answer: res.answer });
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const marks = scoreWord(g, target);
    const next = [...guesses, { word: g, marks }];
    setGuesses(next);
    setInput('');
    const won = g === target;
    if (won || next.length >= 6) {
      const score = won ? (7 - next.length) * 200 : 0;
      recordLocalGameResult({ slug: 'shabd-guess', won, score });
      setFinished({ won, score, answer: target });
    }
  }

  function reset() {
    setRoundOffset((v) => v + 1);
    setGuesses([]);
    setInput('');
    setError('');
    setFinished(null);
  }

  return (
    <div className="panel game-stage">
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: '0.8rem' }}>
        <span className="badge badge-lime">
          {liveDaily && roundOffset === 0 ? `Live Daily · ${liveDaily.puzzleDate} IST` : 'Local Practice Mode'}
        </span>
        {liveDaily?.puzzle?.public_payload?.hint && roundOffset === 0 && (
          <span className="muted">Hint: {liveDaily.puzzle.public_payload.hint}</span>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
        {Array.from({ length: 6 }).map((_, r) => {
          const entry = guesses[r];
          return (
            <div key={r} className="tile-row">
              {Array.from({ length: 5 }).map((__, c) => (
                <div key={c} className={`tile ${entry ? `tile-${entry.marks[c]}` : ''}`}>
                  {entry ? entry.word[c] : ''}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {!finished && (
        <form onSubmit={submit} style={{ display: 'flex', gap: 10 }}>
          <input
            className="input"
            maxLength={5}
            value={input}
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            placeholder="TYPE 5-LETTER WORD"
            aria-label="5 letter word guess"
          />
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Checking…' : 'Submit'}
          </button>
        </form>
      )}
      {error && <p style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer || target}
          shareText={`GAMEADDA ARENA · Shabd Guess\n${guesses.map((g) => g.marks.map((m) => (m === 'correct' ? '🟩' : m === 'present' ? '🟨' : '⬛')).join('')).join('\n')}\nScore: ${finished.score}`}
          onRestart={reset}
        />
      )}
    </div>
  );
}

const CONNECTION_SETS = [
  [
    { name: 'Mumbai Street Food', color: '#C5F36A', items: ['VADA', 'CHAAT', 'PAV', 'BHEL'] },
    { name: 'Card Suits', color: '#7CF7C4', items: ['HEART', 'SPADE', 'CLUB', 'DIAMOND'] },
    { name: 'Chess Pieces', color: '#60A5FA', items: ['ROOK', 'BISHOP', 'KNIGHT', 'PAWN'] },
    { name: 'Cinema Formats', color: '#F5D042', items: ['IMAX', 'DOLBY', '4DX', '35MM'] }
  ],
  [
    { name: 'Cricket Terms', color: '#C5F36A', items: ['YORKER', 'GOOGLY', 'DUCK', 'BOUNDARY'] },
    { name: 'Planets', color: '#7CF7C4', items: ['MARS', 'VENUS', 'SATURN', 'JUPITER'] },
    { name: 'Coffee Drinks', color: '#60A5FA', items: ['LATTE', 'MOCHA', 'ESPRESSO', 'AMERICANO'] },
    { name: 'File Extensions', color: '#F5D042', items: ['WEBP', 'JSON', 'SQL', 'HTML'] }
  ]
];

export function ConnectionsGame() {
  const [setIdx, setSetIdx] = useState(0);
  const groups = CONNECTION_SETS[setIdx % CONNECTION_SETS.length];
  const initialTiles = useMemo(() => {
    const all = groups.flatMap((g) => g.items.map((word) => ({ word, group: g.name })));
    return all.sort((a, b) => a.word.localeCompare(b.word));
  }, [groups]);

  const [solved, setSolved] = useState([]);
  const [selected, setSelected] = useState([]);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(null);

  const remaining = initialTiles.filter((t) => !solved.some((s) => s.name === t.group));

  function toggleTile(word) {
    if (finished) return;
    setSelected((prev) =>
      prev.includes(word) ? prev.filter((w) => w !== word) : prev.length < 4 ? [...prev, word] : prev
    );
  }

  function submitGroup() {
    if (selected.length !== 4) return;
    const match = groups.find((g) => selected.every((w) => g.items.includes(w)));
    if (match) {
      const nextSolved = [...solved, match];
      setSolved(nextSolved);
      setSelected([]);
      setFeedback(`Locked in: ${match.name}`);
      if (nextSolved.length === 4) {
        const score = 1000 - mistakes * 150;
        recordLocalGameResult({ slug: 'connections', won: true, score });
        setFinished({ won: true, score });
      }
    } else {
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      setSelected([]);
      setFeedback('Not quite — try another 4-tile link.');
      if (nextMistakes >= 4) {
        recordLocalGameResult({ slug: 'connections', won: false, score: solved.length * 150 });
        setFinished({ won: false, score: solved.length * 150 });
      }
    }
  }

  function reset() {
    setSetIdx((i) => i + 1);
    setSolved([]);
    setSelected([]);
    setMistakes(0);
    setFeedback('');
    setFinished(null);
  }

  return (
    <div className="panel game-stage">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
        {solved.map((g) => (
          <div key={g.name} style={{ background: g.color, color: '#080909', borderRadius: 10, padding: '12px 16px', textAlign: 'center', fontWeight: 700 }}>
            <div>{g.name}</div>
            <div style={{ fontSize: '0.84rem', opacity: 0.85 }}>{g.items.join(' · ')}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8, marginBottom: 16 }}>
        {remaining.map((tile) => {
          const active = selected.includes(tile.word);
          return (
            <button
              key={tile.word}
              type="button"
              onClick={() => toggleTile(tile.word)}
              style={{
                minHeight: 54,
                borderRadius: 10,
                border: active ? '2px solid var(--lime)' : '1px solid var(--border-strong)',
                background: active ? 'var(--lime-dim)' : 'var(--bg)',
                color: active ? 'var(--lime)' : 'var(--text)',
                fontWeight: 700,
                fontSize: '0.82rem',
                padding: '6px'
              }}
            >
              {tile.word}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div className="muted" style={{ fontSize: '0.9rem' }}>Mistakes remaining: <strong style={{ color: 'var(--lime)' }}>{4 - mistakes}</strong></div>
        {!finished && (
          <button type="button" className="btn btn-primary btn-sm" onClick={submitGroup} disabled={selected.length !== 4}>
            Submit Group ({selected.length}/4)
          </button>
        )}
      </div>
      {feedback && <p style={{ marginTop: 10, fontSize: '0.9rem', color: 'var(--muted)' }}>{feedback}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          shareText={`GAMEADDA ARENA · Connections · ${solved.length}/4 Groups · Score ${finished.score}`}
          onRestart={reset}
        />
      )}
    </div>
  );
}

const LADDERS = [
  { start: 'COLD', target: 'WARM', par: 4, hint: 'Try changing one letter at a time (e.g., CORD → CARD → WARD → WARM).' },
  { start: 'HEAD', target: 'TAIL', par: 5, hint: 'Example path: HEAL → TEAL → TELL → TALL → TAIL.' },
  { start: 'GAME', target: 'PLAY', par: 6, hint: 'Bridge G-A-M-E into P-L-A-Y one letter per step.' }
];

function diffCount(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d;
}

export function WordLadderGame() {
  const [idx, setIdx] = useState(0);
  const ladder = LADDERS[idx % LADDERS.length];
  const [steps, setSteps] = useState([ladder.start]);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [finished, setFinished] = useState(null);

  function addStep(e) {
    e.preventDefault();
    const w = input.trim().toUpperCase();
    const prev = steps[steps.length - 1];
    if (w.length !== ladder.start.length || !/^[A-Z]+$/.test(w)) {
      setError(`Enter a ${ladder.start.length}-letter word.`);
      return;
    }
    if (diffCount(prev, w) !== 1) {
      setError(`Change exactly ONE letter from ${prev}.`);
      return;
    }
    setError('');
    const next = [...steps, w];
    setSteps(next);
    setInput('');
    if (w === ladder.target) {
      const moves = next.length - 1;
      const score = Math.max(300, 1200 - Math.max(0, moves - ladder.par) * 120);
      recordLocalGameResult({ slug: 'word-ladder', won: true, score });
      setFinished({ won: true, score, moves });
    } else if (next.length - 1 >= 12) {
      recordLocalGameResult({ slug: 'word-ladder', won: false, score: 0 });
      setFinished({ won: false, score: 0, moves: 12 });
    }
  }

  function reset() {
    const nextIdx = (idx + 1) % LADDERS.length;
    setIdx(nextIdx);
    setSteps([LADDERS[nextIdx].start]);
    setInput('');
    setError('');
    setFinished(null);
  }

  return (
    <div className="panel game-stage">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div><span className="muted">START</span> <strong style={{ fontSize: '1.3rem', marginLeft: 8 }}>{ladder.start}</strong></div>
        <div style={{ color: 'var(--lime)', fontSize: '0.85rem', fontWeight: 700 }}>PAR {ladder.par}</div>
        <div><span className="muted">TARGET</span> <strong style={{ fontSize: '1.3rem', marginLeft: 8, color: 'var(--lime)' }}>{ladder.target}</strong></div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        {steps.map((s, i) => (
          <span key={i} className="badge" style={{ fontSize: '0.92rem', padding: '8px 12px', color: s === ladder.target ? '#080909' : 'var(--text)', background: s === ladder.target ? 'var(--lime)' : 'var(--bg)', border: '1px solid var(--border-strong)' }}>
            {s}
          </span>
        ))}
      </div>

      {!finished && (
        <form onSubmit={addStep} style={{ display: 'flex', gap: 10 }}>
          <input className="input" maxLength={ladder.start.length} value={input} onChange={(e) => setInput(e.target.value.toUpperCase())} placeholder={`Next word from ${steps[steps.length - 1]}`} />
          <button type="submit" className="btn btn-primary">Step</button>
        </form>
      )}
      {error && <p style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      <p className="muted" style={{ fontSize: '0.85rem', marginTop: 12 }}>Hint: {ladder.hint}</p>
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          shareText={`GAMEADDA ARENA · Word Ladder ${ladder.start}→${ladder.target} in ${finished.moves} steps`}
          onRestart={reset}
        />
      )}
    </div>
  );
}
