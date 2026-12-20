'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { readEconomy } from '@/lib/economy';
import { playSound } from '@/lib/sound';
import { MARBLE_SKINS, BOARD_THEMES } from './JackarooGame';
import Icon from '@/components/Icon';
import {
  OUTER_PATH,
  HOME_STRETCH,
  SAFE_GLOBAL,
  LUDO_PLAYERS,
  createLudoState,
  getTokenPixel,
  legalMoves,
  registerRoll,
  applyMove,
  nextPlayer
} from '@/lib/ludoRules';
import GameResultBanner from './GameResultBanner';

const FAST_MODE_SECS = 300;

const FACE_ROTATIONS = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(-90deg) rotateY(0deg)',
  3: 'rotateX(0deg) rotateY(-90deg)',
  4: 'rotateX(0deg) rotateY(90deg)',
  5: 'rotateX(90deg) rotateY(0deg)',
  6: 'rotateX(180deg) rotateY(0deg)'
};

function PipGrid({ count }) {
  const layouts = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8]
  }[count] || [4];
  return (
    <div className="tp-dice-pips">
      {Array.from({ length: 9 }).map((_, i) => (
        <span key={i} className={layouts.includes(i) ? 'tp-pip is-on' : 'tp-pip'} />
      ))}
    </div>
  );
}

function Dice3DCube({ value, rolling }) {
  const targetTransform = FACE_ROTATIONS[value || 1];
  return (
    <div className="tp-dice-scene" aria-hidden="true">
      <div
        className={`tp-dice-cube${rolling ? ' is-rolling' : ''}`}
        style={!rolling ? { transform: targetTransform } : undefined}
      >
        <div className="tp-dice-face is-f1"><PipGrid count={1} /></div>
        <div className="tp-dice-face is-f2"><PipGrid count={2} /></div>
        <div className="tp-dice-face is-f3"><PipGrid count={3} /></div>
        <div className="tp-dice-face is-f4"><PipGrid count={4} /></div>
        <div className="tp-dice-face is-f5"><PipGrid count={5} /></div>
        <div className="tp-dice-face is-f6"><PipGrid count={6} /></div>
      </div>
    </div>
  );
}

export function LudoGame({ lobbyConfig }) {
  const initialCount = lobbyConfig?.playerCount === 4 ? 4 : 2;
  const initialBot = lobbyConfig?.mode !== 'passplay';

  const [playerCount, setPlayerCount] = useState(initialCount);
  const [vsBot, setVsBot] = useState(initialBot);
  const [timedMode, setTimedMode] = useState(false);
  const [game, setGame] = useState(() => createLudoState(initialCount));
  const [die, setDie] = useState(null);
  const [isRolling, setIsRolling] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [movingToken, setMovingToken] = useState(null); // { player, idx, remaining }
  const [timeLeft, setTimeLeft] = useState(FAST_MODE_SECS);
  const [status, setStatus] = useState('Roll Dice to start!');
  const [finished, setFinished] = useState(null);
  const [boardTheme, setBoardTheme] = useState('board-wood');
  const [marbleSkin, setMarbleSkin] = useState('marble-neon');

  useEffect(() => {
    const eco = readEconomy();
    if (eco.equippedBoard) setBoardTheme(eco.equippedBoard);
    if (eco.equippedMarble) setMarbleSkin(eco.equippedMarble);
  }, []);

  const ludoTheme = BOARD_THEMES[boardTheme] || BOARD_THEMES['board-wood'];
  const ludoSkin = MARBLE_SKINS[marbleSkin] || MARBLE_SKINS['marble-neon'];
  const hopRef = useRef(null);

  useEffect(() => {
    return () => {
      if (hopRef.current) clearInterval(hopRef.current);
    };
  }, []);

  const reset = useCallback((bot = vsBot, count = playerCount, timed = timedMode) => {
    if (hopRef.current) {
      clearInterval(hopRef.current);
      hopRef.current = null;
    }
    setVsBot(bot);
    setPlayerCount(count);
    setTimedMode(timed);
    setGame(createLudoState(count));
    setDie(null);
    setIsRolling(false);
    setIsAnimating(false);
    setMovingToken(null);
    setTimeLeft(FAST_MODE_SECS);
    setStatus('Roll Dice to start!');
    setFinished(null);
  }, [vsBot, playerCount, timedMode]);

  // Optional 5-min fast clock
  useEffect(() => {
    if (!timedMode || finished) return undefined;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          const rScore = game.tokens.red.reduce((s, p) => s + Math.max(0, p), 0);
          const bestOpp = game.activePlayers
            .filter((pl) => pl !== 'red')
            .reduce((mx, pl) => Math.max(mx, game.tokens[pl].reduce((s, p) => s + Math.max(0, p), 0)), 0);
          const won = rScore >= bestOpp;
          const pts = won ? 750 : 200;
          recordLocalGameResult({ slug: 'ludo', won, score: pts });
          setFinished({ won, score: pts, answer: '5-Min Fast Mode Time Up!' });
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timedMode, finished, game]);

  const animateTokenMove = useCallback((currentGame, tokenIdx, rolledDie) => {
    const actor = currentGame.turn;
    const startProg = currentGame.tokens[actor][tokenIdx];
    const finalResult = applyMove(currentGame, tokenIdx, rolledDie);
    if (!finalResult.valid) return;

    // Leaving base (-1 -> 0) takes 1 step; normal roll takes `rolledDie` hops
    const totalSteps = startProg < 0 ? 1 : rolledDie;
    setIsAnimating(true);
    let step = 0;

    hopRef.current = setInterval(() => {
      step += 1;
      const intermediatePos = startProg < 0 ? 0 : startProg + step;
      setMovingToken({ player: actor, idx: tokenIdx, remaining: Math.max(0, totalSteps - step) });
      setGame((prev) => {
        const nextTok = { ...prev.tokens, [actor]: [...prev.tokens[actor]] };
        nextTok[actor][tokenIdx] = intermediatePos;
        return { ...prev, tokens: nextTok };
      });
      playSound('tap');

      if (step >= totalSteps) {
        clearInterval(hopRef.current);
        hopRef.current = null;
        setIsAnimating(false);
        setMovingToken(null);
        setDie(null);
        setGame(finalResult.state);

        if (finalResult.captured || finalResult.reachedHome) {
          playSound('correct');
        }

        if (finalResult.state.winner) {
          const won = !vsBot || finalResult.state.winner === 'red';
          const pts = won ? 900 : 0;
          recordLocalGameResult({ slug: 'ludo', won, score: pts });
          setFinished({
            won,
            score: pts,
            answer: `${LUDO_PLAYERS[finalResult.state.winner].name} brought all 4 tokens home!`
          });
          return;
        }

        if (finalResult.captured) {
          setStatus(`${LUDO_PLAYERS[actor].name} captured a rival! Bonus roll!`);
        } else if (finalResult.bonusRoll) {
          setStatus(`${LUDO_PLAYERS[actor].name} gets a bonus roll!`);
        } else {
          const nxt = finalResult.state.turn;
          const isBotNxt = vsBot && nxt !== 'red';
          setStatus(`${isBotNxt ? `${LUDO_PLAYERS[nxt].name} Bot` : LUDO_PLAYERS[nxt].name}'s turn — Roll Dice`);
        }
      }
    }, 190);
  }, [vsBot]);

  const rollDice = useCallback(() => {
    if (finished || die !== null || isRolling || isAnimating) return;
    const rolled = Math.floor(Math.random() * 6) + 1;
    setIsRolling(true);
    playSound('tap');

    setTimeout(() => {
      setIsRolling(false);
      setDie(rolled);

      const rollReg = registerRoll(game, rolled);
      if (rollReg.cancelled) {
        setStatus(`Three 6s in a row! ${LUDO_PLAYERS[game.turn].name}'s turn cancelled.`);
        setTimeout(() => {
          setDie(null);
          setGame(rollReg.state);
          const nxt = rollReg.state.turn;
          setStatus(`${vsBot && nxt !== 'red' ? `${LUDO_PLAYERS[nxt].name} Bot` : LUDO_PLAYERS[nxt].name}'s turn`);
        }, 1400);
        return;
      }

      const updatedGame = rollReg.state;
      setGame(updatedGame);
      const movable = legalMoves(updatedGame, rolled);

      if (movable.length === 0) {
        setStatus(`${LUDO_PLAYERS[updatedGame.turn].name} rolled ${rolled} — No legal moves.`);
        setTimeout(() => {
          setDie(null);
          const nxt = nextPlayer(updatedGame);
          setGame((g) => ({ ...g, turn: nxt, consecutiveSixes: 0 }));
          setStatus(`${vsBot && nxt !== 'red' ? `${LUDO_PLAYERS[nxt].name} Bot` : LUDO_PLAYERS[nxt].name}'s turn`);
        }, 1400);
      } else if (movable.length === 1 && !(vsBot && updatedGame.turn !== 'red')) {
        setStatus(`Rolled ${rolled}! Moving pawn...`);
        setTimeout(() => animateTokenMove(updatedGame, movable[0], rolled), 600);
      } else {
        setStatus(`Rolled ${rolled}! Tap a glowing pawn to move.`);
      }
    }, 900);
  }, [finished, die, isRolling, isAnimating, game, vsBot, animateTokenMove]);

  // Bot automation
  useEffect(() => {
    if (!vsBot || game.turn === 'red' || finished || isRolling || isAnimating) return undefined;
    if (die === null) {
      const id = setTimeout(rollDice, 650);
      return () => clearTimeout(id);
    }
    const movable = legalMoves(game, die);
    if (movable.length > 0) {
      const id = setTimeout(() => {
        const best = movable.sort((a, b) => game.tokens[game.turn][b] - game.tokens[game.turn][a])[0];
        animateTokenMove(game, best, die);
      }, 750);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [vsBot, game, finished, die, isRolling, isAnimating, rollDice, animateTokenMove]);

  const movableList = die !== null && !isAnimating ? legalMoves(game, die) : [];

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.82rem', fontWeight: 700, flexWrap: 'wrap' }}>
          {game.activePlayers.map((pl) => (
            <span
              key={pl}
              style={{
                color: LUDO_PLAYERS[pl].hex,
                padding: '2px 8px',
                borderRadius: 999,
                border: game.turn === pl ? `1.5px solid ${LUDO_PLAYERS[pl].hex}` : '1px solid transparent'
              }}
            >
              {LUDO_PLAYERS[pl].name}: {game.tokens[pl].filter((p) => p >= 57).length}/4
            </span>
          ))}
          {timedMode && (
            <span style={{ color: 'var(--amber)' }}>
              ⏱ {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className={`pill${!timedMode ? ' active' : ''}`} style={{ minHeight: 32, padding: '0 10px', fontSize: '0.74rem' }} onClick={() => reset(vsBot, playerCount, false)}>Classic</button>
          <button type="button" className={`pill${timedMode ? ' active' : ''}`} style={{ minHeight: 32, padding: '0 10px', fontSize: '0.74rem' }} onClick={() => reset(vsBot, playerCount, true)}>5m Fast</button>
        </div>
      </div>

      {/* === CLASSIC LUDO BOARD WITH CENTER CSS 3D CUBE DICE === */}
      <div style={{ position: 'relative', width: '100%', maxWidth: 370, margin: '0 auto 12px' }}>
        <svg viewBox="0 0 300 300" style={{ width: '100%', display: 'block', borderRadius: 16, border: `3px solid ${ludoTheme.boardStroke}`, background: '#FFFFFF', boxShadow: `0 16px 40px rgba(0,0,0,0.55), 0 0 18px ${ludoSkin.ring}33` }}>
          <defs>
            {Object.entries(LUDO_PLAYERS).map(([pl, cfg]) => (
              <radialGradient key={pl} id={`goti-${pl}`} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor={cfg.hi} />
                <stop offset="55%" stopColor={cfg.hex} />
                <stop offset="100%" stopColor={cfg.dark} />
              </radialGradient>
            ))}
          </defs>

          {/* 4 Solid Quadrants (Active Player Yard Glows!) */}
          <rect x="0" y="0" width="120" height="120" fill="#EF233C" stroke={game.turn === 'red' ? '#FFFFFF' : '#4B5563'} strokeWidth={game.turn === 'red' ? 3 : 1} />
          <rect x="18" y="18" width="84" height="84" rx="16" fill="#FFFFFF" />
          {LUDO_PLAYERS.red.basePx.map(([cx, cy], i) => <circle key={`rb-${i}`} cx={cx} cy={cy} r="11" fill="#EF233C" />)}

          <rect x="180" y="0" width="120" height="120" fill="#0095FF" stroke={game.turn === 'blue' ? '#FFFFFF' : '#4B5563'} strokeWidth={game.turn === 'blue' ? 3 : 1} />
          <rect x="198" y="18" width="84" height="84" rx="16" fill="#FFFFFF" />
          {LUDO_PLAYERS.blue.basePx.map(([cx, cy], i) => <circle key={`bb-${i}`} cx={cx} cy={cy} r="11" fill="#0095FF" />)}

          <rect x="0" y="180" width="120" height="120" fill="#18C918" stroke={game.turn === 'green' ? '#FFFFFF' : '#4B5563'} strokeWidth={game.turn === 'green' ? 3 : 1} />
          <rect x="18" y="198" width="84" height="84" rx="16" fill="#FFFFFF" />
          {LUDO_PLAYERS.green.basePx.map(([cx, cy], i) => <circle key={`gb-${i}`} cx={cx} cy={cy} r="11" fill="#18C918" />)}

          <rect x="180" y="180" width="120" height="120" fill="#FFB800" stroke={game.turn === 'yellow' ? '#FFFFFF' : '#4B5563'} strokeWidth={game.turn === 'yellow' ? 3 : 1} />
          <rect x="198" y="198" width="84" height="84" rx="16" fill="#FFFFFF" />
          {LUDO_PLAYERS.yellow.basePx.map(([cx, cy], i) => <circle key={`yb-${i}`} cx={cx} cy={cy} r="11" fill="#FFB800" />)}

          {/* Track Cells + Stars */}
          {OUTER_PATH.map(([r, c], gi) => {
            let fill = '#FFFFFF';
            if (gi === 0) fill = '#EF233C';
            else if (gi === 13) fill = '#0095FF';
            else if (gi === 26) fill = '#FFB800';
            else if (gi === 39) fill = '#18C918';
            const isSafe = SAFE_GLOBAL.has(gi);
            return (
              <g key={gi}>
                <rect x={c * 20} y={r * 20} width="20" height="20" fill={fill} stroke="#6B7280" strokeWidth="0.7" />
                {isSafe && (
                  <>
                    <text x={c * 20 + 10} y={r * 20 + 14.5} textAnchor="middle" fill={fill === '#FFFFFF' ? '#6B7280' : '#FFFFFF'} fontSize="13" fontWeight="700">☆</text>
                    <image href="/artwork/games/ludo/ludo-safe-star-192.webp" x={c * 20 + 2} y={r * 20 + 2} width="16" height="16" opacity="0.9" />
                  </>
                )}
              </g>
            );
          })}

          {HOME_STRETCH.red.slice(0, 5).map(([r, c], i) => <rect key={`rh-${i}`} x={c * 20} y={r * 20} width="20" height="20" fill="#EF233C" stroke="#4B5563" strokeWidth="0.7" />)}
          {HOME_STRETCH.blue.slice(0, 5).map(([r, c], i) => <rect key={`bh-${i}`} x={c * 20} y={r * 20} width="20" height="20" fill="#0095FF" stroke="#4B5563" strokeWidth="0.7" />)}
          {HOME_STRETCH.yellow.slice(0, 5).map(([r, c], i) => <rect key={`yh-${i}`} x={c * 20} y={r * 20} width="20" height="20" fill="#FFB800" stroke="#4B5563" strokeWidth="0.7" />)}
          {HOME_STRETCH.green.slice(0, 5).map(([r, c], i) => <rect key={`gh-${i}`} x={c * 20} y={r * 20} width="20" height="20" fill="#18C918" stroke="#4B5563" strokeWidth="0.7" />)}

          <polygon points="120,120 150,150 120,180" fill="#EF233C" stroke="#374151" strokeWidth="1" />
          <polygon points="120,120 180,120 150,150" fill="#0095FF" stroke="#374151" strokeWidth="1" />
          <polygon points="180,120 180,180 150,150" fill="#FFB800" stroke="#374151" strokeWidth="1" />
          <polygon points="120,180 180,180 150,150" fill="#18C918" stroke="#374151" strokeWidth="1" />

          {/* 3D Glossy Pawn Gotis + Pulsing Legal Rings + Remaining Step Chip */}
          {game.activePlayers.map((pl) =>
            game.tokens[pl].map((prog, idx) => {
              const [cx, cy] = getTokenPixel(pl, prog, idx);
              const isMovable = game.turn === pl && !(vsBot && pl !== 'red') && movableList.includes(idx);
              const isThisMoving = movingToken?.player === pl && movingToken?.idx === idx;
              const cfg = LUDO_PLAYERS[pl];
              return (
                <g
                  key={`${pl}-${idx}`}
                  onClick={() => isMovable && animateTokenMove(game, idx, die)}
                  style={{
                    cursor: isMovable ? 'pointer' : 'default',
                    transform: isThisMoving ? 'translateY(-4px)' : 'none',
                    transition: 'transform 0.14s ease'
                  }}
                >
                  {isMovable && (
                    <circle cx={cx} cy={cy} r="11" fill="none" stroke="#07060B" strokeWidth="2" strokeDasharray="3 2" />
                  )}
                  <ellipse cx={cx} cy={cy + 6.5} rx="6.8" ry="2.8" fill="rgba(0,0,0,0.45)" />
                  <path
                    d={`M ${cx - 6.2},${cy + 5} Q ${cx},${cy + 8.5} ${cx + 6.2},${cy + 5} L ${cx + 2.5},${cy - 4.5} L ${cx - 2.5},${cy - 4.5} Z`}
                    fill={`url(#goti-${pl})`}
                    stroke={isMovable ? '#07060B' : '#FFFFFF'}
                    strokeWidth={isMovable ? 1.8 : 1}
                  />
                  <circle
                    cx={cx}
                    cy={cy - 6.2}
                    r={isMovable ? 4.8 : 4.2}
                    fill={`url(#goti-${pl})`}
                    stroke={isMovable ? '#07060B' : cfg.dark}
                    strokeWidth={isMovable ? 1.6 : 0.8}
                  />
                  <circle cx={cx - 1.3} cy={cy - 7.4} r="1.4" fill="rgba(255,255,255,0.85)" />
                  {isThisMoving && movingToken.remaining > 0 && (
                    <g>
                      <rect x={cx - 9} y={cy - 22} width="18" height="12" rx="4" fill="#07060B" />
                      <text x={cx} y={cy - 13} textAnchor="middle" fill="#C5F36A" fontSize="8" fontWeight="900">+{movingToken.remaining}</text>
                    </g>
                  )}
                </g>
              );
            })
          )}
        </svg>

        {(isRolling || die !== null) && (
          <div className="tp-ludo-dice-overlay">
            <Dice3DCube value={die || 5} rolling={isRolling} />
          </div>
        )}
      </div>

      {!finished ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={die !== null || isRolling || isAnimating || (vsBot && game.turn !== 'red')}
              onClick={rollDice}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              <Icon name={isRolling ? 'ludo-dice-roll' : 'ludo-dice'} size={22} alt="" />
              <span>{isRolling ? 'Rolling...' : vsBot && game.turn !== 'red' ? `${LUDO_PLAYERS[game.turn].name} Bot...` : 'Roll Dice'}</span>
            </button>
            {die !== null && !isRolling && (
              <span className="badge badge-lime" style={{ fontSize: '0.92rem', padding: '6px 12px' }}>
                Rolled: {die}
              </span>
            )}
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>{status}</p>
        </div>
      ) : (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          gameTitle="LUDO"
          shareText={`TRENDPLAY · Ludo (${playerCount}P)\n🎲 ${finished.answer} · Score: ${finished.score}`}
          onRestart={() => reset(vsBot, playerCount, timedMode)}
        />
      )}
    </div>
  );
}
