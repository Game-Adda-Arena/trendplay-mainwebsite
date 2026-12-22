'use client';

import { useState, useEffect, useCallback } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { useEquipped } from '@/lib/useEquipped';
import { playSound } from '@/lib/sound';
import Icon from '@/components/Icon';
import {
  createDotsState,
  applyLine as applyDotsLine,
  botMove as getDotsBotMove,
  scoreOf as getDotsScore,
  isFinished as isDotsFinished
} from '@/lib/dotsAndBoxesRules';
import GameResultBanner from './GameResultBanner';

function findTicTacToeWinner(board, size) {
  const winLen = size === 3 ? 3 : 4;
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1]
  ];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const player = board[r * size + c];
      if (!player) continue;
      for (const [dr, dc] of dirs) {
        const line = [r * size + c];
        let ok = true;
        for (let k = 1; k < winLen; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size || board[nr * size + nc] !== player) {
            ok = false;
            break;
          }
          line.push(nr * size + nc);
        }
        if (ok) return { winner: player, line };
      }
    }
  }
  if (board.every(Boolean)) return { winner: 'DRAW', line: [] };
  return null;
}

function pickTicTacToeBotMove(board, size) {
  const empty = [];
  for (let i = 0; i < board.length; i++) if (!board[i]) empty.push(i);
  if (!empty.length) return -1;

  // Win if possible
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = 'O';
    if (findTicTacToeWinner(copy, size)?.winner === 'O') return idx;
  }
  // Block X win
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = 'X';
    if (findTicTacToeWinner(copy, size)?.winner === 'X') return idx;
  }
  // Take center
  const center = Math.floor(board.length / 2);
  if (!board[center]) return center;
  return empty[Math.floor(Math.random() * empty.length)];
}

export function TicTacToeGame({ lobbyConfig }) {
  const [size, setSize] = useState(3);
  const [vsBot, setVsBot] = useState(lobbyConfig?.mode !== 'passplay');
  const [board, setBoard] = useState(() => Array(9).fill(null));
  const [turn, setTurn] = useState('X');
  const [result, setResult] = useState(null);
  const { marble: equippedMarble, board: equippedBoard } = useEquipped('tic-tac-toe');
  const skinSuffix = equippedMarble.includes('gold') ? 'gold' : equippedMarble.includes('fire') ? 'fire' : 'neon';
  const boardBg =
    equippedBoard === 'board-cyber' ? 'rgba(0, 229, 255, 0.08)' :
    equippedBoard === 'board-wood' ? 'rgba(217, 119, 6, 0.12)' :
    '#0E0B1A';

  const reset = useCallback(
    (newSize = size, newVsBot = vsBot) => {
      setSize(newSize);
      setVsBot(newVsBot);
      setBoard(Array(newSize * newSize).fill(null));
      setTurn('X');
      setResult(null);
    },
    [size, vsBot]
  );

  useEffect(() => {
    if (!vsBot || turn !== 'O' || result) return undefined;
    const id = setTimeout(() => {
      const move = pickTicTacToeBotMove(board, size);
      if (move < 0) return;
      const next = [...board];
      next[move] = 'O';
      setBoard(next);
      playSound('tap');
      const check = findTicTacToeWinner(next, size);
      if (check) {
        const won = check.winner === 'X';
        const score = won ? (size === 5 ? 600 : 400) : check.winner === 'DRAW' ? 150 : 0;
        const outcome = check.winner === 'DRAW' ? 'draw' : won ? 'won' : 'lost';
        recordLocalGameResult({ slug: 'tic-tac-toe', won, score, meta: { outcome } });
        setResult({ ...check, won, score });
      } else {
        setTurn('X');
      }
    }, 380);
    return () => clearTimeout(id);
  }, [vsBot, turn, result, board, size]);

  function handleCellClick(idx) {
    if (result || board[idx]) return;
    if (vsBot && turn !== 'X') return;

    const next = [...board];
    next[idx] = turn;
    setBoard(next);
    playSound('tap');

    const check = findTicTacToeWinner(next, size);
    if (check) {
      const won = check.winner !== 'DRAW' && (!vsBot || check.winner === 'X');
      const score = check.winner === 'DRAW' ? 150 : won ? (size === 5 ? 600 : 400) : 0;
      const outcome = check.winner === 'DRAW' ? 'draw' : !vsBot ? 'completed' : won ? 'won' : 'lost';
      recordLocalGameResult({ slug: 'tic-tac-toe', won, score, meta: { outcome, ...(vsBot ? {} : { mode: 'pass_and_play' }) } });
      setResult({ ...check, won, score });
    } else {
      setTurn(turn === 'X' ? 'O' : 'X');
    }
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={`pill${size === 3 ? ' active' : ''}`} style={{ minHeight: 36, padding: '0 12px', fontSize: '0.78rem' }} onClick={() => reset(3, vsBot)}>
            3×3 Classic
          </button>
          <button type="button" className={`pill${size === 5 ? ' active' : ''}`} style={{ minHeight: 36, padding: '0 12px', fontSize: '0.78rem' }} onClick={() => reset(5, vsBot)}>
            5×5 (4-in-Row)
          </button>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={`pill${vsBot ? ' active' : ''}`} style={{ minHeight: 36, padding: '0 12px', fontSize: '0.78rem' }} onClick={() => reset(size, true)}>
            vs Bot
          </button>
          <button type="button" className={`pill${!vsBot ? ' active' : ''}`} style={{ minHeight: 36, padding: '0 12px', fontSize: '0.78rem' }} onClick={() => reset(size, false)}>
            Pass &amp; Play (2P)
          </button>
        </div>
      </div>

      <p className="muted" style={{ fontSize: '0.88rem', marginBottom: 14 }}>
        {result
          ? result.winner === 'DRAW'
            ? "It's a Draw!"
            : `${result.winner} Wins!`
          : vsBot && turn === 'O'
          ? 'Bot (O) is thinking...'
          : `Turn: Player ${turn}`}
      </p>

      <div
        style={{
          position: 'relative',
          maxWidth: size === 5 ? 360 : 300,
          margin: '0 auto 18px'
        }}
      >
        <div
          data-snapshot-board="ttt"
          data-snapshot-size={size}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
            gap: size === 5 ? 6 : 10
          }}
        >
          {board.map((val, idx) => {
            const isWinCell = result?.line?.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                data-cell-val={val || ''}
                onClick={() => handleCellClick(idx)}
                aria-label={`Cell ${idx + 1}`}
                style={{
                  aspectRatio: '1 / 1',
                  borderRadius: 12,
                  border: isWinCell ? '2px solid rgba(0,229,255,0.65)' : '1px solid rgba(168,85,247,0.45)',
                  background: isWinCell ? 'rgba(0,229,255,0.1)' : boardBg,
                  boxShadow: 'inset 0 0 12px rgba(168,85,247,0.16)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: val || result ? 'default' : 'pointer'
                }}
              >
                {val === 'X' && (
                  <Icon
                    name={`ttt-x-${skinSuffix}`}
                    size={56}
                    alt="X"
                    style={{ width: '70%', height: '70%', objectFit: 'contain', borderRadius: 10 }}
                  />
                )}
                {val === 'O' && (
                  <Icon
                    name={`ttt-o-${skinSuffix}`}
                    size={56}
                    alt="O"
                    style={{ width: '70%', height: '70%', objectFit: 'contain', borderRadius: 10 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {result?.line && result.line.length >= 2 && (() => {
          const first = result.line[0];
          const last = result.line[result.line.length - 1];
          const x1 = ((first % size) + 0.5) * (100 / size);
          const y1 = (Math.floor(first / size) + 0.5) * (100 / size);
          const x2 = ((last % size) + 0.5) * (100 / size);
          const y2 = (Math.floor(last / size) + 0.5) * (100 / size);
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len = Math.hypot(dx, dy) || 1;
          const ext = 6;
          const sx1 = x1 - (dx / len) * ext;
          const sy1 = y1 - (dy / len) * ext;
          const sx2 = x2 + (dx / len) * ext;
          const sy2 = y2 + (dy / len) * ext;
          return (
            <svg viewBox="0 0 100 100" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} aria-hidden="true">
              <line x1={sx1} y1={sy1} x2={sx2} y2={sy2} stroke="#00E5FF" strokeWidth="5.2" strokeLinecap="round" opacity="0.42" />
              <line x1={sx1} y1={sy1} x2={sx2} y2={sy2} stroke="#00E5FF" strokeWidth="2.8" strokeLinecap="round" />
              <line x1={sx1} y1={sy1} x2={sx2} y2={sy2} stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          );
        })()}
      </div>

      {result && (
        <GameResultBanner
          won={result.won}
          score={result.score}
          answer={result.winner === 'DRAW' ? 'Draw Match' : `Player ${result.winner} Won`}
          gameTitle="TIC-TAC-TOE"
          shareText={`TRENDPLAY · Tic-Tac-Toe (${size}×${size})\n❌⭕ ${result.winner === 'DRAW' ? 'Draw' : `${result.winner} Won`} · Score: ${result.score}`}
          onRestart={() => reset(size, vsBot)}
        />
      )}
    </div>
  );
}

export function DotsAndBoxesGame({ lobbyConfig }) {
  const [gridN, setGridN] = useState(4); // 4x4 dots = 3x3 boxes
  const [vsBot, setVsBot] = useState(lobbyConfig?.mode !== 'passplay');
  const difficulty = lobbyConfig?.difficulty || 'medium';
  const [dotsState, setDotsState] = useState(() => createDotsState(4));
  const [toast, setToast] = useState('');
  const [finished, setFinished] = useState(null);
  const { marble: equippedMarble, board: equippedBoard } = useEquipped('dots-and-boxes');
  const p1Stroke = equippedMarble === 'marble-gold' ? '#FDE047' : equippedMarble === 'marble-fire' ? '#FB923C' : '#FF2EA6';
  const boardFrameStyle =
    equippedBoard === 'board-cyber'
      ? { background: 'rgba(0,229,255,0.06)', borderRadius: 16, padding: 8, border: '1px solid rgba(0,229,255,0.35)' }
      : equippedBoard === 'board-wood'
        ? { background: 'rgba(180,83,9,0.14)', borderRadius: 16, padding: 8, border: '1px solid rgba(245,158,11,0.35)' }
        : undefined;

  const { p1: p1Score, p2: p2Score } = getDotsScore(dotsState);
  const turn = dotsState.turn === 1 ? 'P1' : 'P2';

  const reset = useCallback(
    (bot = vsBot, n = gridN) => {
      setVsBot(bot);
      setGridN(n);
      setDotsState(createDotsState(n));
      setToast('');
      setFinished(null);
    },
    [vsBot, gridN]
  );

  const handleLine = useCallback(
    (type, idx, actor) => {
      const res = applyDotsLine(dotsState, type, idx, actor);
      if (!res.valid) return;

      setDotsState(res.state);
      if (res.captured > 0) {
        playSound('correct');
        setToast(`+${res.captured} box${res.captured > 1 ? 'es' : ''}, go again!`);
      } else {
        playSound('tap');
        setToast('');
      }

      if (isDotsFinished(res.state)) {
        const { p1: s1, p2: s2 } = getDotsScore(res.state);
        const won = vsBot ? s1 > s2 : false;
        const score = s1 * 120;
        const outcome = !vsBot ? 'completed' : won ? 'won' : s1 === s2 ? 'draw' : 'lost';
        recordLocalGameResult({ slug: 'dots-and-boxes', won, score, meta: { outcome, ...(vsBot ? {} : { mode: 'pass_and_play' }) } });
        setFinished({ won, score, answer: `P1: ${s1} vs ${vsBot ? 'Bot' : 'P2'}: ${s2}` });
      }
    },
    [dotsState, vsBot]
  );

  useEffect(() => {
    if (!vsBot || dotsState.turn !== 2 || finished) return undefined;
    const id = setTimeout(() => {
      const move = getDotsBotMove(dotsState, difficulty);
      if (move) handleLine(move.type, move.idx, 2);
    }, 360);
    return () => clearTimeout(id);
  }, [vsBot, dotsState, difficulty, finished, handleLine]);

  const N = dotsState.N;
  const side = N - 1;
  const step = N === 6 ? 50 : N === 5 ? 58 : 76;
  const pad = 26;
  const svgSize = pad * 2 + (N - 1) * step;

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 700, fontSize: '0.9rem' }}>
          {lobbyConfig?.onBackToLobby && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={lobbyConfig.onBackToLobby}>
              ← Lobby
            </button>
          )}
          <span style={{ color: '#FF2EA6' }}>P1: {p1Score}</span>
          <span style={{ color: '#00E5FF' }}>{vsBot ? 'Bot' : 'P2'}: {p2Score}</span>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className={`pill pill-compact${vsBot ? ' active' : ''}`} onClick={() => reset(true, gridN)}>
            vs Bot
          </button>
          <button type="button" className={`pill pill-compact${!vsBot ? ' active' : ''}`} onClick={() => reset(false, gridN)}>
            Pass &amp; Play (2P)
          </button>
          {[4, 5, 6].map((nOpt) => (
            <button
              key={nOpt}
              type="button"
              className={`pill pill-compact${gridN === nOpt ? ' active' : ''}`}
              onClick={() => reset(vsBot, nOpt)}
            >
              {nOpt - 1}×{nOpt - 1} boxes
            </button>
          ))}
        </div>
      </div>

      <p className="muted" style={{ fontSize: '0.84rem', marginBottom: 8 }}>
        {finished ? 'Match Complete!' : turn === 'P1' ? 'Player 1 Turn (Magenta)' : vsBot ? 'Bot Turn (Cyan)...' : 'Player 2 Turn (Cyan)'}
      </p>
      {toast && (
        <div className="badge badge-lime" style={{ marginBottom: 8 }}>
          {toast}
        </div>
      )}

      <svg
        viewBox={`0 0 ${svgSize} ${svgSize}`}
        style={{ width: '100%', maxWidth: 320, height: 'auto', margin: '0 auto', display: 'block', touchAction: 'manipulation', position: 'relative', zIndex: 2, ...(boardFrameStyle || {}) }}
        aria-label="Dots and Boxes board"
      >
        {dotsState.boxes.map((owner, bIdx) => {
          const r = Math.floor(bIdx / side);
          const c = bIdx % side;
          if (!owner) return null;
          return (
            <rect
              key={`b-${bIdx}`}
              x={pad + c * step + 6}
              y={pad + r * step + 6}
              width={step - 12}
              height={step - 12}
              rx={8}
              fill={owner === 1 ? 'rgba(255,46,166,0.28)' : 'rgba(0,229,255,0.28)'}
              stroke={owner === 1 ? '#FF2EA6' : '#00E5FF'}
              strokeWidth="1.5"
            />
          );
        })}

        {dotsState.hLines.map((owner, idx) => {
          const r = Math.floor(idx / side);
          const c = idx % side;
          const x1 = pad + c * step;
          const y = pad + r * step;
          const isLast = dotsState.lastMove?.type === 'h' && dotsState.lastMove?.idx === idx;
          const canClick = (!vsBot || turn === 'P1') && !finished && !owner;
          return (
            <g
              key={`h-${idx}`}
              className={`tp-dab-edge${canClick ? ' is-open' : ''}`}
              role={canClick ? 'button' : undefined}
              tabIndex={canClick ? 0 : undefined}
              aria-label={`Horizontal edge ${r + 1}-${c + 1}`}
              onClick={() => canClick && handleLine('h', idx, dotsState.turn)}
              onKeyDown={(e) => {
                if (canClick && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleLine('h', idx, dotsState.turn);
                }
              }}
              style={{ cursor: canClick ? 'pointer' : 'default' }}
            >
              <line className="tp-dab-hit" x1={x1} y1={y} x2={x1 + step} y2={y} stroke="transparent" strokeWidth="36" pointerEvents="all" />
              <line
                className="tp-dab-vis"
                x1={x1 + 6}
                y1={y}
                x2={x1 + step - 6}
                y2={y}
                stroke={owner === 1 ? p1Stroke : owner === 2 ? '#00E5FF' : 'rgba(242,240,233,0.18)'}
                strokeWidth={isLast ? 7 : owner ? 5 : 3}
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {dotsState.vLines.map((owner, idx) => {
          const r = Math.floor(idx / N);
          const c = idx % N;
          const x = pad + c * step;
          const y1 = pad + r * step;
          const isLast = dotsState.lastMove?.type === 'v' && dotsState.lastMove?.idx === idx;
          const canClick = (!vsBot || turn === 'P1') && !finished && !owner;
          return (
            <g
              key={`v-${idx}`}
              className={`tp-dab-edge${canClick ? ' is-open' : ''}`}
              role={canClick ? 'button' : undefined}
              tabIndex={canClick ? 0 : undefined}
              aria-label={`Vertical edge ${r + 1}-${c + 1}`}
              onClick={() => canClick && handleLine('v', idx, dotsState.turn)}
              onKeyDown={(e) => {
                if (canClick && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleLine('v', idx, dotsState.turn);
                }
              }}
              style={{ cursor: canClick ? 'pointer' : 'default' }}
            >
              <line className="tp-dab-hit" x1={x} y1={y1} x2={x} y2={y1 + step} stroke="transparent" strokeWidth="36" pointerEvents="all" />
              <line
                className="tp-dab-vis"
                x1={x}
                y1={y1 + 6}
                x2={x}
                y2={y1 + step - 6}
                stroke={owner === 1 ? p1Stroke : owner === 2 ? '#00E5FF' : 'rgba(242,240,233,0.18)'}
                strokeWidth={isLast ? 7 : owner ? 5 : 3}
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {Array.from({ length: N * N }).map((_, i) => {
          const r = Math.floor(i / N);
          const c = i % N;
          return <circle key={`d-${i}`} cx={pad + c * step} cy={pad + r * step} r="6" fill="#F2F0E9" />;
        })}
      </svg>

      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          gameTitle="DOTS & BOXES"
          shareText={`TRENDPLAY · Dots & Boxes\n🟦 ${finished.answer} · Score: ${finished.score}`}
          onRestart={() => reset(vsBot, gridN)}
        />
      )}
    </div>
  );
}
