'use client';

import { useState, useMemo, useEffect } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { getIstDateString } from '@/lib/games';
import { fetchLiveDailyPuzzle, submitLiveDailyAttempt, saveGuestDailyState } from '@/lib/dailyClient';
import { isValidLadderWord, findNextLadderStep } from '@/lib/wordDictionary';
import { SHABD_MAX_ATTEMPTS, SHABD_WORD_LIST, isValidFiveLetterWord } from '@/lib/fiveLetterDictionary';
import { checkWordWithBackendFallback, fetchWordDefinition, fetchDailyHint } from '@/lib/wordFallbackClient';
import GameResultBanner from './GameResultBanner';
import HintTokenButton from './HintTokenButton';
import {
  generateShabdPractice,
  generateWordLadderPractice,
  getRecentPracticeKeys,
  pushRecentPracticeKey
} from '@/lib/practiceGenerators';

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
  const [roundOffset, setRoundOffset] = useState(() => 1 + Math.floor(Math.random() * 500));
  const [randomWord, setRandomWord] = useState(null);
  const target = useMemo(
    () => randomWord || dailyPick(SHABD_WORD_LIST, roundOffset),
    [randomWord, roundOffset]
  );
  const [liveDaily, setLiveDaily] = useState(null);
  const [dailyReady, setDailyReady] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [guesses, setGuesses] = useState([]);
  const [input, setInput] = useState('');
  const [shake, setShake] = useState(false);
  const [error, setError] = useState('');
  const [finished, setFinished] = useState(null);
  const [undoUsed, setUndoUsed] = useState(false);

  const keyColors = useMemo(() => {
    const rank = { absent: 1, present: 2, correct: 3 };
    const map = {};
    for (const g of guesses) {
      for (let i = 0; i < g.word.length; i++) {
        const ch = g.word[i];
        const m = g.marks[i];
        if (!map[ch] || rank[m] > rank[map[ch]]) map[ch] = m;
      }
    }
    return map;
  }, [guesses]);

  function triggerShake(msg) {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 380);
  }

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
          setFinished({ won: res.session.won, score: res.session.score || 0, answer: res.session.answer, restored: true });
        }
      } else if (res.guestSaved) {
        setGuesses(res.guestSaved.guesses || []);
        if (res.guestSaved.finished) setFinished({ ...res.guestSaved.finished, restored: true });
      }
    }).finally(() => { if (mounted) setDailyReady(true); });
    return () => { mounted = false; };
  }, []);

  async function submit(e) {
    if (e?.preventDefault) e.preventDefault();
    if (finished || submitting) return;
    const g = input.trim().toUpperCase();
    if (!/^[A-Z]{5}$/.test(g)) {
      triggerShake('Enter exactly 5 letters.');
      return;
    }
    if (!isValidFiveLetterWord(g)) {
      const apiValid = await checkWordWithBackendFallback(g);
      if (!apiValid) {
        triggerShake('Not in word list.');
        return;
      }
    }
    setError('');

    if (liveDaily && roundOffset === 0 && !randomWord) {
      setSubmitting(true);
      try {
        const res = await submitLiveDailyAttempt('shabd-guess', g, sessionId, { guestAttemptsUsed: guesses.length });
        setSessionId(res.sessionId);
        const next = [...guesses, { word: g, marks: res.evaluation.marks }];
        setGuesses(next);
        setInput('');
        const nextFin = res.completed ? { won: res.won, score: res.score || 0, answer: res.answer } : null;
        if (!res.sessionId) {
          saveGuestDailyState('shabd-guess', liveDaily.puzzleDate, { guesses: next, finished: nextFin });
        }
        if (nextFin) {
          recordLocalGameResult({ slug: 'shabd-guess', won: res.won, score: res.score || 0 });
          setFinished(nextFin);
        }
      } catch (err) {
        triggerShake(err.message);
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
    if (won || next.length >= SHABD_MAX_ATTEMPTS) {
      const score = won ? (SHABD_MAX_ATTEMPTS + 1 - next.length) * 200 : 0;
      recordLocalGameResult({ slug: 'shabd-guess', won, score });
      setFinished({ won, score, answer: target });
    }
  }

  useEffect(() => {
    if (finished) return undefined;
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'Backspace') {
        e.preventDefault();
      }
      if (e.key === 'Backspace') {
        setInput((prev) => prev.slice(0, -1));
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        setInput((prev) => (prev.length < 5 ? prev + e.key.toUpperCase() : prev));
      } else if (e.key === 'Enter' && input.length === 5 && !submitting) {
        e.preventDefault();
        submit(e);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function reset() {
    const pick = generateShabdPractice({ exclude: getRecentPracticeKeys('shabd-guess') });
    pushRecentPracticeKey('shabd-guess', pick);
    setRoundOffset((v) => v + 1);
    setRandomWord(pick);
    setGuesses([]);
    setInput('');
    setError('');
    setFinished(null);
    setUndoUsed(false);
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12, fontSize: '0.8rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge badge-lime">
            {liveDaily && roundOffset === 0 && !randomWord ? 'Daily Challenge (Saved)' : 'Practice Mode (Fresh)'}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.75rem' }}
            onClick={reset}
          >
            {liveDaily && roundOffset === 0 && !randomWord ? 'Practice Fresh Word' : 'New Practice Word'}
          </button>
        </div>
        {liveDaily?.puzzle?.public_payload?.hint && roundOffset === 0 && !randomWord && !/^Starts with "/i.test(liveDaily.puzzle.public_payload.hint) && (
          <span className="muted">Hint: {liveDaily.puzzle.public_payload.hint}</span>
        )}
      </div>
      <HintTokenButton
        slug="shabd-guess"
        resetKey={`${roundOffset}:${randomWord || ''}`}
        disabled={Boolean(finished)}
        getClue={async (step = 1) => {
          const isPractice = !liveDaily || Boolean(randomWord) || roundOffset > 0;
          if (!isPractice) {
            const serverClue = await fetchDailyHint('shabd-guess', step, guesses.map((g) => g.word));
            if (serverClue) return serverClue;
          }
          const ans = String(target || '').toUpperCase();
          if (step === 1 && ans) {
            const def = await fetchWordDefinition(ans);
            const vowels = ans.split('').filter((c) => 'AEIOU'.includes(c)).length;
            const hasRepeat = new Set(ans.split('')).size < ans.length;
            return def
              ? `${def} (${vowels} vowel${vowels === 1 ? '' : 's'})`
              : `${vowels} vowel${vowels === 1 ? '' : 's'}, ${hasRepeat ? 'has repeated letters' : 'all 5 letters are unique'}`;
          }
          if (ans) {
            const greenIndices = new Set();
            const foundChars = new Set();
            for (const g of guesses) {
              (g.marks || []).forEach((m, idx) => {
                if (m === 'correct') {
                  greenIndices.add(idx);
                  foundChars.add(g.word[idx]);
                } else if (m === 'present') {
                  foundChars.add(g.word[idx]);
                }
              });
            }
            if (step === 2) {
              const missing = ans.split('').find((ch) => !foundChars.has(ch));
              return missing ? `Try using letter "${missing}" in your next guess` : `You already have all the letters — focus on positions!`;
            }
            const missingIdx = [0, 1, 2, 3, 4].find((i) => !greenIndices.has(i));
            if (missingIdx !== undefined) {
              return `Letter "${ans[missingIdx]}" is in position ${missingIdx + 1}`;
            }
          }
          return `${new Set(guesses.flatMap((g) => g.word.split(''))).size} letters tested so far`;
        }}
      />
      {(!liveDaily || Boolean(randomWord) || roundOffset > 0) && guesses.length > 0 && !finished && !undoUsed && (
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ minHeight: 32, fontSize: '0.75rem' }}
            onClick={() => {
              const last = guesses[guesses.length - 1];
              setGuesses((prev) => prev.slice(0, -1));
              setInput(last?.word || '');
              setUndoUsed(true);
            }}
          >
            ↩ Undo Last Word (1x)
          </button>
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
        {Array.from({ length: SHABD_MAX_ATTEMPTS }).map((_, r) => {
          const entry = guesses[r];
          const isCurrent = !finished && r === guesses.length;
          return (
            <div key={r} className={`tile-row ${isCurrent && shake ? 'tile-row-shake' : ''}`}>
              {Array.from({ length: 5 }).map((__, c) => (
                <div
                  key={c}
                  className={`tile ${entry ? `tile-${entry.marks[c]}` : ''}`}
                  style={isCurrent && input[c] ? { borderColor: 'var(--cyan)' } : undefined}
                >
                  {entry ? entry.word[c] : isCurrent ? (input[c] || '') : ''}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {!finished && (
        <div className="qwerty-board">
          {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row, rowIdx) => (
            <div key={row} className="qwerty-row">
              {rowIdx === 2 && (
                <button
                  type="button"
                  className="qwerty-key qwerty-key-wide"
                  onClick={() => submit()}
                  disabled={submitting}
                >
                  ENTER
                </button>
              )}
              {row.split('').map((ch) => {
                const state = keyColors[ch];
                const isAbsent = state === 'absent';
                return (
                  <button
                    key={ch}
                    type="button"
                    disabled={isAbsent}
                    className={`qwerty-key ${state ? `qwerty-key-${state}` : ''}`}
                    style={isAbsent ? { opacity: 0.14, color: 'transparent', cursor: 'default' } : undefined}
                    onClick={() => !isAbsent && setInput((prev) => (prev.length < 5 ? prev + ch : prev))}
                  >
                    {isAbsent ? '·' : ch}
                  </button>
                );
              })}
              {rowIdx === 2 && (
                <button
                  type="button"
                  className="qwerty-key qwerty-key-wide"
                  onClick={() => setInput((prev) => prev.slice(0, -1))}
                  aria-label="Backspace"
                >
                  ⌫
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {error && <p style={{ color: 'var(--danger)', marginTop: 10, textAlign: 'center', fontWeight: 600 }}>{error}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer || target}
          initialModalOpen={!finished.restored}
          shareText={`TRENDPLAY · Shabd Guess ${finished.won ? `${guesses.length}/${SHABD_MAX_ATTEMPTS}` : `X/${SHABD_MAX_ATTEMPTS}`}\n${guesses.map((g) => g.marks.map((m) => (m === 'correct' ? '🟩' : m === 'present' ? '🟨' : '⬛')).join('')).join('\n')}\nScore: ${finished.score}`}
          restartLabel="New word"
          onRestart={reset}
        />
      )}
    </div>
  );
}

const CONNECTION_SETS = [
  [
    { name: 'Mumbai Street Food', color: '#FF2EA6', items: ['VADA', 'CHAAT', 'PAV', 'BHEL'] },
    { name: 'Card Suits', color: '#7CF7C4', items: ['HEART', 'SPADE', 'CLUB', 'DIAMOND'] },
    { name: 'Chess Pieces', color: '#60A5FA', items: ['ROOK', 'BISHOP', 'KNIGHT', 'PAWN'] },
    { name: 'Cinema Formats', color: '#F5D042', items: ['IMAX', 'DOLBY', '4DX', '35MM'] }
  ],
  [
    { name: 'Cricket Terms', color: '#FF2EA6', items: ['YORKER', 'GOOGLY', 'DUCK', 'BOUNDARY'] },
    { name: 'Planets', color: '#7CF7C4', items: ['MARS', 'VENUS', 'SATURN', 'JUPITER'] },
    { name: 'Coffee Drinks', color: '#60A5FA', items: ['LATTE', 'MOCHA', 'ESPRESSO', 'AMERICANO'] },
    { name: 'File Extensions', color: '#F5D042', items: ['WEBP', 'JSON', 'SQL', 'HTML'] }
  ],
  [
    { name: 'IPL Teams', color: '#FF2EA6', items: ['CSK', 'RCB', 'KKR', 'MI'] },
    { name: 'Indian Spices', color: '#7CF7C4', items: ['JEERA', 'HALDI', 'ELAICHI', 'AJWAIN'] },
    { name: 'Social Apps', color: '#60A5FA', items: ['REELS', 'SHORTS', 'SNAP', 'STATUS'] },
    { name: 'Currencies', color: '#F5D042', items: ['RUPEE', 'DOLLAR', 'EURO', 'YEN'] }
  ],
  [
    { name: 'Bollywood Eras', color: '#FF2EA6', items: ['DDLJ', 'SHOLAY', 'LAGAAN', 'DANGAL'] },
    { name: 'Keyboard Keys', color: '#7CF7C4', items: ['SHIFT', 'ENTER', 'SPACE', 'ESCAPE'] },
    { name: 'Indian Sweets', color: '#60A5FA', items: ['JALEBI', 'BARFI', 'LADOO', 'KHEER'] },
    { name: 'Olympic Sports', color: '#F5D042', items: ['ARCHERY', 'BOXING', 'ROWING', 'FENCING'] }
  ],
  [
    { name: 'Hill Stations', color: '#FF2EA6', items: ['SHIMLA', 'MANALI', 'OOTY', 'DARJEELING'] },
    { name: 'Web Browsers', color: '#7CF7C4', items: ['CHROME', 'SAFARI', 'FIREFOX', 'EDGE'] },
    { name: 'Musical Instruments', color: '#60A5FA', items: ['SITAR', 'TABLA', 'FLUTE', 'GUITAR'] },
    { name: 'Weather Types', color: '#F5D042', items: ['MONSOON', 'CYCLONE', 'DRIZZLE', 'FOG'] }
  ],
  [
    { name: 'Chai Accompaniments', color: '#FF2EA6', items: ['SAMOSA', 'PAKORA', 'RUSK', 'KACHORI'] },
    { name: 'Gemstones', color: '#7CF7C4', items: ['RUBY', 'EMERALD', 'TOPAZ', 'PEARL'] },
    { name: 'Programming Languages', color: '#60A5FA', items: ['PYTHON', 'JAVA', 'RUST', 'SWIFT'] },
    { name: 'Greek Letters', color: '#F5D042', items: ['ALPHA', 'BETA', 'GAMMA', 'OMEGA'] }
  ],
  [
    { name: 'Indian Rivers', color: '#FF2EA6', items: ['GANGA', 'YAMUNA', 'KAVERI', 'NARMADA'] },
    { name: 'Board Games', color: '#7CF7C4', items: ['LUDO', 'CARROM', 'CHESS', 'JACKAROO'] },
    { name: 'Citrus Fruits', color: '#60A5FA', items: ['LEMON', 'ORANGE', 'LIME', 'POMELO'] },
    { name: 'Camera Shots', color: '#F5D042', items: ['CLOSEUP', 'PAN', 'ZOOM', 'TILT'] }
  ],
  [
    { name: 'Desi Breakfast', color: '#FF2EA6', items: ['POHA', 'UPMA', 'IDLI', 'PARATHA'] },
    { name: 'Cloud Providers', color: '#7CF7C4', items: ['AWS', 'AZURE', 'GCP', 'VERCEL'] },
    { name: 'Ocean Giants', color: '#60A5FA', items: ['WHALE', 'SHARK', 'ORCA', 'DOLPHIN'] },
    { name: 'Time Units', color: '#F5D042', items: ['SECOND', 'MINUTE', 'DECADE', 'CENTURY'] }
  ],
  [
    { name: 'Cricket Legends', color: '#FF2EA6', items: ['SACHIN', 'DHONI', 'KOHLI', 'ROHIT'] },
    { name: 'Car Brands', color: '#7CF7C4', items: ['TATA', 'MAHINDRA', 'HONDA', 'TOYOTA'] },
    { name: 'Dance Styles', color: '#60A5FA', items: ['KATHAK', 'BHANGRA', 'GARBA', 'SALSA'] },
    { name: 'Shapes', color: '#F5D042', items: ['SQUARE', 'CIRCLE', 'HEXAGON', 'PRISM'] }
  ],
  [
    { name: 'Indian Festivals', color: '#FF2EA6', items: ['DIWALI', 'HOLI', 'ONAM', 'PONGAL'] },
    { name: 'Metals', color: '#7CF7C4', items: ['GOLD', 'SILVER', 'COPPER', 'BRASS'] },
    { name: 'Pizza Toppings', color: '#60A5FA', items: ['PANEER', 'OLIVE', 'ONION', 'JALAPENO'] },
    { name: 'AI Terms', color: '#F5D042', items: ['PROMPT', 'TOKEN', 'MODEL', 'VECTOR'] }
  ]
];

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function ConnectionsGame() {
  const [setIdx, setSetIdx] = useState(() => Math.floor(Math.random() * CONNECTION_SETS.length));
  const [shuffleTick, setShuffleTick] = useState(0);
  const groups = CONNECTION_SETS[setIdx % CONNECTION_SETS.length];
  const [liveDaily, setLiveDaily] = useState(null);
  const [dailyReady, setDailyReady] = useState(false);
  const [wrongFlash, setWrongFlash] = useState([]);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const initialTiles = useMemo(() => {
    if (liveDaily && setIdx === 0 && Array.isArray(liveDaily.puzzle?.public_payload?.tiles)) {
      return shuffleArray(
        liveDaily.puzzle.public_payload.tiles.map((word) => ({ word: String(word).toUpperCase(), group: null }))
      );
    }
    const all = groups.flatMap((g) => g.items.map((word) => ({ word, group: g.name })));
    return shuffleArray(all);
  }, [groups, liveDaily, setIdx, shuffleTick]);

  const [solved, setSolved] = useState([]);
  const [selected, setSelected] = useState([]);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(null);

  useEffect(() => {
    let mounted = true;
    fetchLiveDailyPuzzle('connections').then((res) => {
      if (!mounted || !res?.puzzle) return;
      setLiveDaily(res);
      if (res.session) {
        setSessionId(res.session.sessionId);
        const solvedFromSession = [];
        let misses = 0;
        for (const a of res.session.attempts || []) {
          if (a.is_correct && a.evaluation_payload?.groupName) {
            solvedFromSession.push({
              name: a.evaluation_payload.groupName,
              color: a.evaluation_payload.color || '#FF2EA6',
              items: a.evaluation_payload.items || []
            });
          } else {
            misses += 1;
          }
        }
        setSolved(solvedFromSession);
        setMistakes(misses);
        if (res.session.completed) {
          setFinished({ won: res.session.won, score: res.session.score || 0, restored: true });
        }
      }
    }).finally(() => { if (mounted) setDailyReady(true); });
    return () => { mounted = false; };
  }, []);

  const solvedWords = new Set(solved.flatMap((s) => s.items));
  const remaining = initialTiles.filter((t) => !solvedWords.has(t.word));

  function toggleTile(word) {
    if (finished || submitting) return;
    setSelected((prev) =>
      prev.includes(word) ? prev.filter((w) => w !== word) : prev.length < 4 ? [...prev, word] : prev
    );
  }

  async function submitGroup() {
    if (selected.length !== 4) return;
    if (liveDaily && setIdx === 0) {
      setSubmitting(true);
      try {
        const res = await submitLiveDailyAttempt('connections', selected, sessionId, { guestAttemptsUsed: mistakes, guestSolvedGroups: solved.length });
        setSessionId(res.sessionId);
        if (res.evaluation?.isCorrect) {
          setSolved((prev) => [...prev, { name: res.evaluation.groupName, color: res.evaluation.color || '#FF2EA6', items: res.evaluation.items }]);
          setFeedback(`Locked in: ${res.evaluation.groupName}`);
        } else {
          setMistakes((m) => m + 1);
          setFeedback(res.evaluation?.oneAway ? 'One away — so close!' : 'Not quite — try another 4-tile link.');
        }
        setSelected([]);
        if (res.completed) {
          recordLocalGameResult({ slug: 'connections', won: res.won, score: res.score || 0, meta: { analyticsSlug: 'word-groups' } });
          setFinished({ won: res.won, score: res.score || 0 });
        }
      } catch (err) {
        setFeedback(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const match = groups.find((g) => selected.every((w) => g.items.includes(w)));
    if (match) {
      const nextSolved = [...solved, match];
      setSolved(nextSolved);
      setSelected([]);
      setFeedback(`Locked in: ${match.name}`);
      if (nextSolved.length === 4) {
        const score = 1000 - mistakes * 150;
        recordLocalGameResult({ slug: 'connections', won: true, score, meta: { analyticsSlug: 'word-groups' } });
        setFinished({ won: true, score });
      }
    } else {
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      setWrongFlash([...selected]);
      setTimeout(() => setWrongFlash([]), 700);
      setSelected([]);
      setFeedback('Not quite — try another 4-tile link.');
      if (nextMistakes >= 4) {
        recordLocalGameResult({ slug: 'connections', won: false, score: solved.length * 150, meta: { analyticsSlug: 'word-groups' } });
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge badge-lime">
            {liveDaily && setIdx === 0 ? 'Daily Challenge' : 'Local Practice Mode'}
          </span>
          <button type="button" className="btn btn-secondary btn-sm" style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.75rem' }} onClick={reset}>
            {liveDaily && setIdx === 0 ? 'Practice Fresh' : 'New Set'}
          </button>
        </div>
      </div>
      <HintTokenButton
        slug="word-groups"
        resetKey={setIdx}
        disabled={Boolean(finished)}
        getClue={(step = 1) => {
          const unsolved = groups.filter((g) => !solved.some((s) => s.name === g.name));
          const pickGroup = unsolved[0];
          if (!pickGroup) return 'All groups solved!';
          if (step === 1) return `Look for 2 linked words: ${pickGroup.items[0]} & ${pickGroup.items[1]}`;
          if (step === 2) return `Category clue: "${pickGroup.name || 'Hidden theme'}"`;
          return `3 words in one group: ${pickGroup.items.slice(0, 3).join(', ')}`;
        }}
      />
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
          const isWrong = wrongFlash.includes(tile.word);
          return (
            <button
              key={tile.word}
              type="button"
              onClick={() => toggleTile(tile.word)}
              style={{
                minHeight: 54,
                borderRadius: 10,
                border: isWrong ? '2px solid #FB7185' : active ? '2px solid var(--lime)' : '1px solid var(--border-strong)',
                background: isWrong ? 'rgba(251, 113, 133, 0.2)' : active ? 'var(--lime-dim)' : 'var(--bg)',
                color: isWrong ? '#FB7185' : active ? 'var(--lime)' : 'var(--text)',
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
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShuffleTick((t) => t + 1)}>
              Shuffle
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={submitGroup} disabled={selected.length !== 4}>
              Submit Group ({selected.length}/4)
            </button>
          </div>
        )}
      </div>
      {feedback && <p style={{ marginTop: 10, fontSize: '0.9rem', color: 'var(--muted)' }}>{feedback}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          initialModalOpen={!finished.restored}
          shareText={`TRENDPLAY · Connections · ${solved.length}/4 Groups · Score ${finished.score}`}
          onRestart={reset}
        />
      )}
    </div>
  );
}

const LADDERS = [
  { start: 'COLD', target: 'WARM', par: 4, hint: 'First step: change one letter to make a rope or string.' },
  { start: 'HEAD', target: 'TAIL', par: 5, hint: 'First step: change one letter to get a word meaning to mend.' },
  { start: 'DARK', target: 'DAWN', par: 2, hint: 'First step: swap one letter near the end for a mild expletive.' },
  { start: 'LOVE', target: 'HATE', par: 4, hint: 'First step: change one letter to make a small coastal bay.' },
  { start: 'FIRE', target: 'WOOD', par: 5, hint: 'First step: change one letter to get a word meaning front or ahead.' },
  { start: 'LEAD', target: 'GOLD', par: 4, hint: 'First step: change one letter to get a word meaning cargo or weight.' },
  { start: 'PLAY', target: 'GAME', par: 5, hint: 'First step: change one letter to get a word meaning a scheme or schedule.' },
  { start: 'WORK', target: 'PLAY', par: 6, hint: 'First step: change one letter to get a single unit of language.' },
  { start: 'MIND', target: 'BODY', par: 5, hint: 'First step: change one letter to get a word meaning to tie together.' },
  { start: 'FAST', target: 'SLOW', par: 5, hint: 'First step: change one letter to get the opposite of first.' },
  { start: 'HARD', target: 'EASY', par: 5, hint: 'First step: change one letter to get something you deal in a deck.' },
  { start: 'SAND', target: 'WAVE', par: 4, hint: 'First step: change one letter to get a magician’s stick.' },
  { start: 'STAR', target: 'MOON', par: 5, hint: 'First step: change one letter to get a word meaning to fly high.' },
  { start: 'KING', target: 'PAWN', par: 5, hint: 'First step: change one letter to get a short sharp sound or alert.' },
  { start: 'RAIN', target: 'SNOW', par: 5, hint: 'First step: change one letter to get an ache or discomfort.' },
  { start: 'BOOK', target: 'PAGE', par: 5, hint: 'First step: change one letter to get a word meaning to see or gaze.' }
];

function diffCount(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d;
}

export function WordLadderGame() {
  const [idx, setIdx] = useState(0);
  const [practiceLadder, setPracticeLadder] = useState(() =>
    generateWordLadderPractice({ exclude: getRecentPracticeKeys('word-ladder') })
  );
  const localLadder = practiceLadder;
  const [liveDaily, setLiveDaily] = useState(null);
  const [dailyReady, setDailyReady] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isLive = Boolean(liveDaily && idx === 0);
  const startWord = isLive ? String(liveDaily.puzzle.public_payload?.start || localLadder.start).toUpperCase() : localLadder.start;
  const targetWord = isLive ? String(liveDaily.puzzle.public_payload?.target || localLadder.target).toUpperCase() : localLadder.target;
  const par = isLive ? Number(liveDaily.puzzle.public_payload?.par || localLadder.par) : localLadder.par;
  const hint = isLive ? (liveDaily.puzzle.public_payload?.hint || 'Change exactly one letter per move.') : localLadder.hint;

  const [steps, setSteps] = useState([localLadder.start]);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [finished, setFinished] = useState(null);
  const [undoUsed, setUndoUsed] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchLiveDailyPuzzle('word-ladder').then((res) => {
      if (!mounted || !res?.puzzle) return;
      setLiveDaily(res);
      setIdx(0);
      const liveStart = String(res.puzzle.public_payload?.start || 'COLD').toUpperCase();
      if (res.session) {
        setSessionId(res.session.sessionId);
        const restored = [liveStart, ...(res.session.attempts || []).map((a) => String(a.evaluation_payload?.word || a.submission_payload?.guess || '').toUpperCase()).filter(Boolean)];
        setSteps(restored);
        if (res.session.completed) {
          setFinished({ won: res.session.won, score: res.session.score || 0, moves: Math.max(0, restored.length - 1), restored: true });
        }
      } else {
        setSteps([liveStart]);
      }
    }).finally(() => { if (mounted) setDailyReady(true); });
    return () => { mounted = false; };
  }, []);

  async function addStep(e) {
    e.preventDefault();
    const w = input.trim().toUpperCase();
    const prev = steps[steps.length - 1];
    if (w.length !== startWord.length || !/^[A-Z]+$/.test(w)) {
      setError(`Enter a ${startWord.length}-letter word.`);
      return;
    }
    if (startWord.length === 4 && !isValidLadderWord(w)) {
      setError(`${w} is not a common 4-letter English word.`);
      return;
    }
    if (diffCount(prev, w) !== 1) {
      setError(`Change exactly ONE letter from ${prev}.`);
      return;
    }
    setError('');

    if (isLive) {
      setSubmitting(true);
      try {
        const res = await submitLiveDailyAttempt('word-ladder', w, sessionId, { guestAttemptsUsed: steps.length - 1, guestPrevWord: steps[steps.length - 1] });
        setSessionId(res.sessionId);
        const next = [...steps, res.evaluation?.word || w];
        setSteps(next);
        setInput('');
        if (res.completed) {
          const moves = next.length - 1;
          recordLocalGameResult({ slug: 'word-ladder', won: res.won, score: res.score || 0 });
          setFinished({ won: res.won, score: res.score || 0, moves });
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const next = [...steps, w];
    setSteps(next);
    setInput('');
    if (w === targetWord) {
      const moves = next.length - 1;
      const score = Math.max(300, 1200 - Math.max(0, moves - par) * 120);
      recordLocalGameResult({ slug: 'word-ladder', won: true, score });
      setFinished({ won: true, score, moves });
    } else if (next.length - 1 >= 12) {
      recordLocalGameResult({ slug: 'word-ladder', won: false, score: 0 });
      setFinished({ won: false, score: 0, moves: 12 });
    }
  }

  function reset() {
    const next = generateWordLadderPractice({ exclude: getRecentPracticeKeys('word-ladder') });
    pushRecentPracticeKey('word-ladder', `${next.start}-${next.target}`);
    setIdx((v) => v + 1);
    setPracticeLadder(next);
    setSteps([next.start]);
    setInput('');
    setError('');
    setFinished(null);
  }

  if (!dailyReady) {
    return (
      <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: '56px 20px' }}>
        Preparing puzzle…
      </div>
    );
  }

  const usedSteps = Math.max(0, steps.length - 1);

  return (
    <div className="panel game-stage">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, fontSize: '0.8rem', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge badge-lime">
            {isLive ? 'Daily Challenge' : 'Local Practice Mode'}
          </span>
          <button type="button" className="btn btn-secondary btn-sm" style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.75rem' }} onClick={reset}>
            {isLive ? 'Practice Fresh' : 'New Ladder'}
          </button>
        </div>
        <span style={{ fontWeight: 700, color: usedSteps > par ? 'var(--amber)' : 'var(--cyan)' }}>
          Steps: {usedSteps} · Par {par} (max 12)
        </span>
      </div>
      <HintTokenButton
        slug="word-ladder"
        resetKey={idx}
        disabled={Boolean(finished)}
        getClue={() => {
          const cur = steps[steps.length - 1];
          const nextWord = findNextLadderStep(cur, targetWord);
          return nextWord ? `Next step toward ${targetWord}: try ${nextWord}` : `Change 1 letter from ${cur} toward ${targetWord}`;
        }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div><span className="muted">START</span> <strong style={{ fontSize: '1.3rem', marginLeft: 8 }}>{startWord}</strong></div>
        <div style={{ color: 'var(--lime)', fontSize: '0.85rem', fontWeight: 700 }}>PAR {par}</div>
        <div><span className="muted">TARGET</span> <strong style={{ fontSize: '1.3rem', marginLeft: 8, color: 'var(--lime)' }}>{targetWord}</strong></div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        {steps.map((s, i) => (
          <span key={i} className="badge" style={{ fontSize: '0.92rem', padding: '8px 12px', color: s === targetWord ? '#080909' : 'var(--text)', background: s === targetWord ? 'var(--lime)' : 'var(--bg)', border: '1px solid var(--border-strong)' }}>
            {s}
          </span>
        ))}
      </div>

      {!finished && (
        <form onSubmit={addStep} style={{ display: 'flex', gap: 10 }}>
          <input className="input" maxLength={startWord.length} value={input} onChange={(e) => setInput(e.target.value.toUpperCase())} placeholder={`Next word from ${steps[steps.length - 1]}`} />
          <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Checking…' : 'Step'}</button>
        </form>
      )}
      {error && <p style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      <p className="muted" style={{ fontSize: '0.85rem', marginTop: 12 }}>Hint: {hint}</p>
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          initialModalOpen={!finished.restored}
          shareText={`TRENDPLAY · Word Ladder ${startWord}→${targetWord} in ${finished.moves} steps`}
          onRestart={reset}
        />
      )}
    </div>
  );
}
