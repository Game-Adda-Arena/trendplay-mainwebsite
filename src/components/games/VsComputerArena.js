'use client';

import { useState, useEffect, useRef } from 'react';
import {
  AI_WORD_POOL,
  AI_EMOJI_CHALLENGES,
  AI_FLAG_CHALLENGES,
  scoreWordTiles,
  scoreLockCode,
  pickNextShabdBotGuess,
  pickNextLockBotGuess,
  pickQuizBotAnswer,
  getQuizBotProfile,
  getBotIntervalMs,
  rollBotReactionMs
} from '@/lib/computerOpponents';
import { SHABD_MAX_ATTEMPTS, isValidFiveLetterWord } from '@/lib/fiveLetterDictionary';
import { recordLocalGameResult } from '@/lib/storage';
import GameResultBanner from './GameResultBanner';

const DIFFICULTIES = ['easy', 'medium', 'hard'];

export default function VsComputerArena({ slug }) {
  const [difficulty, setDifficulty] = useState('medium');
  const [matchLength, setMatchLength] = useState(slug === 'shabd-guess' ? 5 : 3);
  const [started, setStarted] = useState(false);

  const [round, setRound] = useState(1);
  const [playerScore, setPlayerScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [roundLog, setRoundLog] = useState([]);
  const [matchFinished, setMatchFinished] = useState(false);

  // Per-round challenge state
  const [target, setTarget] = useState('');
  const [quizItem, setQuizItem] = useState(null);
  const [playerAttempts, setPlayerAttempts] = useState([]);
  const [botAttempts, setBotAttempts] = useState([]);
  const [duelPhase, setDuelPhase] = useState('player_sets'); // player_sets | bot_guessing | bot_sets | done
  const [playerSecret, setPlayerSecret] = useState('');
  const [secretInput, setSecretInput] = useState('');
  const [guessInput, setGuessInput] = useState('');
  const [error, setError] = useState('');
  const [roundDone, setRoundDone] = useState(null); // { winner: 'player'|'bot'|'draw', note }

  // Reaction speed state
  const [rxPhase, setRxPhase] = useState('idle');
  const rxStartRef = useRef(0);
  const rxTimerRef = useRef(null);
  const botTimerRef = useRef(null);
  const botAttemptsRef = useRef([]);
  const playerAttemptsRef = useRef([]);

  useEffect(() => {
    botAttemptsRef.current = botAttempts;
  }, [botAttempts]);

  useEffect(() => {
    playerAttemptsRef.current = playerAttempts;
  }, [playerAttempts]);

  useEffect(() => {
    return () => {
      clearTimeout(rxTimerRef.current);
      clearTimeout(botTimerRef.current);
    };
  }, []);

  function initRound(roundNum) {
    clearTimeout(rxTimerRef.current);
    clearTimeout(botTimerRef.current);
    setPlayerAttempts([]);
    setBotAttempts([]);
    setPlayerSecret('');
    setSecretInput('');
    setDuelPhase('player_sets');
    setGuessInput('');
    setError('');
    setRoundDone(null);
    setRxPhase('idle');

    if (slug === 'shabd-guess') {
      const pick = AI_WORD_POOL[(roundNum * 13 + Math.floor(Math.random() * AI_WORD_POOL.length)) % AI_WORD_POOL.length];
      setTarget(pick);
    } else if (slug === 'lock-code') {
      setTarget(String(Math.floor(Math.random() * 10000)).padStart(4, '0'));
    } else if (slug === 'emoji-film') {
      setQuizItem(AI_EMOJI_CHALLENGES[(roundNum - 1 + Math.floor(Math.random() * 3)) % AI_EMOJI_CHALLENGES.length]);
    } else if (slug === 'flag-guess') {
      setQuizItem(AI_FLAG_CHALLENGES[(roundNum - 1 + Math.floor(Math.random() * 3)) % AI_FLAG_CHALLENGES.length]);
    }
  }

  // Autonomous timed bot turns when bot is guessing the player's secret
  useEffect(() => {
    if (!started || matchFinished || roundDone || duelPhase !== 'bot_guessing' || !playerSecret) return undefined;
    if (slug !== 'shabd-guess' && slug !== 'lock-code') return undefined;

    const maxBotTries = slug === 'shabd-guess' ? SHABD_MAX_ATTEMPTS : 8;
    const intervalMs = getBotIntervalMs(difficulty);

    botTimerRef.current = setInterval(() => {
      const currentBot = botAttemptsRef.current;
      if (currentBot.length >= maxBotTries) return;

      if (slug === 'shabd-guess') {
        const botGuess = pickNextShabdBotGuess({ history: currentBot, difficulty });
        const bMarks = scoreWordTiles(botGuess, playerSecret);
        const nextB = [...currentBot, { guess: botGuess, marks: bMarks }];
        botAttemptsRef.current = nextB;
        setBotAttempts(nextB);

        if (botGuess === playerSecret || nextB.length >= maxBotTries) {
          clearInterval(botTimerRef.current);
          setDuelPhase('bot_sets');
        }
      } else {
        const botGuess = pickNextLockBotGuess({ history: currentBot, difficulty });
        const bRes = scoreLockCode(botGuess, playerSecret);
        const bMarks = scoreWordTiles(botGuess, playerSecret);
        const nextB = [...currentBot, { guess: botGuess, marks: bMarks, ...bRes }];
        botAttemptsRef.current = nextB;
        setBotAttempts(nextB);

        if (bRes.exact === 4 || nextB.length >= maxBotTries) {
          clearInterval(botTimerRef.current);
          setDuelPhase('bot_sets');
        }
      }
    }, intervalMs);

    return () => clearInterval(botTimerRef.current);
  }, [started, round, duelPhase, playerSecret, roundDone, matchFinished, difficulty, slug]);

  // Trigger real bot think timer for quiz buzzer rounds
  useEffect(() => {
    if (!started || matchFinished || roundDone || !quizItem) return;
    if (slug !== 'emoji-film' && slug !== 'flag-guess') return;
    const { minDelayMs, maxDelayMs } = getQuizBotProfile(difficulty);
    const delay = minDelayMs + Math.random() * (maxDelayMs - minDelayMs);
    botTimerRef.current = setTimeout(() => {
      const ans = slug === 'emoji-film' ? quizItem.answer : quizItem.name;
      const botChoice = pickQuizBotAnswer({ options: quizItem.options, correctAnswer: ans, difficulty });
      if (botChoice === ans) {
        finishRound('bot', 300, 0, `Bot buzzed in with "${botChoice}"!`);
      } else {
        setBotAttempts((prev) => [...prev, { choice: botChoice, ok: false }]);
      }
    }, delay);
    return () => clearTimeout(botTimerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, round, quizItem, roundDone, matchFinished, difficulty]);

  function finishRound(winner, pDelta, bDelta, note) {
    clearTimeout(botTimerRef.current);
    clearTimeout(rxTimerRef.current);
    const nextP = playerScore + pDelta;
    const nextB = botScore + bDelta;
    setPlayerScore(nextP);
    setBotScore(nextB);
    setRoundDone({ winner, note, pDelta, bDelta });
    setRoundLog((prev) => [...prev, { round, winner, note }]);

    if (round >= matchLength) {
      setMatchFinished(true);
      recordLocalGameResult({ slug, won: nextP > nextB, score: nextP, meta: { mode: 'vs-computer', difficulty } });
    }
  }

  function startMatch() {
    setRound(1);
    setPlayerScore(0);
    setBotScore(0);
    setRoundLog([]);
    setMatchFinished(false);
    setStarted(true);
    initRound(1);
  }

  function nextRound() {
    const nr = round + 1;
    setRound(nr);
    initRound(nr);
  }

  function handleSetSecret(e) {
    e.preventDefault();
    const val = secretInput.trim().toUpperCase();
    if (slug === 'shabd-guess') {
      if (!/^[A-Z]{5}$/.test(val) || !isValidFiveLetterWord(val)) {
        setError('Enter a valid 5-letter word from the dictionary for the computer to guess.');
        return;
      }
    } else if (slug === 'lock-code') {
      if (!/^\d{4}$/.test(val)) {
        setError('Enter a 4-digit PIN (0–9) for the computer to crack.');
        return;
      }
    }
    setError('');
    setPlayerSecret(val);
    setDuelPhase('bot_guessing');
  }

  function resolveDuelRound(nextP) {
    const botSolved = slug === 'shabd-guess'
      ? botAttemptsRef.current.some((b) => b.guess === playerSecret)
      : botAttemptsRef.current.some((b) => b.exact === 4);
    const playerSolved = slug === 'shabd-guess'
      ? nextP.some((p) => p.guess === target)
      : nextP.some((p) => p.exact === 4);

    const maxTries = slug === 'shabd-guess' ? SHABD_MAX_ATTEMPTS : 8;
    const pPts = playerSolved ? Math.max(200, (maxTries + 2 - nextP.length) * 100) : 0;
    const bPts = botSolved ? Math.max(200, (maxTries + 2 - botAttemptsRef.current.length) * 100) : 0;
    setDuelPhase('done');
    if (pPts > bPts) finishRound('player', pPts, bPts, `You solved ${target} in ${nextP.length} vs Computer ${botSolved ? `${botAttemptsRef.current.length}` : 'X'}.`);
    else if (bPts > pPts) finishRound('bot', pPts, bPts, `Computer solved ${playerSecret} in ${botAttemptsRef.current.length} vs You ${playerSolved ? nextP.length : 'X'} (${target}).`);
    else finishRound('draw', pPts, bPts, `Tie! Target was ${target}.`);
  }

  function handleWordSubmit(e) {
    e.preventDefault();
    if (roundDone || duelPhase !== 'bot_sets' || playerAttempts.length >= SHABD_MAX_ATTEMPTS) return;
    const g = guessInput.trim().toUpperCase();
    if (!/^[A-Z]{5}$/.test(g)) {
      setError('Enter a valid 5-letter word.');
      return;
    }
    if (!isValidFiveLetterWord(g)) {
      setError('Not in word list.');
      return;
    }
    setError('');
    const pMarks = scoreWordTiles(g, target);
    const nextP = [...playerAttempts, { guess: g, marks: pMarks }];
    playerAttemptsRef.current = nextP;
    setPlayerAttempts(nextP);
    setGuessInput('');

    if (g === target || nextP.length >= SHABD_MAX_ATTEMPTS) {
      resolveDuelRound(nextP);
    }
  }

  function handleLockSubmit(e) {
    e.preventDefault();
    if (roundDone || duelPhase !== 'bot_sets' || playerAttempts.length >= 8) return;
    const g = guessInput.trim();
    if (!/^\d{4}$/.test(g)) {
      setError('Enter exactly 4 digits (0–9).');
      return;
    }
    setError('');
    const pRes = scoreLockCode(g, target);
    const pMarks = scoreWordTiles(g, target);
    const nextP = [...playerAttempts, { guess: g, marks: pMarks, ...pRes }];
    playerAttemptsRef.current = nextP;
    setPlayerAttempts(nextP);
    setGuessInput('');

    if (pRes.exact === 4 || nextP.length >= 8) {
      resolveDuelRound(nextP);
    }
  }

  function handleQuizPick(opt) {
    if (roundDone || !quizItem) return;
    if (playerAttempts.some((a) => a.choice === opt)) return;
    const ans = slug === 'emoji-film' ? quizItem.answer : quizItem.name;
    if (opt === ans) {
      finishRound('player', 300, 0, `Correct! "${ans}"`);
    } else {
      const nextWrong = [...playerAttempts, { choice: opt, ok: false }];
      setPlayerAttempts(nextWrong);
      if (nextWrong.length >= 2) {
        finishRound('bot', 0, 150, `Out of tries! Answer was "${ans}".`);
      } else {
        setError(`Not "${opt}" — 1 try left before the bot steals!`);
      }
    }
  }

  function handleReactionTap() {
    if (roundDone) return;
    if (rxPhase === 'idle') {
      setRxPhase('waiting');
      rxTimerRef.current = setTimeout(() => {
        rxStartRef.current = performance.now();
        setRxPhase('ready');
      }, 1200 + Math.random() * 2000);
      return;
    }
    if (rxPhase === 'waiting') {
      clearTimeout(rxTimerRef.current);
      setRxPhase('idle');
      const botMs = rollBotReactionMs(difficulty);
      finishRound('bot', 0, 250, `False start! Bot clocked ${botMs} ms.`);
      return;
    }
    if (rxPhase === 'ready') {
      const pMs = Math.round(performance.now() - rxStartRef.current);
      const bMs = rollBotReactionMs(difficulty);
      setRxPhase('idle');
      if (pMs < bMs) finishRound('player', 300, 100, `You: ${pMs} ms vs Bot: ${bMs} ms`);
      else if (pMs > bMs) finishRound('bot', 100, 300, `You: ${pMs} ms vs Bot: ${bMs} ms`);
      else finishRound('draw', 150, 150, `Dead heat! Both ${pMs} ms`);
    }
  }

  if (!started) {
    return (
      <div className="panel game-stage">
        <div className="game-badges" style={{ marginBottom: 10 }}>
          <span className="badge badge-lime">Play vs Computer</span>
          <span className="badge">Real Logic Bot</span>
        </div>
        <h2 style={{ fontSize: '1.4rem', marginBottom: 6 }}>Configure Bot Match</h2>
        <p className="muted" style={{ fontSize: '0.9rem', marginBottom: 18 }}>
          Compete against a difficulty-scaled AI that follows genuine game rules on every turn.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 18 }}>
          <div>
            <label className="muted" style={{ fontSize: '0.82rem', display: 'block', marginBottom: 6 }}>Difficulty</label>
            <div style={{ display: 'flex', gap: 6 }}>
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`pill${difficulty === d ? ' active' : ''}`}
                  style={{ minHeight: 40, padding: '0 14px', textTransform: 'capitalize' }}
                  onClick={() => setDifficulty(d)}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="muted" style={{ fontSize: '0.82rem', display: 'block', marginBottom: 6 }}>
              {slug === 'shabd-guess' ? 'Words per Match' : 'Rounds'}
            </label>
            <select className="input" value={matchLength} onChange={(e) => setMatchLength(Number(e.target.value))}>
              {slug === 'shabd-guess' ? (
                <>
                  <option value={1}>1 Word (Quick Duel)</option>
                  <option value={3}>3 Words</option>
                  <option value={5}>5-Word Match</option>
                </>
              ) : (
                <>
                  <option value={3}>3 Rounds</option>
                  <option value={5}>5 Rounds</option>
                </>
              )}
            </select>
          </div>
        </div>

        <button type="button" className="btn btn-primary" onClick={startMatch}>
          Start vs Computer ({difficulty.toUpperCase()})
        </button>
      </div>
    );
  }

  return (
    <div className="panel game-stage">
      {/* Live Scoreboard */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 10, alignItems: 'center', marginBottom: 18, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
        <div style={{ textAlign: 'left' }}>
          <div className="muted" style={{ fontSize: '0.76rem', textTransform: 'uppercase' }}>You</div>
          <div className="stat-value" style={{ fontSize: '1.5rem' }}>{playerScore}</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <span className="badge badge-lime">Round {round}/{matchLength}</span>
          <div className="muted" style={{ fontSize: '0.74rem', marginTop: 4, textTransform: 'uppercase' }}>{difficulty} bot</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="muted" style={{ fontSize: '0.76rem', textTransform: 'uppercase' }}>Computer</div>
          <div className="stat-value" style={{ fontSize: '1.5rem', color: 'var(--text)' }}>{botScore}</div>
        </div>
      </div>

      {/* SHABD GUESS VS BOT (Setter vs Guesser) */}
      {slug === 'shabd-guess' && (
        <div>
          {duelPhase === 'player_sets' && (
            <form onSubmit={handleSetSecret} style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 380, margin: '0 auto 16px' }}>
              <div className="muted" style={{ fontSize: '0.88rem' }}>
                <strong>Turn 1:</strong> Set a secret 5-letter word for the Computer to guess.
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="input" maxLength={5} value={secretInput} onChange={(e) => setSecretInput(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())} placeholder="YOUR SECRET WORD" />
                <button type="submit" className="btn btn-primary">Set Word</button>
              </div>
            </form>
          )}

          {duelPhase !== 'player_sets' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 16 }}>
              <div>
                <div className="muted" style={{ fontSize: '0.8rem', marginBottom: 6 }}>
                  Computer Guessing Your Word ({playerSecret})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {botAttempts.map((a, i) => (
                    <div key={i} className="tile-row" style={{ justifyContent: 'flex-start' }}>
                      {a.marks.map((m, c) => (
                        <div key={c} className={`tile tile-${m}`} style={{ width: 38, height: 42, fontSize: '0.95rem' }}>
                          {a.guess[c]}
                        </div>
                      ))}
                    </div>
                  ))}
                  {duelPhase === 'bot_guessing' && botAttempts.length === 0 && (
                    <p className="muted" style={{ fontSize: '0.82rem' }}>Computer is thinking...</p>
                  )}
                </div>
              </div>
              <div>
                <div className="muted" style={{ fontSize: '0.8rem', marginBottom: 6 }}>
                  {duelPhase === 'bot_guessing' ? 'Turn 2 unlocks after Computer finishes' : 'Turn 2: Your Guesses (Computer’s Word)'}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {playerAttempts.map((a, i) => (
                    <div key={i} className="tile-row" style={{ justifyContent: 'flex-start' }}>
                      {a.guess.split('').map((ch, c) => (
                        <div key={c} className={`tile tile-${a.marks[c]}`} style={{ width: 38, height: 42, fontSize: '1rem' }}>{ch}</div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {duelPhase === 'bot_sets' && !roundDone && (
            <form onSubmit={handleWordSubmit} style={{ display: 'flex', gap: 10 }}>
              <input className="input" maxLength={5} value={guessInput} onChange={(e) => setGuessInput(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())} placeholder="Guess Computer's 5-letter word" />
              <button type="submit" className="btn btn-primary">Guess</button>
            </form>
          )}
        </div>
      )}

      {/* LOCK CODE VS BOT (Setter vs Guesser + Colored Digit Tiles) */}
      {slug === 'lock-code' && (
        <div>
          {duelPhase === 'player_sets' && (
            <form onSubmit={handleSetSecret} style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 380, margin: '0 auto 16px' }}>
              <div className="muted" style={{ fontSize: '0.88rem' }}>
                <strong>Turn 1:</strong> Set a secret 4-digit PIN for the Computer to crack.
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="input" inputMode="numeric" maxLength={4} value={secretInput} onChange={(e) => setSecretInput(e.target.value.replace(/\D/g, ''))} placeholder="0000" />
                <button type="submit" className="btn btn-primary">Set PIN</button>
              </div>
            </form>
          )}

          {duelPhase !== 'player_sets' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 16 }}>
              <div>
                <div className="muted" style={{ fontSize: '0.8rem', marginBottom: 6 }}>
                  Computer Cracking Your PIN ({playerSecret})
                </div>
                {botAttempts.map((a, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {a.guess.split('').map((d, di) => (
                        <div key={di} className={`tile tile-${a.marks?.[di] || 'absent'}`} style={{ width: 32, height: 36, fontSize: '0.95rem' }}>{d}</div>
                      ))}
                    </div>
                    <span className="muted" style={{ fontSize: '0.78rem' }}>{a.exact} exact / {a.present} near</span>
                  </div>
                ))}
              </div>
              <div>
                <div className="muted" style={{ fontSize: '0.8rem', marginBottom: 6 }}>
                  {duelPhase === 'bot_guessing' ? 'Turn 2 unlocks after Computer finishes' : 'Turn 2: Your Guesses (Computer’s PIN)'}
                </div>
                {playerAttempts.map((a, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {a.guess.split('').map((d, di) => (
                        <div key={di} className={`tile tile-${a.marks?.[di] || 'absent'}`} style={{ width: 32, height: 36, fontSize: '0.95rem' }}>{d}</div>
                      ))}
                    </div>
                    <span style={{ fontSize: '0.8rem' }}>
                      <strong style={{ color: 'var(--lime)' }}>{a.exact} exact</strong> / {a.present} near
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {duelPhase === 'bot_sets' && !roundDone && (
            <form onSubmit={handleLockSubmit} style={{ display: 'flex', gap: 10 }}>
              <input className="input" inputMode="numeric" maxLength={4} value={guessInput} onChange={(e) => setGuessInput(e.target.value.replace(/\D/g, ''))} placeholder="Crack Computer's 4-digit PIN" />
              <button type="submit" className="btn btn-primary">Crack</button>
            </form>
          )}
        </div>
      )}

      {/* EMOJI FILM / FLAG GUESS VS BOT */}
      {(slug === 'emoji-film' || slug === 'flag-guess') && quizItem && (
        <div style={{ textAlign: 'center' }}>
          {slug === 'emoji-film' ? (
            <div style={{ fontSize: '3rem', letterSpacing: '0.16em', margin: '12px 0 18px' }}>{quizItem.emojis}</div>
          ) : (
            <div style={{ width: 220, height: 136, margin: '0 auto 18px', borderRadius: 10, overflow: 'hidden', display: 'flex', flexDirection: quizItem.dir === 'h' ? 'column' : 'row' }}>
              {quizItem.stripes.map((c, i) => <div key={i} style={{ flex: 1, background: c }} />)}
            </div>
          )}
          {!roundDone && (
            <p className="muted" style={{ fontSize: '0.84rem', marginBottom: 10 }}>
              {botAttempts.length > 0 ? 'Bot guessed wrong! Your chance to steal.' : 'Computer is thinking...'}
            </p>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
            {quizItem.options.map((opt) => {
              const tried = playerAttempts.some((a) => a.choice === opt);
              return (
                <button
                  key={opt}
                  type="button"
                  className="btn btn-secondary"
                  style={tried ? { opacity: 0.45, borderColor: 'var(--danger)' } : undefined}
                  onClick={() => handleQuizPick(opt)}
                  disabled={Boolean(roundDone) || tried}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* REACTION SPEED VS BOT */}
      {slug === 'reaction-speed' && (
        <button
          type="button"
          onClick={handleReactionTap}
          disabled={Boolean(roundDone)}
          style={{
            width: '100%',
            minHeight: 180,
            borderRadius: 14,
            border: '1px solid var(--border-strong)',
            background: rxPhase === 'ready' ? 'var(--lime)' : '#141616',
            color: rxPhase === 'ready' ? '#080909' : 'var(--text)',
            fontFamily: 'var(--font-space-grotesk)',
            fontSize: '1.4rem',
            fontWeight: 700
          }}
        >
          {rxPhase === 'ready' ? 'STRIKE NOW!' : rxPhase === 'waiting' ? 'HOLD FOR NEON...' : 'TAP TO ARM DUEL'}
        </button>
      )}

      {error && <p style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}

      {roundDone && !matchFinished && (
        <div className="result-banner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <strong style={{ color: roundDone.winner === 'player' ? 'var(--lime)' : roundDone.winner === 'bot' ? 'var(--danger)' : 'var(--amber)' }}>
              {roundDone.winner === 'player' ? 'Round Won!' : roundDone.winner === 'bot' ? 'Computer Won Round' : 'Draw'}
            </strong>
            <div className="muted" style={{ fontSize: '0.88rem' }}>{roundDone.note}</div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={nextRound}>Next Round →</button>
        </div>
      )}

      {matchFinished && (
        <div>
          {roundLog.length > 0 && (
            <div style={{ marginTop: 14, marginBottom: 12, padding: 12, borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)' }}>
              <div className="muted" style={{ fontSize: '0.78rem', textTransform: 'uppercase', marginBottom: 6 }}>Round-by-Round Log</div>
              {roundLog.map((r) => (
                <div key={r.round} style={{ fontSize: '0.84rem', marginBottom: 4 }}>
                  <strong>R{r.round}:</strong> {r.note}
                </div>
              ))}
            </div>
          )}
          <GameResultBanner
            won={playerScore > botScore}
            score={playerScore}
            answer={`Final: You ${playerScore} – ${botScore} Computer (${roundLog.filter((r) => r.winner === 'player').length}W)`}
            shareText={`TRENDPLAY · ${slug} vs ${difficulty.toUpperCase()} Bot · ${playerScore}-${botScore}`}
            onRestart={startMatch}
          />
        </div>
      )}
    </div>
  );
}
