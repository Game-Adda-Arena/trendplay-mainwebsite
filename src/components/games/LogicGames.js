'use client';

import { useState, useMemo, useEffect } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { getIstDateString } from '@/lib/games';
import { fetchLiveDailyPuzzle, submitLiveDailyAttempt, saveGuestDailyState } from '@/lib/dailyClient';
import { fetchDailyHint } from '@/lib/wordFallbackClient';
import GameResultBanner from './GameResultBanner';
import HintTokenButton from './HintTokenButton';
import Icon from '@/components/Icon';
import { generateThreeDigitPuzzle } from '@/lib/lockCodeThreeDigit';
import {
  generateLockCodePractice,
  generateSudokuPractice,
  generateNumberWordlePractice,
  getRecentPracticeKeys,
  pushRecentPracticeKey
} from '@/lib/practiceGenerators';

function makePin(seed) {
  let x = (seed + 13) * 9301 + 49297;
  let pin = '';
  for (let i = 0; i < 4; i++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    pin += String(x % 10);
  }
  return pin;
}

function scoreDigits(guess, secret) {
  const marks = Array(4).fill('absent');
  for (let i = 0; i < 4; i++) {
    if (guess[i] === secret[i]) marks[i] = 'correct';
  }
  return marks;
}

const THREE_DIGIT_REEL_PUZZLES = [
  {
    answer: '042',
    clues: [
      { code: '682', text: 'One number is correct and well placed' },
      { code: '614', text: 'One number is correct but wrongly placed' },
      { code: '206', text: 'Two numbers are correct but wrongly placed' },
      { code: '738', text: 'Nothing is correct' },
      { code: '780', text: 'One number is correct but wrongly placed' }
    ]
  },
  {
    answer: '394',
    clues: [
      { code: '312', text: 'One number is correct and well placed' },
      { code: '925', text: 'One number is correct but wrongly placed' },
      { code: '436', text: 'Two numbers are correct but wrongly placed' },
      { code: '518', text: 'Nothing is correct' },
      { code: '849', text: 'Two numbers are correct but wrongly placed' }
    ]
  },
  {
    answer: '527',
    clues: [
      { code: '581', text: 'One number is correct and well placed' },
      { code: '294', text: 'One number is correct but wrongly placed' },
      { code: '752', text: 'All three numbers are correct but wrongly placed' },
      { code: '149', text: 'Nothing is correct' },
      { code: '673', text: 'One number is correct but wrongly placed' }
    ]
  },
  {
    answer: '816',
    clues: [
      { code: '845', text: 'One number is correct and well placed' },
      { code: '692', text: 'One number is correct but wrongly placed' },
      { code: '168', text: 'All three numbers are correct but wrongly placed' },
      { code: '249', text: 'Nothing is correct' },
      { code: '317', text: 'One number is correct and well placed' }
    ]
  },
  {
    answer: '705',
    clues: [
      { code: '731', text: 'One number is correct and well placed' },
      { code: '549', text: 'One number is correct but wrongly placed' },
      { code: '057', text: 'All three numbers are correct but wrongly placed' },
      { code: '134', text: 'Nothing is correct' },
      { code: '802', text: 'One number is correct and well placed' }
    ]
  }
];

export function LockCodeGame() {
  const [lockMode, setLockMode] = useState(null); // null | '4digit' | '3digit'
  const [reelIdx, setReelIdx] = useState(0);
  const [reelPuzzle, setReelPuzzle] = useState(() => generateThreeDigitPuzzle());
  const [reelSecs, setReelSecs] = useState(60);
  const [reelTries, setReelTries] = useState(0);
  const [reelInput, setReelInput] = useState('');
  const [reelError, setReelError] = useState('');
  const [reelFinished, setReelFinished] = useState(null);
  const [round, setRound] = useState(() => {
    const [y, m, d] = getIstDateString().split('-').map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  });
  const [practiceSecret, setPracticeSecret] = useState(() =>
    generateLockCodePractice({ mode: '4digit', exclude: getRecentPracticeKeys('lock-code-4d') }).answer
  );
  const [liveDaily, setLiveDaily] = useState(null);
  const [dailyReady, setDailyReady] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const secret = practiceSecret;
  const [guesses, setGuesses] = useState([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [finished, setFinished] = useState(null);

  const digitColors = useMemo(() => {
    const rank = { absent: 1, present: 2, correct: 3 };
    const map = {};
    for (const g of guesses) {
      const code = String(g.code || '');
      const marks = g.marks || [];
      for (let i = 0; i < code.length; i++) {
        const d = code[i];
        const m = marks[i];
        if (!map[d] || rank[m] > rank[map[d]]) map[d] = m;
      }
    }
    return map;
  }, [guesses]);

  useEffect(() => {
    let mounted = true;
    fetchLiveDailyPuzzle('lock-code').then((res) => {
      if (!mounted || !res?.puzzle) return;
      setLiveDaily(res);
      if (res.session) {
        setSessionId(res.session.sessionId);
        const restored = (res.session.attempts || []).map((a) => ({
          code: String(a.submission_payload?.guess || ''),
          exact: a.evaluation_payload?.exact || 0,
          present: a.evaluation_payload?.present || 0,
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

  useEffect(() => {
    if (finished) return undefined;
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'Backspace') e.preventDefault();
      if (e.key === 'Backspace') {
        setInput((prev) => prev.slice(0, -1));
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        setInput((prev) => (prev.length < 4 ? prev + e.key : prev));
      } else if (e.key === 'Enter' && input.length === 4 && !submitting) {
        e.preventDefault();
        submit(e);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  async function submit(e) {
    if (e?.preventDefault) e.preventDefault();
    const g = input.trim();
    if (!/^\d{4}$/.test(g)) {
      setError('Enter exactly 4 digits (0–9).');
      return;
    }
    setError('');

    if (liveDaily && practiceOffset === 0) {
      setSubmitting(true);
      try {
        const res = await submitLiveDailyAttempt('lock-code', g, sessionId, { guestAttemptsUsed: guesses.length });
        setSessionId(res.sessionId);
        const next = [
          ...guesses,
          {
            code: g,
            exact: res.evaluation.exact,
            present: 0,
            marks: (res.evaluation.marks || []).map((m) => (m === 'correct' ? 'correct' : 'absent'))
          }
        ];
        setGuesses(next);
        setInput('');
        const nextFin = res.completed ? { won: res.won, score: res.score || 0, answer: res.answer } : null;
        if (!res.sessionId) {
          saveGuestDailyState('lock-code', liveDaily.puzzleDate, { guesses: next, finished: nextFin });
        }
        if (nextFin) {
          recordLocalGameResult({ slug: 'lock-code', won: res.won, score: res.score || 0 });
          setFinished(nextFin);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    let exact = 0;
    for (let i = 0; i < 4; i++) {
      if (g[i] === secret[i]) exact++;
    }
    const marks = scoreDigits(g, secret);
    const next = [...guesses, { code: g, exact, present: 0, marks }];
    setGuesses(next);
    setInput('');
    const won = exact === 4;
    if (won || next.length >= 8) {
      const score = won ? (9 - next.length) * 180 : 0;
      recordLocalGameResult({ slug: 'lock-code', won, score });
      setFinished({ won, score, answer: secret });
    }
  }

  useEffect(() => {
    if (lockMode !== '3digit' || reelFinished) return undefined;
    const id = setInterval(() => {
      setReelSecs((s) => {
        if (s <= 1) {
          clearInterval(id);
          const ans = reelPuzzle.answer;
          setReelFinished({ won: false, score: 0, answer: ans });
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [lockMode, reelFinished, reelPuzzle.answer]);

  function start3Digit(nextIdx = reelIdx) {
    setReelIdx(nextIdx);
    const next = nextIdx === 0 ? THREE_DIGIT_REEL_PUZZLES[0] : generateLockCodePractice({ mode: '3digit', exclude: getRecentPracticeKeys('lock-code-3d') });
    if (nextIdx !== 0) pushRecentPracticeKey('lock-code-3d', next.answer);
    setReelPuzzle(next);
    setReelSecs(120);
    setReelTries(0);
    setReelInput('');
    setReelError('');
    setReelFinished(null);
  }

  function submit3Digit() {
    if (reelFinished || reelInput.length !== 3) return;
    const cur = reelPuzzle;
    const nextTries = reelTries + 1;
    setReelTries(nextTries);
    if (reelInput === cur.answer) {
      const score = Math.max(200, 700 - (nextTries - 1) * 150 + reelSecs * 5);
      recordLocalGameResult({ slug: 'lock-code', won: true, score });
      setReelFinished({ won: true, score, answer: cur.answer });
      return;
    }
    if (nextTries >= 3) {
      recordLocalGameResult({ slug: 'lock-code', won: false, score: 0 });
      setReelFinished({ won: false, score: 0, answer: cur.answer });
      return;
    }
    setReelError(`Not ${reelInput} — ${3 - nextTries} ${3 - nextTries === 1 ? 'try' : 'tries'} left!`);
    setReelInput('');
  }

  if (!dailyReady) {
    return (
      <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: '56px 20px' }}>
        Preparing puzzle…
      </div>
    );
  }

  if (!lockMode) {
    return (
      <div className="tp-lobby-wrap" style={{ gridTemplateColumns: '1fr' }}>
        <div className="tp-lobby-main">
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ fontSize: '1.25rem', margin: '0 0 4px' }}>Choose Lock Type</h3>
            <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              Pick 3-Digit 2 min Reel Puzzle or 4-Digit Classic Vault.
            </p>
          </div>
          <div className="tp-lobby-cards">
            <button
              type="button"
              className="tp-lobby-card is-bot"
              onClick={() => { setLockMode('3digit'); start3Digit(0); }}
            >
              <div>
                <div className="tp-lobby-card-title">3-Digit Reel Puzzle (2 min)</div>
                <div className="tp-lobby-card-sub">5 pre-given clues · Crack in 2 minutes</div>
              </div>
              <div className="tp-lobby-card-right">
                <Icon name="ui-timer" size={30} alt="" />
                <span className="tp-lobby-play-tag">Play ›</span>
              </div>
            </button>
            <button
              type="button"
              className="tp-lobby-card is-online"
              onClick={() => setLockMode('4digit')}
            >
              <div>
                <div className="tp-lobby-card-title">4-Digit Classic Vault</div>
                <div className="tp-lobby-card-sub">Daily Challenge &amp; 8-attempt Mastermind</div>
              </div>
              <div className="tp-lobby-card-right">
                <Icon name="cat-logic" size={30} alt="" />
                <span className="tp-lobby-play-tag">Play ›</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (lockMode === '3digit') {
    const cur = reelPuzzle;
    return (
      <div className="panel game-stage">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setLockMode('4digit')}>
              4-Digit Classic
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => start3Digit(reelIdx + 1)}>
              🔄 New Puzzle
            </button>
          </div>
          <span className="badge" style={{ borderColor: reelSecs <= 15 ? '#FF5C7A' : 'var(--cyan)', color: reelSecs <= 15 ? '#FF5C7A' : 'var(--cyan)' }}>
            ⏱ {String(Math.floor(reelSecs / 60)).padStart(2, '0')}:{String(reelSecs % 60).padStart(2, '0')} · {3 - reelTries} tries left
          </span>
        </div>

        <h3 style={{ margin: '0 0 12px', textAlign: 'center', fontSize: '1.05rem' }}>
          Crack The 3-Digit Password
        </h3>

        <div className="tile-row" style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 16 }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`tile ${reelFinished ? (reelFinished.won ? 'tile-correct' : 'tile-absent') : ''}`}
              style={{ width: 52, height: 56, fontSize: '1.4rem', borderColor: reelInput[i] ? 'var(--cyan)' : undefined }}
            >
              {reelFinished ? cur.answer[i] : reelInput[i] || ''}
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gap: 8, maxWidth: 460, margin: '0 auto 16px' }}>
          {cur.clues.map((c, idx) => (
            <div key={idx} className="tp-glass" style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 4 }}>
                {c.code.split('').map((d, di) => (
                  <span key={di} className="tile" style={{ width: 32, height: 34, fontSize: '0.95rem' }}>{d}</span>
                ))}
              </div>
              <span className="muted" style={{ fontSize: '0.82rem', flex: 1 }}>{c.text}</span>
            </div>
          ))}
        </div>

        {!reelFinished && (
          <div className="qwerty-board" style={{ maxWidth: 320 }}>
            {[['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['⌫', '0', 'ENTER']].map((row, ri) => (
              <div key={ri} className="qwerty-row" style={{ gap: 8 }}>
                {row.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`qwerty-key ${key === 'ENTER' ? 'btn-primary' : ''}`}
                    style={{ maxWidth: 'none', minHeight: 46, fontSize: key === 'ENTER' ? '0.8rem' : '1.05rem' }}
                    disabled={key === 'ENTER' && reelInput.length !== 3}
                    onClick={() => {
                      if (key === '⌫') setReelInput((p) => p.slice(0, -1));
                      else if (key === 'ENTER') submit3Digit();
                      else setReelInput((p) => (p.length < 3 ? p + key : p));
                    }}
                  >
                    {key}
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
        {reelError && <p style={{ color: 'var(--amber)', marginTop: 10, textAlign: 'center', fontWeight: 700 }}>{reelError}</p>}
        {reelFinished && (
          <GameResultBanner
            won={reelFinished.won}
            score={reelFinished.score}
            answer={reelFinished.answer}
            gameTitle="LOCK CODE · 3-DIGIT REEL"
            shareText={`TRENDPLAY · Lock Code 3-Digit Reel\n🔐 ${reelFinished.won ? `Cracked in ${120 - reelSecs}s` : 'Time/Tries up'} · Score: ${reelFinished.score}`}
            restartLabel="Next 3-Digit Puzzle"
            onRestart={() => start3Digit(reelIdx + 1)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="panel game-stage">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12, fontSize: '0.8rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="badge badge-lime">
            {liveDaily && practiceOffset === 0 ? 'Daily Challenge' : 'Practice Mode'}
          </span>
          <button type="button" className="btn btn-secondary btn-sm" style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.75rem' }} onClick={() => { setLockMode('3digit'); start3Digit(reelIdx); }}>
            Try 3-Digit Reel (2 min)
          </button>
        </div>
        {liveDaily?.puzzle?.public_payload?.hint && practiceOffset === 0 && (
          <span className="muted">Hint: {liveDaily.puzzle.public_payload.hint}</span>
        )}
      </div>
      <HintTokenButton
        slug="lock-code"
        resetKey={practiceOffset}
        disabled={Boolean(finished)}
        getClue={async (step = 1) => {
          if (liveDaily && practiceOffset === 0) {
            const serverClue = await fetchDailyHint('lock-code', step, guesses.map((g) => g.code));
            if (serverClue) return serverClue;
          }
          if (!liveDaily || practiceOffset > 0) {
            const sum = secret.split('').reduce((a, b) => a + Number(b), 0);
            if (step === 1) return `All 4 digits add up to ${sum}`;
            const greenIdx = new Set();
            for (const g of guesses) {
              (g.marks || []).forEach((m, i) => { if (m === 'correct') greenIdx.add(i); });
            }
            if (step === 2) {
              const idx = [0, 1, 2, 3].find((i) => !greenIdx.has(i)) ?? 0;
              return `Code contains digit ${secret[idx]}`;
            }
            const spot = [0, 1, 2, 3].find((i) => !greenIdx.has(i)) ?? 0;
            return `Digit ${spot + 1} is ${secret[spot]}`;
          }
          return 'Try 1234 then 5678 to narrow down exact digits';
        }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
        {guesses.map((row, idx) => (
          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px' }}>
            <div className="tile-row" style={{ display: 'flex', gap: 6, justifyContent: 'flex-start' }}>
              {row.code.split('').map((digit, di) => {
                const m = row.marks?.[di];
                return (
                  <div
                    key={di}
                    className={`tile ${m ? `tile-${m}` : ''}`}
                    style={{ width: 38, height: 42, fontSize: '1.1rem' }}
                    title={m === 'correct' ? 'Exact digit & spot' : m === 'present' ? 'In code, wrong spot' : 'Not in code'}
                  >
                    {digit}
                  </div>
                );
              })}
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
              {row.exact === 4 ? 'Unlocked!' : `${row.exact} right spot`}
            </span>
          </div>
        ))}
        {!finished && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '6px 0' }}>
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="tile"
                style={{ width: 46, height: 50, borderColor: input[i] ? 'var(--cyan)' : undefined }}
              >
                {input[i] || ''}
              </div>
            ))}
          </div>
        )}
        {guesses.length === 0 && (
          <p className="muted" style={{ textAlign: 'center', fontSize: '0.85rem' }}>
            Crack the 4-digit PIN in 8 attempts. Green = right digit in right spot · Grey = wrong.
          </p>
        )}
      </div>

      {!finished && (
        <div className="qwerty-board" style={{ maxWidth: 320 }}>
          {[['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['⌫', '0', 'ENTER']].map((row, ri) => (
            <div key={ri} className="qwerty-row" style={{ gap: 8 }}>
              {row.map((key) => {
                const state = digitColors[key];
                const keyClass = state === 'correct' ? 'qwerty-key-correct' : '';
                return (
                  <button
                    key={key}
                    type="button"
                    className={`qwerty-key ${keyClass} ${key === 'ENTER' ? 'btn-primary' : ''}`}
                    style={{
                      maxWidth: 'none',
                      minHeight: 46,
                      fontSize: key === 'ENTER' ? '0.8rem' : '1.05rem'
                    }}
                    disabled={key === 'ENTER' && (submitting || input.length !== 4)}
                    onClick={() => {
                      if (key === '⌫') setInput((prev) => prev.slice(0, -1));
                      else if (key === 'ENTER') submit();
                      else setInput((prev) => (prev.length < 4 ? prev + key : prev));
                    }}
                  >
                    {key === 'ENTER' && submitting ? '…' : key}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
      {error && <p style={{ color: 'var(--danger)', marginTop: 10, textAlign: 'center' }}>{error}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer || secret}
          initialModalOpen={!finished.restored}
          shareText={`TRENDPLAY · Lock Code ${finished.won ? `${guesses.length}/8` : 'X/8'}\n${guesses.map((g) => (g.marks || []).map((m) => (m === 'correct' ? '🟩' : m === 'present' ? '🟨' : '⬛')).join('')).join('\n')}\nScore: ${finished.score}`}
          restartLabel="New code"
          onRestart={() => {
            const next = generateLockCodePractice({ mode: '4digit', exclude: getRecentPracticeKeys('lock-code-4d') });
            pushRecentPracticeKey('lock-code-4d', next.answer);
            setPracticeSecret(next.answer);
            setGuesses([]);
            setInput('');
            setFinished(null);
          }}
        />
      )}
    </div>
  );
}

const SUDOKU_PUZZLES = [
  {
    given: [1, 0, 0, 4, 0, 4, 0, 2, 2, 0, 4, 0, 0, 3, 0, 1],
    solution: [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1]
  },
  {
    given: [0, 2, 0, 1, 1, 0, 2, 0, 0, 3, 0, 2, 2, 0, 0, 4],
    solution: [3, 2, 4, 1, 1, 4, 2, 3, 4, 3, 1, 2, 2, 1, 3, 4]
  }
];

const SUDOKU_6X6_PUZZLES = [
  {
    given: [
      0, 2, 0, 1, 0, 6,
      5, 0, 6, 0, 2, 0,
      0, 4, 0, 6, 0, 5,
      1, 0, 5, 0, 3, 0,
      0, 3, 0, 5, 0, 1,
      6, 0, 1, 0, 4, 0
    ],
    solution: [
      4, 2, 3, 1, 5, 6,
      5, 1, 6, 3, 2, 4,
      3, 4, 2, 6, 1, 5,
      1, 6, 5, 4, 3, 2,
      2, 3, 4, 5, 6, 1,
      6, 5, 1, 2, 4, 3
    ]
  },
  {
    given: [
      1, 0, 0, 4, 0, 6,
      0, 5, 0, 0, 2, 0,
      0, 0, 5, 0, 6, 0,
      0, 6, 0, 5, 0, 0,
      0, 2, 0, 0, 4, 0,
      6, 0, 1, 0, 0, 5
    ],
    solution: [
      1, 3, 2, 4, 5, 6,
      4, 5, 6, 1, 2, 3,
      2, 1, 5, 3, 6, 4,
      3, 6, 4, 5, 1, 2,
      5, 2, 3, 6, 4, 1,
      6, 4, 1, 2, 3, 5
    ]
  }
];

const SUDOKU_9X9_PUZZLES = [
  {
    given: [
      5, 3, 0, 0, 7, 0, 0, 0, 0,
      6, 0, 0, 1, 9, 5, 0, 0, 0,
      0, 9, 8, 0, 0, 0, 0, 6, 0,
      8, 0, 0, 0, 6, 0, 0, 0, 3,
      4, 0, 0, 8, 0, 3, 0, 0, 1,
      7, 0, 0, 0, 2, 0, 0, 0, 6,
      0, 6, 0, 0, 0, 0, 2, 8, 0,
      0, 0, 0, 4, 1, 9, 0, 0, 5,
      0, 0, 0, 0, 8, 0, 0, 7, 9
    ],
    solution: [
      5, 3, 4, 6, 7, 8, 9, 1, 2,
      6, 7, 2, 1, 9, 5, 3, 4, 8,
      1, 9, 8, 3, 4, 2, 5, 6, 7,
      8, 5, 9, 7, 6, 1, 4, 2, 3,
      4, 2, 6, 8, 5, 3, 7, 9, 1,
      7, 1, 3, 9, 2, 4, 8, 5, 6,
      9, 6, 1, 5, 3, 7, 2, 8, 4,
      2, 8, 7, 4, 1, 9, 6, 3, 5,
      3, 4, 5, 2, 8, 6, 1, 7, 9
    ]
  },
  {
    given: [
      0, 0, 9, 7, 4, 8, 0, 0, 0,
      7, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 2, 0, 1, 0, 9, 0, 0, 0,
      0, 0, 7, 0, 0, 0, 2, 4, 0,
      0, 6, 4, 0, 1, 0, 5, 9, 0,
      0, 9, 8, 0, 0, 0, 3, 0, 0,
      0, 0, 0, 8, 0, 3, 0, 2, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 6,
      0, 0, 0, 2, 7, 5, 9, 0, 0
    ],
    solution: [
      5, 1, 9, 7, 4, 8, 6, 3, 2,
      7, 8, 3, 6, 5, 2, 4, 1, 9,
      4, 2, 6, 1, 3, 9, 8, 7, 5,
      3, 5, 7, 9, 8, 6, 2, 4, 1,
      2, 6, 4, 3, 1, 7, 5, 9, 8,
      1, 9, 8, 5, 2, 4, 3, 6, 7,
      9, 7, 5, 8, 6, 3, 1, 2, 4,
      8, 3, 2, 4, 9, 1, 7, 5, 6,
      6, 4, 1, 2, 7, 5, 9, 8, 3
    ]
  }
];

function formatTimer(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function findSudokuConflicts(board, n = 4) {
  const conflicts = new Set();
  const boxRows = n === 9 ? 3 : 2;
  const boxCols = n === 4 ? 2 : 3;
  for (let r = 0; r < n; r++) {
    const seen = {};
    for (let c = 0; c < n; c++) {
      const idx = r * n + c;
      const v = board[idx];
      if (!v) continue;
      if (seen[v] !== undefined) { conflicts.add(idx); conflicts.add(seen[v]); }
      else seen[v] = idx;
    }
  }
  for (let c = 0; c < n; c++) {
    const seen = {};
    for (let r = 0; r < n; r++) {
      const idx = r * n + c;
      const v = board[idx];
      if (!v) continue;
      if (seen[v] !== undefined) { conflicts.add(idx); conflicts.add(seen[v]); }
      else seen[v] = idx;
    }
  }
  for (let br = 0; br < n / boxRows; br++) {
    for (let bc = 0; bc < n / boxCols; bc++) {
      const seen = {};
      for (let dr = 0; dr < boxRows; dr++) {
        for (let dc = 0; dc < boxCols; dc++) {
          const idx = (br * boxRows + dr) * n + (bc * boxCols + dc);
          const v = board[idx];
          if (!v) continue;
          if (seen[v] !== undefined) { conflicts.add(idx); conflicts.add(seen[v]); }
          else seen[v] = idx;
        }
      }
    }
  }
  return conflicts;
}

export function SudokuMiniGame() {
  const [gridSize, setGridSize] = useState(null); // null | 4 | 6 | 9
  const [idx, setIdx] = useState(0);
  const [practicePuzzle, setPracticePuzzle] = useState(() => SUDOKU_PUZZLES[0]);
  const localPuzzle = practicePuzzle;
  const [liveDaily, setLiveDaily] = useState(null);
  const [loadingDaily, setLoadingDaily] = useState(true);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);

  const activeSize = gridSize || 4;
  const isLive = Boolean(activeSize === 4 && liveDaily && idx === 0 && Array.isArray(liveDaily.puzzle?.public_payload?.given));
  const givenBoard = isLive ? liveDaily.puzzle.public_payload.given : localPuzzle.given;
  const timerStorageKey = `sudoku_timer_${activeSize}_${isLive ? liveDaily.puzzleDate : `practice_${idx}`}`;

  const [board, setBoard] = useState([...localPuzzle.given]);
  const [selected, setSelected] = useState(null);
  const [checkedCells, setCheckedCells] = useState(null);
  const [finished, setFinished] = useState(null);

  // Restore saved elapsed time on reload (client convenience; server computes official daily speed score)
  useEffect(() => {
    try {
      const saved = Number(window.sessionStorage.getItem(timerStorageKey) || '0');
      if (Number.isFinite(saved) && saved > 0) setElapsedSec(Math.floor(saved));
    } catch {
      // ignore storage errors
    }
  }, [timerStorageKey]);

  // Run live timer while puzzle is active
  useEffect(() => {
    if (finished) return;
    const id = setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        try { window.sessionStorage.setItem(timerStorageKey, String(next)); } catch { /* ignore */ }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [finished, timerStorageKey]);

  useEffect(() => {
    let mounted = true;
    fetchLiveDailyPuzzle('sudoku-mini').then((res) => {
      if (!mounted) return;
      setLoadingDaily(false);
      if (!res?.puzzle || !Array.isArray(res.puzzle.public_payload?.given)) return;
      setLiveDaily(res);
      if (res.session) {
        setSessionId(res.session.sessionId);
        const last = res.session.attempts?.[res.session.attempts.length - 1];
        if (Array.isArray(last?.submission_payload?.guess)) {
          setBoard(last.submission_payload.guess.map(Number));
        } else {
          setBoard([...res.puzzle.public_payload.given]);
        }
        if (res.session.completed) {
          setFinished({ won: res.session.won, score: res.session.score || 0, restored: true });
        }
      } else {
        setBoard([...res.puzzle.public_payload.given]);
      }
    });
    return () => { mounted = false; };
  }, []);

  function placeDigit(d) {
    if (selected === null || givenBoard[selected] !== 0 || finished) return;
    const next = [...board];
    next[selected] = d;
    setBoard(next);
    setCheckedCells(null);
    setFeedback('');

    if (!isLive && next.every((v) => v >= 1 && v <= activeSize) && next.every((v, i) => v === localPuzzle.solution[i])) {
      const speedBonus = Math.max(0, 400 - elapsedSec * 4);
      const score = 600 + speedBonus;
      recordLocalGameResult({ slug: 'sudoku-mini', won: true, score, meta: { durationSec: elapsedSec } });
      setFinished({ won: true, score });
    }
  }

  function checkPracticeBoard() {
    if (isLive || finished) return;
    const status = board.map((v, i) => {
      if (givenBoard[i] !== 0) return 'given';
      if (!v) return 'empty';
      return v === localPuzzle.solution[i] ? 'correct' : 'wrong';
    });
    const wrongCnt = status.filter((s) => s === 'wrong').length;
    setCheckedCells(status);
    if (wrongCnt === 0 && !status.includes('empty')) {
      const speedBonus = Math.max(0, 400 - elapsedSec * 4);
      const score = 600 + speedBonus;
      recordLocalGameResult({ slug: 'sudoku-mini', won: true, score, meta: { durationSec: elapsedSec } });
      setFinished({ won: true, score });
    } else if (wrongCnt > 0) {
      setFeedback(`${wrongCnt} wrong cell${wrongCnt === 1 ? '' : 's'} highlighted in red.`);
    } else {
      setFeedback('All filled cells so far are correct! Keep going.');
    }
  }

  async function submitLiveBoard() {
    if (board.some((n) => !(n >= 1 && n <= 4))) {
      setFeedback('Fill every cell with 1–4 before submitting.');
      return;
    }
    setSubmitting(true);
    setFeedback('');
    try {
      const res = await submitLiveDailyAttempt('sudoku-mini', board, sessionId);
      setSessionId(res.sessionId);
      if (res.evaluation?.isCorrect || res.completed) {
        recordLocalGameResult({ slug: 'sudoku-mini', won: res.won, score: res.score || 0 });
        setFinished({ won: res.won, score: res.score || 0 });
      } else {
        const cSet = findSudokuConflicts(board, 4);
        setCheckedCells(board.map((_, idx) => (givenBoard[idx] !== 0 ? 'given' : cSet.has(idx) ? 'wrong' : 'neutral')));
        setFeedback(`${res.evaluation?.mismatches ?? '?'} cell(s) incorrect — adjust and retry.`);
      }
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (finished || !gridSize) return undefined;
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const num = Number(e.key);
      const total = activeSize * activeSize;
      if (num >= 1 && num <= activeSize) {
        e.preventDefault();
        placeDigit(num);
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        if (selected !== null && givenBoard[selected] === 0) {
          const next = [...board];
          next[selected] = 0;
          setBoard(next);
          setFeedback('');
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelected((s) => (s === null ? 0 : (s + 1) % total));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelected((s) => (s === null ? 0 : (s + total - 1) % total));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelected((s) => (s === null ? 0 : (s + activeSize) % total));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelected((s) => (s === null ? 0 : (s + total - activeSize) % total));
      } else if (e.key === 'Enter' && isLive && !submitting) {
        e.preventDefault();
        submitLiveBoard();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function startSize(sz) {
    setGridSize(sz);
    setIdx(sz === 4 ? 0 : 1);
    setSelected(null);
    setCheckedCells(null);
    setFeedback('');
    setElapsedSec(0);
    setFinished(null);
    if (sz === 4 && liveDaily?.puzzle?.public_payload?.given) {
      if (liveDaily.session) {
        const last = liveDaily.session.attempts?.[liveDaily.session.attempts.length - 1];
        setBoard(Array.isArray(last?.submission_payload?.guess) ? last.submission_payload.guess.map(Number) : [...liveDaily.puzzle.public_payload.given]);
        if (liveDaily.session.completed) setFinished({ won: liveDaily.session.won, score: liveDaily.session.score || 0, restored: true });
      } else {
        setBoard([...liveDaily.puzzle.public_payload.given]);
      }
    } else {
      const gen = generateSudokuPractice({ size: sz, exclude: getRecentPracticeKeys(`sudoku-${sz}`) });
      pushRecentPracticeKey(`sudoku-${sz}`, gen.given.join(','));
      setPracticePuzzle(gen);
      setBoard([...gen.given]);
    }
  }

  function reset() {
    try { window.sessionStorage.removeItem(timerStorageKey); } catch { /* ignore */ }
    const gen = generateSudokuPractice({ size: activeSize, exclude: getRecentPracticeKeys(`sudoku-${activeSize}`) });
    pushRecentPracticeKey(`sudoku-${activeSize}`, gen.given.join(','));
    setIdx((v) => v + 1);
    setPracticePuzzle(gen);
    setBoard([...gen.given]);
    setSelected(null);
    setCheckedCells(null);
    setFeedback('');
    setElapsedSec(0);
    setFinished(null);
  }

  const conflicts = findSudokuConflicts(board, activeSize);

  if (loadingDaily) {
    return (
      <div className="panel game-stage" style={{ textAlign: 'center', padding: 48 }}>
        <p className="muted">Loading today&apos;s puzzle...</p>
      </div>
    );
  }

  if (!gridSize) {
    return (
      <div className="tp-lobby-wrap" style={{ gridTemplateColumns: '1fr' }}>
        <div className="tp-lobby-main">
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ fontSize: '1.25rem', margin: '0 0 4px' }}>Choose Sudoku Grid</h3>
            <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              Pick 4×4 Mini (Daily &amp; Quick), 6×6 Medium, or 9×9 Classic Sudoku.
            </p>
          </div>
          <div className="tp-lobby-cards">
            <button type="button" className="tp-lobby-card is-bot" onClick={() => startSize(4)}>
              <div>
                <div className="tp-lobby-card-title">4×4 Mini (1–4)</div>
                <div className="tp-lobby-card-sub">2×2 boxes · Daily Challenge &amp; quick practice</div>
              </div>
              <div className="tp-lobby-card-right">
                <Icon name="nav-daily" size={28} alt="" />
                <span className="tp-lobby-play-tag">Play ›</span>
              </div>
            </button>
            <button type="button" className="tp-lobby-card is-pass" onClick={() => startSize(6)}>
              <div>
                <div className="tp-lobby-card-title">6×6 Medium (1–6)</div>
                <div className="tp-lobby-card-sub">2×3 boxes · Balanced medium grid</div>
              </div>
              <div className="tp-lobby-card-right">
                <Icon name="cat-logic" size={28} alt="" />
                <span className="tp-lobby-play-tag">Play ›</span>
              </div>
            </button>
            <button type="button" className="tp-lobby-card is-online" onClick={() => startSize(9)}>
              <div>
                <div className="tp-lobby-card-title">9×9 Classic (1–9)</div>
                <div className="tp-lobby-card-sub">3×3 boxes · Full classic Sudoku puzzle</div>
              </div>
              <div className="tp-lobby-card-right">
                <Icon name="stat-best" size={28} alt="" />
                <span className="tp-lobby-play-tag">Play ›</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const cellPx = activeSize === 9 ? 36 : activeSize === 6 ? 46 : 62;
  const boxRows = activeSize === 9 ? 3 : 2;
  const boxCols = activeSize === 4 ? 2 : 3;

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, fontSize: '0.82rem', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.75rem' }} onClick={() => setGridSize(null)}>
            ← Sizes
          </button>
          <span className="badge badge-lime">
            {isLive ? 'Daily 4×4' : `${activeSize}×${activeSize} Practice`}
          </span>
          <button type="button" className="btn btn-secondary btn-sm" style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.75rem' }} onClick={reset}>
            {isLive ? 'Practice Fresh' : 'New Board'}
          </button>
        </div>
        <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--lime)', fontWeight: 700 }} aria-label="Elapsed time">
          {formatTimer(elapsedSec)}
        </span>
      </div>
      <HintTokenButton
        slug="sudoku-mini"
        resetKey={`${activeSize}:${idx}`}
        disabled={Boolean(finished)}
        getClue={async () => {
          if (isLive) {
            const serverClue = await fetchDailyHint('sudoku-mini', 1, []);
            if (serverClue) return serverClue;
            return 'Check rows and 2×2 boxes for missing digits 1–4.';
          }
          const emptyIdx = board.findIndex((v, ci) => givenBoard[ci] === 0 && v !== localPuzzle.solution[ci]);
          if (emptyIdx === -1) return 'All cells look complete!';
          const r = Math.floor(emptyIdx / activeSize) + 1;
          const c = (emptyIdx % activeSize) + 1;
          return `Row ${r}, Col ${c} is ${localPuzzle.solution[emptyIdx]}`;
        }}
      />
      <div
        data-snapshot-board="sudoku"
        data-snapshot-size={activeSize}
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${activeSize}, minmax(0, ${cellPx}px))`,
          gap: activeSize === 9 ? 3 : 6,
          justifyContent: 'center',
          marginBottom: 18
        }}
      >
        {board.map((val, i) => {
          const r = Math.floor(i / activeSize);
          const c = i % activeSize;
          const isGiven = givenBoard[i] !== 0;
          const isSel = selected === i;
          const checkState = checkedCells?.[i];
          const isWrongCheck = !isGiven && checkState === 'wrong';
          const isCorrectCheck = !isGiven && checkState === 'correct';
          const boxTop = r > 0 && r % boxRows === 0;
          const boxLeft = c > 0 && c % boxCols === 0;
          return (
            <button
              key={i}
              type="button"
              data-cell-val={val || ''}
              onClick={() => !isGiven && setSelected(i)}
              style={{
                width: '100%',
                aspectRatio: '1 / 1',
                maxWidth: cellPx,
                borderRadius: activeSize === 9 ? 6 : 10,
                border: isWrongCheck ? '2px solid var(--danger)' : isCorrectCheck ? '2px solid var(--lime)' : isSel ? '2px solid var(--lime)' : '1px solid var(--border-strong)',
                borderTopColor: !isWrongCheck && !isCorrectCheck && !isSel && boxTop ? 'rgba(0, 229, 255, 0.55)' : undefined,
                borderLeftColor: !isWrongCheck && !isCorrectCheck && !isSel && boxLeft ? 'rgba(0, 229, 255, 0.55)' : undefined,
                background: isGiven ? '#1c1f1f' : isWrongCheck ? 'rgba(248, 113, 113, 0.18)' : isCorrectCheck ? 'rgba(197, 243, 106, 0.16)' : isSel ? 'var(--lime-dim)' : 'var(--bg)',
                color: isGiven ? 'var(--text)' : isWrongCheck ? 'var(--danger)' : 'var(--lime)',
                fontSize: activeSize === 9 ? '1rem' : activeSize === 6 ? '1.15rem' : '1.35rem',
                fontWeight: 700,
                padding: 0
              }}
            >
              {val || ''}
            </button>
          );
        })}
      </div>

      {!finished && (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          {Array.from({ length: activeSize }, (_, idxNum) => idxNum + 1).map((d) => (
            <button key={d} type="button" className="btn btn-secondary" onClick={() => placeDigit(d)} style={{ minWidth: activeSize === 9 ? 42 : 52, padding: activeSize === 9 ? '0 10px' : undefined }}>
              {d}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              if (selected === null || givenBoard[selected] !== 0 || finished) return;
              const next = [...board];
              next[selected] = 0;
              setBoard(next);
            }}
            style={{ minWidth: 72 }}
          >
            Erase
          </button>
          {isLive ? (
            <button type="button" className="btn btn-primary" onClick={submitLiveBoard} disabled={submitting}>
              {submitting ? 'Checking…' : 'Submit Grid'}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={checkPracticeBoard}>
              Check Grid
            </button>
          )}
        </div>
      )}
      {feedback && <p style={{ color: 'var(--amber)', marginTop: 10 }}>{feedback}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          initialModalOpen={!finished.restored}
          shareText={`TRENDPLAY · Sudoku Mini Solved · Score ${finished.score}`}
          onRestart={reset}
        />
      )}
    </div>
  );
}

const EQUATIONS = ['12+34=46', '25-11=14', '6*7+3=45', '48-16=32', '15+24=39'];

/**
 * Safe arithmetic expression validator (NO eval / Function constructor).
 * Supports single left-hand operators +, -, * and exact equality check.
 */
function isValidEquation(eq) {
  if (!/^[0-9+\-*=]{8}$/.test(eq)) return false;
  const parts = eq.split('=');
  if (parts.length !== 2 || !/^\d+$/.test(parts[1])) return false;
  const rhs = Number(parts[1]);
  const tokens = parts[0].match(/(\d+|[+\-*])/g);
  if (!tokens || tokens.length < 3 || tokens.join('') !== parts[0]) return false;
  // Evaluate * first, then + and -
  const nums = [Number(tokens[0])];
  const ops = [];
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i];
    const n = Number(tokens[i + 1]);
    if (Number.isNaN(n)) return false;
    if (op === '*') nums[nums.length - 1] *= n;
    else {
      ops.push(op);
      nums.push(n);
    }
  }
  let lhs = nums[0];
  for (let i = 0; i < ops.length; i++) {
    lhs = ops[i] === '+' ? lhs + nums[i + 1] : lhs - nums[i + 1];
  }
  return lhs === rhs;
}

export function NumberWordleGame() {
  const [idx, setIdx] = useState(0);
  const [practiceTarget, setPracticeTarget] = useState(() =>
    generateNumberWordlePractice({ exclude: getRecentPracticeKeys('number-wordle') })
  );
  const target = practiceTarget;
  const [liveDaily, setLiveDaily] = useState(null);
  const [dailyReady, setDailyReady] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [guesses, setGuesses] = useState([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [finished, setFinished] = useState(null);

  useEffect(() => {
    let mounted = true;
    fetchLiveDailyPuzzle('number-wordle').then((res) => {
      if (!mounted || !res?.puzzle) return;
      setLiveDaily(res);
      if (res.session) {
        setSessionId(res.session.sessionId);
        const restored = (res.session.attempts || []).map((a) => ({
          eq: String(a.submission_payload?.guess || ''),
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

  useEffect(() => {
    if (finished) return undefined;
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'Backspace') e.preventDefault();
      if (e.key === 'Backspace') {
        setInput((prev) => prev.slice(0, -1));
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        setInput((prev) => (prev.length < 4 ? prev + e.key : prev));
      } else if (e.key === 'Enter' && input.length === 4 && !submitting) {
        e.preventDefault();
        submit(e);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  async function submit(e) {
    if (e?.preventDefault) e.preventDefault();
    const eq = input.replace(/\s+/g, '');
    if (!isValidEquation(eq)) {
      setError('Enter a mathematically valid 8-char equation (e.g., 10+22=32).');
      return;
    }
    setError('');

    if (liveDaily && idx === 0) {
      setSubmitting(true);
      try {
        const res = await submitLiveDailyAttempt('number-wordle', eq, sessionId, { guestAttemptsUsed: guesses.length });
        setSessionId(res.sessionId);
        const next = [...guesses, { eq, marks: res.evaluation.marks }];
        setGuesses(next);
        setInput('');
        if (res.completed) {
          recordLocalGameResult({ slug: 'number-wordle', won: res.won, score: res.score || 0 });
          setFinished({ won: res.won, score: res.score || 0, answer: res.answer });
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const marks = Array(8).fill('absent');
    const rem = {};
    for (let i = 0; i < 8; i++) {
      if (eq[i] === target[i]) marks[i] = 'correct';
      else rem[target[i]] = (rem[target[i]] || 0) + 1;
    }
    for (let i = 0; i < 8; i++) {
      if (marks[i] === 'correct') continue;
      if (rem[eq[i]] > 0) {
        marks[i] = 'present';
        rem[eq[i]]--;
      }
    }
    const next = [...guesses, { eq, marks }];
    setGuesses(next);
    setInput('');
    const won = eq === target;
    if (won || next.length >= 6) {
      const score = won ? (7 - next.length) * 210 : 0;
      recordLocalGameResult({ slug: 'number-wordle', won, score });
      setFinished({ won, score, answer: target });
    }
  }

  const keyColors = useMemo(() => {
    const rank = { absent: 1, present: 2, correct: 3 };
    const map = {};
    for (const g of guesses) {
      for (let i = 0; i < g.eq.length; i++) {
        const ch = g.eq[i];
        const m = g.marks[i];
        if (!map[ch] || rank[m] > rank[map[ch]]) map[ch] = m;
      }
    }
    return map;
  }, [guesses]);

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
        <span className="badge badge-lime">
          {liveDaily && idx === 0 ? 'Daily Challenge' : 'Practice Mode'}
        </span>
      </div>
      <HintTokenButton
        slug="number-wordle"
        resetKey={idx}
        disabled={Boolean(finished)}
        getClue={async (step = 1) => {
          if (liveDaily && idx === 0) {
            const serverClue = await fetchDailyHint('number-wordle', step, guesses.map((g) => g.eq));
            if (serverClue) return serverClue;
            return 'Equation uses standard +, -, or * with a two-digit result.';
          }
          const ops = target.split('').filter((c) => '+-*/'.includes(c));
          if (step === 1) return `Operator(s) used: ${ops.join(' and ')}`;
          return `Position 1 is "${target[0]}" and result ends in "${target[target.length - 1]}"`;
        }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
        {Array.from({ length: 6 }).map((_, r) => {
          const entry = guesses[r];
          const isCurrent = !finished && r === guesses.length;
          return (
            <div key={r} className="tile-row" style={{ gap: 'min(6px, 1.2vw)' }}>
              {Array.from({ length: 8 }).map((__, c) => (
                <div
                  key={c}
                  className={`tile ${entry ? `tile-${entry.marks[c]}` : ''}`}
                  style={{
                    width: 'clamp(30px, 9.2vw, 42px)',
                    height: 'clamp(36px, 10.5vw, 46px)',
                    fontSize: 'clamp(0.9rem, 3.2vw, 1.08rem)',
                    borderColor: isCurrent && input[c] ? 'var(--cyan)' : undefined
                  }}
                >
                  {entry ? entry.eq[c] : isCurrent ? (input[c] || '') : ''}
                </div>
              ))}
            </div>
          );
        })}
      </div>
      {!finished && (
        <div className="qwerty-board" style={{ maxWidth: 420 }}>
          {[['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['+', '-', '*', '=', '⌫', 'ENTER']].map((row, ri) => (
            <div key={ri} className="qwerty-row" style={{ gap: 5 }}>
              {row.map((key) => {
                const state = keyColors[key];
                const isAction = key === 'ENTER' || key === '⌫';
                return (
                  <button
                    key={key}
                    type="button"
                    className={`qwerty-key ${isAction ? 'qwerty-key-wide' : ''} ${state ? `qwerty-key-${state}` : ''} ${key === 'ENTER' ? 'btn-primary' : ''}`}
                    style={{ maxWidth: isAction ? 76 : 40 }}
                    disabled={key === 'ENTER' && (submitting || input.length !== 8)}
                    onClick={() => {
                      if (key === '⌫') setInput((prev) => prev.slice(0, -1));
                      else if (key === 'ENTER') submit();
                      else setInput((prev) => (prev.length < 8 ? prev + key : prev));
                    }}
                  >
                    {key === 'ENTER' && submitting ? '…' : key}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
      {error && <p style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer || target}
          initialModalOpen={!finished.restored}
          shareText={`TRENDPLAY · Number Wordle · ${finished.won ? `${guesses.length}/6` : 'X/6'} · Score ${finished.score}`}
          onRestart={() => {
            const nextEq = generateNumberWordlePractice({ exclude: getRecentPracticeKeys('number-wordle') });
            pushRecentPracticeKey('number-wordle', nextEq);
            setPracticeTarget(nextEq);
            setIdx((i) => i + 1);
            setGuesses([]);
            setInput('');
            setFinished(null);
          }}
        />
      )}
    </div>
  );
}
