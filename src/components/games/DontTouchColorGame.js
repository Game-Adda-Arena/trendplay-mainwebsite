'use client';

import { useState, useEffect, useCallback } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { playSound } from '@/lib/sound';
import GameResultBanner from './GameResultBanner';

const COLORS = [
  { id: 'red', label: 'RED', hex: '#EF4444' },
  { id: 'cyan', label: 'CYAN', hex: '#00E5FF' },
  { id: 'magenta', label: 'PINK', hex: '#FF2EA6' },
  { id: 'lime', label: 'GREEN', hex: '#A3E635' },
  { id: 'amber', label: 'YELLOW', hex: '#F59E0B' },
  { id: 'purple', label: 'PURPLE', hex: '#A855F7' },
  { id: 'blue', label: 'BLUE', hex: '#3B82F6' }
];

const ROUND_MS = 3000;
const TOTAL_BLITZ_SECS = 10;
const MAX_LIVES = 3;

function shuffleColors() {
  const arr = [...COLORS];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function DontTouchColorGame() {
  const [started, setStarted] = useState(false);
  // phase: 'rule' -> 'countdown' -> 'color' -> 'play'
  const [phase, setPhase] = useState('rule');
  const [countdownNum, setCountdownNum] = useState(3);
  const [mode, setMode] = useState('avoid'); // 'avoid' = DON'T TOUCH, 'touch' = TOUCH
  const [tiles, setTiles] = useState(() => COLORS);
  const [targetColor, setTargetColor] = useState(() => COLORS[0]);
  const [blitzLeft, setBlitzLeft] = useState(TOTAL_BLITZ_SECS);
  const [roundMsLeft, setRoundMsLeft] = useState(ROUND_MS);
  const [lives, setLives] = useState(MAX_LIVES);
  const [score, setScore] = useState(0);
  const [roundNum, setRoundNum] = useState(1);
  const [statusMsg, setStatusMsg] = useState('');
  const [finished, setFinished] = useState(null);

  const endGame = useCallback((finalScore, reason) => {
    const won = finalScore >= 400;
    recordLocalGameResult({ slug: 'dont-touch-color', won, score: finalScore });
    setFinished({ won, score: finalScore, reason });
  }, []);

  const setupRound = useCallback((nextRoundNum) => {
    const nextTiles = shuffleColors();
    const nextTarget = nextTiles[Math.floor(Math.random() * nextTiles.length)];
    const nextMode = Math.random() < 0.5 ? 'avoid' : 'touch';
    setTiles(nextTiles);
    setTargetColor(nextTarget);
    setMode(nextMode);
    setRoundNum(nextRoundNum);
    setCountdownNum(3);
    setRoundMsLeft(ROUND_MS);
    setPhase('rule');
  }, []);

  // Phase sequencer: rule (1s) -> countdown 3,2,1 (600ms each) -> color flash (900ms) -> play (3s)
  useEffect(() => {
    if (!started || finished) return undefined;
    if (phase === 'rule') {
      const id = setTimeout(() => setPhase('countdown'), 1000);
      return () => clearTimeout(id);
    }
    if (phase === 'countdown') {
      const id = setTimeout(() => {
        if (countdownNum > 1) {
          playSound('tap');
          setCountdownNum((n) => n - 1);
        } else {
          playSound('tap');
          setPhase('color');
        }
      }, 600);
      return () => clearTimeout(id);
    }
    if (phase === 'color') {
      const id = setTimeout(() => {
        setRoundMsLeft(ROUND_MS);
        setPhase('play');
      }, 900);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [started, finished, phase, countdownNum]);

  // Active play timer (only ticks during 'play' phase!)
  useEffect(() => {
    if (!started || finished || phase !== 'play') return undefined;
    const id = setInterval(() => {
      setRoundMsLeft((ms) => {
        if (ms <= 100) {
          playSound('wrong');
          setLives((lv) => {
            const nextLv = lv - 1;
            if (nextLv <= 0) {
              endGame(score, '3s Reflex Timeout — Out of lives!');
              return 0;
            }
            setStatusMsg('Too slow! -1 Life');
            setupRound(roundNum + 1);
            return nextLv;
          });
          return ROUND_MS;
        }
        return ms - 100;
      });
    }, 100);
    return () => clearInterval(id);
  }, [started, finished, phase, score, roundNum, endGame, setupRound]);

  // 10s Blitz clock (ticks only during 'play' phase)
  useEffect(() => {
    if (!started || finished || phase !== 'play') return undefined;
    const id = setInterval(() => {
      setBlitzLeft((t) => {
        if (t <= 1) {
          endGame(score, `10s Reflex Blitz Complete! (${roundNum} rounds)`);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [started, finished, phase, score, roundNum, endGame]);

  function startMatch() {
    setBlitzLeft(TOTAL_BLITZ_SECS);
    setLives(MAX_LIVES);
    setScore(0);
    setStatusMsg('');
    setFinished(null);
    setupRound(1);
    setStarted(true);
    playSound('tap');
  }

  function handleTileTap(color) {
    if (!started || finished || phase !== 'play') return;
    const isTarget = color.id === targetColor.id;
    const correct = mode === 'avoid' ? !isTarget : isTarget;

    if (!correct) {
      playSound('wrong');
      setLives((lv) => {
        const nextLv = lv - 1;
        if (nextLv <= 0) {
          endGame(score, mode === 'avoid' ? `Touched ${targetColor.label}!` : `Missed ${targetColor.label}!`);
          return 0;
        }
        setStatusMsg(mode === 'avoid' ? `Oops! Avoid ${targetColor.label}! -1 Life` : `Wrong! Needed ${targetColor.label}! -1 Life`);
        setupRound(roundNum + 1);
        return nextLv;
      });
      return;
    }

    playSound('correct');
    const bonus = Math.round((roundMsLeft / 1000) * 40);
    const gained = 120 + bonus;
    setScore((s) => s + gained);
    setStatusMsg(`Reflex Hit! +${gained} pts`);
    setupRound(roundNum + 1);
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <span className="badge badge-lime">Memory + 3s Reflex Blitz</span>
        <div style={{ display: 'flex', gap: 14, fontSize: '0.88rem', fontWeight: 700 }}>
          <span style={{ color: blitzLeft <= 3 ? '#FF5C7A' : 'var(--cyan)' }}>⏱ {blitzLeft}s</span>
          <span style={{ color: 'var(--amber)' }}>Score: {score}</span>
          <span style={{ color: lives <= 1 ? '#FF5C7A' : 'var(--lime)' }}>{'❤️'.repeat(lives)}</span>
        </div>
      </div>

      {!started ? (
        <div style={{ padding: '26px 12px' }}>
          <h2 style={{ margin: '0 0 8px' }}>Don&apos;t Touch The Color!</h2>
          <p className="muted" style={{ maxWidth: 460, margin: '0 auto 18px', fontSize: '0.92rem', lineHeight: 1.6 }}>
            Watch carefully: <strong>1) Rule</strong> (<em>DON&apos;T TOUCH</em> or <em>TOUCH</em>) → <strong>2) 3..2..1</strong> →{' '}
            <strong>3) Color Flash</strong> → <strong>4) Pure Color Tiles</strong>! Remember the rule and react within 3 seconds!
          </p>
          <button type="button" className="btn btn-primary" onClick={startMatch}>
            Start Reflex Blitz →
          </button>
        </div>
      ) : !finished ? (
        <div style={{ minHeight: 270, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          {phase === 'rule' && (
            <div style={{ padding: '32px 24px', borderRadius: 18, background: 'var(--bg)', border: `2px solid ${mode === 'avoid' ? '#FF2EA6' : '#00E5FF'}`, width: '100%', maxWidth: 420 }}>
              <div className="muted" style={{ fontSize: '0.78rem', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                Round {roundNum} · Remember the Rule
              </div>
              <div style={{ fontSize: 'clamp(1.8rem, 5vw, 2.5rem)', fontWeight: 900, color: mode === 'avoid' ? '#FF2EA6' : '#00E5FF', marginTop: 8 }}>
                {mode === 'avoid' ? "DON'T TOUCH!" : 'TOUCH ONLY!'}
              </div>
            </div>
          )}

          {phase === 'countdown' && (
            <div style={{ padding: '32px 24px', borderRadius: 18, background: 'var(--bg)', border: '2px solid var(--border-strong)', width: '100%', maxWidth: 420 }}>
              <div className="muted" style={{ fontSize: '0.82rem', marginBottom: 6 }}>Get Ready...</div>
              <div style={{ fontSize: '4rem', fontWeight: 900, color: '#C5F36A', lineHeight: 1 }}>{countdownNum}</div>
            </div>
          )}

          {phase === 'color' && (
            <div style={{ padding: '24px', borderRadius: 18, background: 'var(--bg)', border: '2px solid rgba(255,255,255,0.2)', width: '100%', maxWidth: 420 }}>
              <div className="muted" style={{ fontSize: '0.8rem', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                Target Color
              </div>
              <div
                style={{
                  width: 120,
                  height: 120,
                  margin: '0 auto',
                  borderRadius: 22,
                  background: targetColor.hex,
                  boxShadow: `0 0 36px ${targetColor.hex}88`,
                  border: '3px solid #FFFFFF'
                }}
              />
            </div>
          )}

          {phase === 'play' && (
            <div style={{ width: '100%', maxWidth: 500 }}>
              <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.1)', overflow: 'hidden', marginBottom: 16 }}>
                <div
                  style={{
                    height: '100%',
                    width: `${(roundMsLeft / ROUND_MS) * 100}%`,
                    background: roundMsLeft <= 1000 ? '#FF2EA6' : '#00E5FF',
                    transition: 'width 0.1s linear'
                  }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(88px, 1fr))', gap: 12 }}>
                {tiles.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleTileTap(c)}
                    aria-label={c.label}
                    style={{
                      minHeight: 82,
                      borderRadius: 16,
                      border: '2px solid rgba(255,255,255,0.25)',
                      background: c.hex,
                      cursor: 'pointer',
                      boxShadow: `0 8px 20px ${c.hex}44`,
                      transition: 'transform 0.1s ease'
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {statusMsg && (
            <p style={{ marginTop: 14, marginBottom: 0, fontWeight: 700, color: statusMsg.includes('Life') ? '#FF5C7A' : 'var(--lime)' }}>
              {statusMsg}
            </p>
          )}
        </div>
      ) : (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.reason}
          gameTitle="DON'T TOUCH THE COLOR"
          shareText={`TRENDPLAY · Don't Touch The Color\n🎨 ${finished.reason} · Score: ${finished.score}`}
          onRestart={startMatch}
        />
      )}
    </div>
  );
}
