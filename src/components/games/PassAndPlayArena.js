'use client';

import { useState } from 'react';
import { SHABD_MAX_ATTEMPTS, isValidFiveLetterWord } from '@/lib/fiveLetterDictionary';
import { checkWordWithBackendFallback } from '@/lib/wordFallbackClient';
import { apiFetch } from '@/lib/api';
import { FilmLinkGame } from './MovieGames';
import { generateThreeDigitPuzzle } from '@/lib/lockCodeThreeDigit';

const FILM_LINK_PRESETS = [
  { label: 'Bollywood: 3 Idiots → ZNMD', start: { id: 20453, title: '3 Idiots', year: '2009' }, target: { id: 64473, title: 'Zindagi Na Milegi Dobara', year: '2011' }, par: 3 },
  { label: 'Bollywood: Dangal → PK', start: { id: 360814, title: 'Dangal', year: '2016' }, target: { id: 297222, title: 'PK', year: '2014' }, par: 2 },
  { label: 'Regional: Baahubali → RRR', start: { id: 256040, title: 'Baahubali: The Beginning', year: '2015' }, target: { id: 579974, title: 'RRR', year: '2022' }, par: 2 },
  { label: 'Hollywood: Inception → Interstellar', start: { id: 27205, title: 'Inception', year: '2010' }, target: { id: 157336, title: 'Interstellar', year: '2014' }, par: 2 }
];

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

export default function PassAndPlayArena({ slug }) {
  // phase: 'setup' | 'handoff' | 'guess' | 'roundEnd' | 'matchEnd'
  const [round, setRound] = useState(1); // 1: P1 sets -> P2 guesses, 2: P2 sets -> P1 guesses
  const [phase, setPhase] = useState('setup');
  const [secretInput, setSecretInput] = useState('');
  const [hintInput, setHintInput] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [secret, setSecret] = useState('');
  const [secretHint, setSecretHint] = useState('');
  const [error, setError] = useState('');

  // Guess states
  const [guesses, setGuesses] = useState([]); // Shabd & LockCode
  const [guessInput, setGuessInput] = useState('');
  const [blanksGuessed, setBlanksGuessed] = useState([]); // Word Blanks
  const [roundOutcome, setRoundOutcome] = useState(null);
  const [scores, setScores] = useState({ p1: 0, p2: 0 });
  const [filmQuery, setFilmQuery] = useState('');
  const [filmResults, setFilmResults] = useState([]);
  const [filmStart, setFilmStart] = useState(FILM_LINK_PRESETS[0].start);
  const [filmTarget, setFilmTarget] = useState(FILM_LINK_PRESETS[0].target);
  const [filmPickSlot, setFilmPickSlot] = useState('start');
  const [lockVariant, setLockVariant] = useState('4digit'); // '4digit' | '3digit'
  const [lock3Clues, setLock3Clues] = useState([]);

  const setterLabel = round === 1 ? 'Player 1' : 'Player 2';
  const guesserLabel = round === 1 ? 'Player 2' : 'Player 1';

  async function lockSecret(e) {
    e.preventDefault();
    const clean = secretInput.trim().toUpperCase();
    if (slug === 'shabd-guess') {
      if (!/^[A-Z]{5}$/.test(clean)) {
        setError('Enter an exact 5-letter word (A–Z).');
        return;
      }
      if (!isValidFiveLetterWord(clean) && !(await checkWordWithBackendFallback(clean))) {
        setError('Please enter a valid 5-letter English/Hinglish word.');
        return;
      }
    } else if (slug === 'lock-code') {
      if (lockVariant === '3digit') {
        if (!/^\d{3}$/.test(clean)) {
          setError('Enter an exact 3-digit PIN (0–9).');
          return;
        }
        const p3 = generateThreeDigitPuzzle(clean);
        setLock3Clues(p3.clues);
        setError('');
        setSecret(p3.answer);
        setSecretHint(hintInput.trim());
        setSecretInput('');
        setHintInput('');
        setShowSecret(false);
        setGuesses([]);
        setGuessInput('');
        setBlanksGuessed([]);
        setRoundOutcome(null);
        setPhase('handoff');
        return;
      }
      if (!/^\d{4}$/.test(clean)) {
        setError('Enter an exact 4-digit PIN (0–9).');
        return;
      }
    } else {
      if (!/^[A-Z]{3,10}$/.test(clean)) {
        setError('Enter a word between 3 and 10 letters (A–Z, no spaces).');
        return;
      }
    }
    setError('');
    setSecret(clean);
    setSecretHint(hintInput.trim());
    setSecretInput('');
    setHintInput('');
    setShowSecret(false);
    setGuesses([]);
    setGuessInput('');
    setBlanksGuessed([]);
    setRoundOutcome(null);
    setPhase('handoff');
  }

  function finishRound(won, pts) {
    const guesserKey = round === 1 ? 'p2' : 'p1';
    setScores((prev) => ({ ...prev, [guesserKey]: prev[guesserKey] + pts }));
    setRoundOutcome({ won, pts, answer: secret });
    setPhase('roundEnd');
  }

  async function submitGuess(e) {
    if (e?.preventDefault) e.preventDefault();
    if (slug === 'shabd-guess') {
      const g = guessInput.trim().toUpperCase();
      if (!/^[A-Z]{5}$/.test(g)) {
        setError('Enter exactly 5 letters.');
        return;
      }
      if (!isValidFiveLetterWord(g) && !(await checkWordWithBackendFallback(g))) {
        setError('Not in word list.');
        return;
      }
      setError('');
      const marks = scoreWord(g, secret);
      const next = [...guesses, { word: g, marks }];
      setGuesses(next);
      setGuessInput('');
      const won = g === secret;
      if (won || next.length >= SHABD_MAX_ATTEMPTS) {
        const pts = won ? (SHABD_MAX_ATTEMPTS + 1 - next.length) * 200 : 0;
        finishRound(won, pts);
      }
      return;
    }

    if (slug === 'lock-code') {
      const g = guessInput.trim();
      const pinLen = secret.length === 3 ? 3 : 4;
      if (!new RegExp(`^\\d{${pinLen}}$`).test(g)) {
        setError(`Enter exactly ${pinLen} digits (0–9).`);
        return;
      }
      setError('');
      const marks = g.split('').map((d, i) => (d === secret[i] ? 'correct' : 'absent'));
      const next = [...guesses, { code: g, marks }];
      setGuesses(next);
      setGuessInput('');
      const won = g === secret;
      const maxTries = pinLen === 3 ? 3 : 8;
      if (won || next.length >= maxTries) {
        const pts = won ? (maxTries + 1 - next.length) * (pinLen === 3 ? 250 : 180) : 0;
        finishRound(won, pts);
      }
    }
  }

  function guessBlankLetter(ch) {
    if (blanksGuessed.includes(ch)) return;
    const next = [...blanksGuessed, ch];
    setBlanksGuessed(next);
    const wrong = next.filter((c) => !secret.includes(c)).length;
    const solved = secret.split('').every((c) => next.includes(c));
    if (solved) {
      finishRound(true, Math.max(300, 1200 - wrong * 150));
    } else if (wrong >= 6) {
      finishRound(false, 0);
    }
  }

  function nextTurn() {
    if (round === 1) {
      setRound(2);
      setPhase('setup');
    } else {
      setPhase('matchEnd');
    }
  }

  function resetMatch() {
    setRound(1);
    setPhase('setup');
    setScores({ p1: 0, p2: 0 });
    setSecret('');
    setSecretHint('');
    setGuesses([]);
    setGuessInput('');
    setBlanksGuessed([]);
    setRoundOutcome(null);
    setError('');
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <span className="badge badge-lime">Pass &amp; Play · 1 Phone</span>
        <div style={{ display: 'flex', gap: 14, fontSize: '0.88rem', fontWeight: 700 }}>
          <span style={{ color: 'var(--magenta)' }}>P1: {scores.p1}</span>
          <span className="muted">Round {round}/2</span>
          <span style={{ color: 'var(--cyan)' }}>P2: {scores.p2}</span>
        </div>
      </div>

      {phase === 'setup' && slug === 'film-link' && (
        <div style={{ maxWidth: 520, margin: '0 auto', display: 'grid', gap: 12, textAlign: 'left' }}>
          <h3 style={{ margin: 0, textAlign: 'center' }}>{setterLabel}: Pick 2 Movies to Link</h3>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            {FILM_LINK_PRESETS.map((p) => (
              <button key={p.label} type="button" className="btn btn-secondary btn-sm" style={{ fontSize: '0.75rem' }} onClick={() => { setFilmStart(p.start); setFilmTarget(p.target); }}>
                {p.label}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className={`btn btn-sm ${filmPickSlot === 'start' ? 'btn-primary' : 'btn-secondary'}`} style={{ flex: 1 }} onClick={() => setFilmPickSlot('start')}>
              Start: {filmStart.title}
            </button>
            <button type="button" className={`btn btn-sm ${filmPickSlot === 'target' ? 'btn-primary' : 'btn-secondary'}`} style={{ flex: 1 }} onClick={() => setFilmPickSlot('target')}>
              Target: {filmTarget.title}
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              placeholder={`Search TMDB for ${filmPickSlot} movie...`}
              value={filmQuery}
              onChange={(e) => setFilmQuery(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={async () => {
                if (filmQuery.trim().length < 2) return;
                try {
                  const res = await apiFetch(`/api/tmdb/search?type=movie&q=${encodeURIComponent(filmQuery.trim())}`);
                  setFilmResults(res?.results || []);
                } catch {
                  setFilmResults([]);
                }
              }}
            >
              Search
            </button>
          </div>
          {filmResults.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {filmResults.slice(0, 6).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="pill"
                  style={{ minHeight: 34, fontSize: '0.78rem' }}
                  onClick={() => {
                    if (filmPickSlot === 'start') setFilmStart(m);
                    else setFilmTarget(m);
                    setFilmResults([]);
                    setFilmQuery('');
                  }}
                >
                  {m.title} ({m.year || '—'})
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="btn btn-primary"
            disabled={!filmStart?.id || !filmTarget?.id || filmStart.id === filmTarget.id}
            onClick={() => { setError(''); setPhase('handoff'); }}
          >
            Lock 2 Movies &amp; Pass Phone →
          </button>
        </div>
      )}

      {phase === 'setup' && slug !== 'film-link' && (
        <form onSubmit={lockSecret} style={{ maxWidth: 420, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ margin: 0 }}>{setterLabel}: Enter Your Secret</h3>
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            Keep the screen away from {guesserLabel}.{' '}
            {slug === 'shabd-guess'
              ? 'Type any 5-letter word.'
              : slug === 'lock-code'
              ? 'Type any 4-digit PIN (0–9).'
              : 'Type a 3–10 letter secret word.'}
          </p>
          {slug === 'lock-code' && (
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              <button type="button" className={`btn btn-sm ${lockVariant === '4digit' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setLockVariant('4digit'); setSecretInput(''); }}>
                4-Digit Classic
              </button>
              <button type="button" className={`btn btn-sm ${lockVariant === '3digit' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setLockVariant('3digit'); setSecretInput(''); }}>
                3-Digit (Auto Clues)
              </button>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type={showSecret ? 'text' : 'password'}
              inputMode={slug === 'lock-code' ? 'numeric' : 'text'}
              maxLength={slug === 'shabd-guess' ? 5 : slug === 'lock-code' ? (lockVariant === '3digit' ? 3 : 4) : 10}
              className="input"
              value={secretInput}
              onChange={(e) => setSecretInput(e.target.value)}
              placeholder={slug === 'lock-code' ? (lockVariant === '3digit' ? 'e.g. 042' : 'e.g. 9658') : slug === 'shabd-guess' ? 'e.g. SHABD' : 'e.g. CAKE'}
              autoComplete="off"
              style={{ textAlign: 'center', letterSpacing: '0.2em', fontWeight: 700 }}
            />
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowSecret((v) => !v)}>
              {showSecret ? 'Hide' : 'Show'}
            </button>
          </div>
          {slug === 'word-blanks' && (
            <input
              type="text"
              className="input"
              value={hintInput}
              onChange={(e) => setHintInput(e.target.value)}
              placeholder="Optional clue (e.g. Sweet baked dessert)"
            />
          )}
          {error && <p style={{ color: '#FF5C7A', margin: 0, fontSize: '0.88rem' }}>{error}</p>}
          <button type="submit" className="btn btn-primary">
            Lock Secret &amp; Pass Phone →
          </button>
        </form>
      )}

      {phase === 'handoff' && (
        <div style={{ padding: '28px 12px', maxWidth: 420, margin: '0 auto' }}>
          <div style={{ fontSize: '2.2rem', marginBottom: 10 }}>📱</div>
          <h3 style={{ margin: '0 0 8px' }}>Pass the Phone to {guesserLabel}</h3>
          <p className="muted" style={{ marginBottom: 18, fontSize: '0.9rem' }}>
            {setterLabel}&apos;s secret is locked and hidden. Tap below when {guesserLabel} is holding the phone.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => setPhase('guess')}>
            I&apos;m {guesserLabel} — Start Guessing
          </button>
        </div>
      )}

      {phase === 'guess' && slug === 'shabd-guess' && (
        <div>
          <p className="muted" style={{ fontSize: '0.85rem', marginBottom: 12 }}>
            {guesserLabel}: Guess {setterLabel}&apos;s 5-letter word in {SHABD_MAX_ATTEMPTS} tries.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            {Array.from({ length: SHABD_MAX_ATTEMPTS }).map((_, r) => {
              const entry = guesses[r];
              const isCurrent = r === guesses.length;
              return (
                <div key={r} className="tile-row">
                  {Array.from({ length: 5 }).map((__, c) => (
                    <div key={c} className={`tile ${entry ? `tile-${entry.marks[c]}` : ''}`}>
                      {entry ? entry.word[c] : isCurrent ? (guessInput[c] || '') : ''}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
          {error && <p style={{ color: '#FF5C7A', marginBottom: 10 }}>{error}</p>}
          <div className="qwerty-board">
            {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row, rowIdx) => (
              <div key={row} className="qwerty-row">
                {rowIdx === 2 && (
                  <button type="button" className="qwerty-key qwerty-key-wide" onClick={() => submitGuess()}>
                    ENTER
                  </button>
                )}
                {row.split('').map((ch) => {
                  let st = '';
                  for (const g of guesses) {
                    for (let i = 0; i < 5; i++) {
                      if (g.word[i] === ch) {
                        if (g.marks[i] === 'correct') st = 'correct';
                        else if (g.marks[i] === 'present' && st !== 'correct') st = 'present';
                        else if (!st) st = 'absent';
                      }
                    }
                  }
                  const isAbsent = st === 'absent';
                  return (
                    <button
                      key={ch}
                      type="button"
                      disabled={isAbsent}
                      className={`qwerty-key ${st ? `qwerty-key-${st}` : ''}`}
                      style={isAbsent ? { opacity: 0.2 } : undefined}
                      onClick={() => !isAbsent && setGuessInput((p) => (p.length < 5 ? p + ch : p))}
                    >
                      {ch}
                    </button>
                  );
                })}
                {rowIdx === 2 && (
                  <button type="button" className="qwerty-key qwerty-key-wide" onClick={() => setGuessInput((p) => p.slice(0, -1))}>
                    ⌫
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {phase === 'guess' && slug === 'lock-code' && (() => {
        const pinLen = lockVariant === '3digit' ? 3 : 4;
        return (
        <div>
          <p className="muted" style={{ fontSize: '0.85rem', marginBottom: 12 }}>
            {guesserLabel}: Crack {setterLabel}&apos;s {pinLen}-digit PIN.
            {lockVariant === '3digit' ? ' Use the 5 auto-generated clues below!' : ' Green = right digit in right spot · Grey = wrong.'}
          </p>
          {lockVariant === '3digit' && lock3Clues.length > 0 && (
            <div style={{ display: 'grid', gap: 6, maxWidth: 440, margin: '0 auto 14px' }}>
              {lock3Clues.map((c, idx) => (
                <div key={idx} className="tp-glass" style={{ padding: '8px 10px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {c.code.split('').map((d, di) => (
                      <span key={di} className="tile" style={{ width: 28, height: 30, fontSize: '0.85rem' }}>{d}</span>
                    ))}
                  </div>
                  <span className="muted" style={{ fontSize: '0.78rem', flex: 1, textAlign: 'left' }}>{c.text}</span>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12, maxWidth: 340, margin: '0 auto 12px' }}>
            {guesses.map((row, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                {row.code.split('').map((d, di) => (
                  <div key={di} className={`tile tile-${row.marks[di]}`} style={{ width: 44, height: 48 }}>
                    {d}
                  </div>
                ))}
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, paddingTop: 4 }}>
              {Array.from({ length: pinLen }).map((_, i) => (
                <div key={i} className="tile" style={{ width: 44, height: 48, borderColor: guessInput[i] ? 'var(--cyan)' : undefined }}>
                  {guessInput[i] || ''}
                </div>
              ))}
            </div>
          </div>
          {error && <p style={{ color: '#FF5C7A', marginBottom: 10 }}>{error}</p>}
          <div className="qwerty-board" style={{ maxWidth: 300 }}>
            {[['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['⌫', '0', 'ENTER']].map((row, ri) => (
              <div key={ri} className="qwerty-row" style={{ gap: 8 }}>
                {row.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`qwerty-key ${key === 'ENTER' ? 'btn-primary' : ''}`}
                    style={{ maxWidth: 'none', minHeight: 44, fontSize: key === 'ENTER' ? '0.8rem' : '1.05rem' }}
                    disabled={key === 'ENTER' && guessInput.length !== pinLen}
                    onClick={() => {
                      if (key === '⌫') setGuessInput((p) => p.slice(0, -1));
                      else if (key === 'ENTER') submitGuess();
                      else setGuessInput((p) => (p.length < pinLen ? p + key : p));
                    }}
                  >
                    {key}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
        );
      })()}

      {phase === 'guess' && slug === 'word-blanks' && (
        <div>
          <p className="muted" style={{ fontSize: '0.85rem', marginBottom: 8 }}>
            {guesserLabel}: Guess {setterLabel}&apos;s word letter by letter! Lives left:{' '}
            <strong style={{ color: 'var(--cyan)' }}>
              {6 - blanksGuessed.filter((c) => !secret.includes(c)).length}/6
            </strong>
          </p>
          {secretHint && <p style={{ color: 'var(--amber)', fontSize: '0.86rem', marginBottom: 12 }}>Clue: {secretHint}</p>}
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 8, margin: '14px 0 18px' }}>
            {secret.split('').map((ch, i) => {
              const shown = blanksGuessed.includes(ch);
              return (
                <div key={i} className={`tile ${shown ? 'tile-correct' : ''}`} style={{ width: 42, height: 50 }}>
                  {shown ? ch : '_'}
                </div>
              );
            })}
          </div>
          <div className="qwerty-board">
            {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row) => (
              <div key={row} className="qwerty-row">
                {row.split('').map((ch) => {
                  const used = blanksGuessed.includes(ch);
                  const hit = used && secret.includes(ch);
                  const miss = used && !secret.includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      disabled={used}
                      className={`qwerty-key ${hit ? 'qwerty-key-correct' : miss ? 'qwerty-key-absent' : ''}`}
                      style={miss ? { opacity: 0.25 } : undefined}
                      onClick={() => guessBlankLetter(ch)}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {phase === 'guess' && slug === 'film-link' && (
        <FilmLinkGame
          customPair={{ start: filmStart, target: filmTarget, par: 3 }}
          onComplete={({ won, score, hops }) => {
            const pts = won ? score : 0;
            setScores((prev) => ({
              ...prev,
              [round === 1 ? 'p2' : 'p1']: prev[round === 1 ? 'p2' : 'p1'] + pts
            }));
            setRoundOutcome({ won, pts, answer: `${filmStart.title} → ${filmTarget.title} (${hops} hops)` });
            setPhase('roundEnd');
          }}
        />
      )}

      {phase === 'roundEnd' && roundOutcome && (
        <div style={{ padding: '20px 8px' }}>
          <h3 style={{ color: roundOutcome.won ? 'var(--lime)' : '#FF5C7A', marginBottom: 6 }}>
            {roundOutcome.won ? `${guesserLabel} Cracked It! (+${roundOutcome.pts} pts)` : `${guesserLabel} Ran Out of Tries`}
          </h3>
          <p className="muted" style={{ marginBottom: 18 }}>
            Secret was: <strong style={{ color: 'var(--text)' }}>{roundOutcome.answer}</strong>
          </p>
          <button type="button" className="btn btn-primary" onClick={nextTurn}>
            {round === 1 ? 'Next: Player 2 Sets Secret →' : 'See Final Match Winner →'}
          </button>
        </div>
      )}

      {phase === 'matchEnd' && (
        <div style={{ padding: '20px 8px' }}>
          <div className="section-eyebrow" style={{ marginBottom: 6 }}>PASS &amp; PLAY RESULT</div>
          <h2 style={{ margin: '0 0 10px' }}>
            {scores.p1 > scores.p2
              ? 'Player 1 Wins!'
              : scores.p2 > scores.p1
              ? 'Player 2 Wins!'
              : 'It’s a Tie!'}
          </h2>
          <p className="muted" style={{ marginBottom: 18 }}>
            Player 1: <strong style={{ color: 'var(--magenta)' }}>{scores.p1} pts</strong> · Player 2:{' '}
            <strong style={{ color: 'var(--cyan)' }}>{scores.p2} pts</strong>
          </p>
          <button type="button" className="btn btn-primary" onClick={resetMatch}>
            Play Rematch
          </button>
        </div>
      )}
    </div>
  );
}
