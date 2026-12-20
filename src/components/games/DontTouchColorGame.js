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

const TOTAL_SECONDS = 180;
const ROUND_SECONDS = 5;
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
  const [tiles, setTiles] = useState(() => COLORS);
  const [forbidden, setForbidden] = useState(() => COLORS[0]);
  const [totalLeft, setTotalLeft] = useState(TOTAL_SECONDS);
  const [roundLeft, setRoundLeft] = useState(ROUND_SECONDS);
  const [lives, setLives] = useState(MAX_LIVES);
  const [score, setScore] = useState(0);
  const [roundNum, setRoundNum] = useState(1);
  const [statusMsg, setStatusMsg] = useState('');
  const [finished, setFinished] = useState(null);

  const nextPrompt = useCallback(() => {
    const nextTiles = shuffleColors();
    const nextForb = nextTiles[Math.floor(Math.random() * nextTiles.length)];
    setTiles(nextTiles);
    setForbidden(nextForb);
    setRoundLeft(ROUND_SECONDS);
    setRoundNum((r) => r + 1);
  }, []);

  const endGame = useCallback((finalScore, reason) => {
    const won = finalScore >= 500;
    recordLocalGameResult({ slug: 'dont-touch-color', won, score: finalScore });
    setFinished({ won, score: finalScore, reason });
  }, []);

  useEffect(() => {
    if (!started || finished) return undefined;
    const id = setInterval(() => {
      setTotalLeft((t) => {
        if (t <= 1) {
          endGame(score, '3-Minute Survival Complete!');
          return 0;
        }
        return t - 1;
      });
      setRoundLeft((r) => {
        if (r <= 1) {
          playSound('wrong');
          setLives((lv) => {
            const nextLv = lv - 1;
            if (nextLv <= 0) {
              endGame(score, 'Timed out — Out of lives!');
              return 0;
            }
            setStatusMsg('5s Timeout! -1 Life');
            nextPrompt();
            return nextLv;
          });
          return ROUND_SECONDS;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [started, finished, score, endGame, nextPrompt]);

  function startMatch() {
    const firstTiles = shuffleColors();
    setTiles(firstTiles);
    setForbidden(firstTiles[Math.floor(Math.random() * firstTiles.length)]);
    setTotalLeft(TOTAL_SECONDS);
    setRoundLeft(ROUND_SECONDS);
    setLives(MAX_LIVES);
    setScore(0);
    setRoundNum(1);
    setStatusMsg('');
    setFinished(null);
    setStarted(true);
    playSound('tap');
  }

  function handleTileTap(color) {
    if (!started || finished) return;
    if (color.id === forbidden.id) {
      playSound('wrong');
      endGame(score, `Touched ${forbidden.label}! Instant Game Over.`);
      return;
    }
    playSound('correct');
    const gained = 80 + roundLeft * 10;
    setScore((s) => s + gained);
    setStatusMsg(`Safe! +${gained} pts`);
    nextPrompt();
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <span className="badge badge-lime">3-Min Survival · 5s/Turn</span>
        <div style={{ display: 'flex', gap: 14, fontSize: '0.88rem', fontWeight: 700 }}>
          <span style={{ color: totalLeft <= 20 ? '#FF5C7A' : 'var(--cyan)' }}>
            ⏱ {String(Math.floor(totalLeft / 60)).padStart(2, '0')}:{String(totalLeft % 60).padStart(2, '0')}
          </span>
          <span style={{ color: 'var(--amber)' }}>Score: {score}</span>
          <span style={{ color: lives <= 1 ? '#FF5C7A' : 'var(--lime)' }}>Lives: {'❤️'.repeat(lives)}</span>
        </div>
      </div>

      {!started ? (
        <div style={{ padding: '26px 12px' }}>
          <h2 style={{ margin: '0 0 8px' }}>Don&apos;t Touch The Color!</h2>
          <p className="muted" style={{ maxWidth: 440, margin: '0 auto 18px', fontSize: '0.92rem', lineHeight: 1.6 }}>
            Survive for 3 minutes! Every round announces a <strong>Forbidden Color</strong>. Tap any OTHER color within{' '}
            <strong>5 seconds</strong> — touch the forbidden color and it&apos;s instant Game Over.
          </p>
          <button type="button" className="btn btn-primary" onClick={startMatch}>
            Start 3-Min Challenge →
          </button>
        </div>
      ) : !finished ? (
        <>
          <div style={{ padding: '14px 16px', borderRadius: 14, background: 'var(--bg)', border: `2px solid ${forbidden.hex}`, marginBottom: 18 }}>
            <div className="muted" style={{ fontSize: '0.76rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Round {roundNum} · {roundLeft}s left
            </div>
            <div style={{ fontSize: 'clamp(1.35rem, 3.5vw, 1.9rem)', fontWeight: 800, color: forbidden.hex, marginTop: 4 }}>
              DON&apos;T TOUCH {forbidden.label}!
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))', gap: 10, maxWidth: 520, margin: '0 auto' }}>
            {tiles.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleTileTap(c)}
                aria-label={`Tap ${c.label}`}
                style={{
                  minHeight: 74,
                  borderRadius: 14,
                  border: '2px solid rgba(255,255,255,0.2)',
                  background: c.hex,
                  color: '#07060B',
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  boxShadow: `0 6px 18px ${c.hex}33`
                }}
              >
                {c.label}
              </button>
            ))}
          </div>

          {statusMsg && (
            <p style={{ marginTop: 12, marginBottom: 0, fontWeight: 700, color: statusMsg.includes('Timeout') ? '#FF5C7A' : 'var(--lime)' }}>
              {statusMsg}
            </p>
          )}
        </>
      ) : (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.reason}
          gameTitle="DON'T TOUCH THE COLOR"
          shareText={`TRENDPLAY · Don't Touch The Color\n🎨 Survived ${roundNum - 1} rounds · Score: ${finished.score}`}
          onRestart={startMatch}
        />
      )}
    </div>
  );
}
