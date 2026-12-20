'use client';

import { useState, useEffect, useCallback } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { playSound } from '@/lib/sound';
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
        recordLocalGameResult({ slug: 'tic-tac-toe', won, score });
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
      recordLocalGameResult({ slug: 'tic-tac-toe', won, score });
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
                onClick={() => handleCellClick(idx)}
                aria-label={`Cell ${idx + 1}`}
                style={{
                  aspectRatio: '1 / 1',
                  borderRadius: 12,
                  border: isWinCell ? '2px solid rgba(0,229,255,0.65)' : '1px solid rgba(168,85,247,0.45)',
                  background: isWinCell ? 'rgba(0,229,255,0.1)' : '#0E0B1A',
                  boxShadow: 'inset 0 0 12px rgba(168,85,247,0.16)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: val || result ? 'default' : 'pointer'
                }}
              >
                {val === 'X' && (
                  <svg width="58%" height="58%" viewBox="0 0 32 32" fill="none" stroke="#FF2EA6" strokeWidth="4.4" strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 6px rgba(255,46,166,0.75))' }}>
                    <line x1="6" y1="6" x2="26" y2="26" />
                    <line x1="26" y1="6" x2="6" y2="26" />
                  </svg>
                )}
                {val === 'O' && (
                  <svg width="58%" height="58%" viewBox="0 0 32 32" fill="none" stroke="#00E5FF" strokeWidth="4.4" style={{ filter: 'drop-shadow(0 0 6px rgba(0,229,255,0.75))' }}>
                    <circle cx="16" cy="16" r="10" />
                  </svg>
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
  const N = 4; // 4x4 dots = 3x3 boxes
  const [vsBot, setVsBot] = useState(lobbyConfig?.mode !== 'passplay');
  const [hLines, setHLines] = useState(() => Array(N * (N - 1)).fill(null));
  const [vLines, setVLines] = useState(() => Array((N - 1) * N).fill(null));
  const [boxes, setBoxes] = useState(() => Array((N - 1) * (N - 1)).fill(null));
  const [turn, setTurn] = useState('P1');
  const [finished, setFinished] = useState(null);

  const p1Score = boxes.filter((b) => b === 'P1').length;
  const p2Score = boxes.filter((b) => b === 'P2').length;

  const reset = useCallback(
    (bot = vsBot) => {
      setVsBot(bot);
      setHLines(Array(N * (N - 1)).fill(null));
      setVLines(Array((N - 1) * N).fill(null));
      setBoxes(Array((N - 1) * (N - 1)).fill(null));
      setTurn('P1');
      setFinished(null);
    },
    [vsBot]
  );

  const applyLine = useCallback(
    (type, idx, actor) => {
      const nextH = [...hLines];
      const nextV = [...vLines];
      if (type === 'h') {
        if (nextH[idx]) return;
        nextH[idx] = actor;
      } else {
        if (nextV[idx]) return;
        nextV[idx] = actor;
      }

      const nextBoxes = [...boxes];
      let captured = 0;
      for (let r = 0; r < N - 1; r++) {
        for (let c = 0; c < N - 1; c++) {
          const bIdx = r * (N - 1) + c;
          if (nextBoxes[bIdx]) continue;
          const top = nextH[r * (N - 1) + c];
          const bottom = nextH[(r + 1) * (N - 1) + c];
          const left = nextV[r * N + c];
          const right = nextV[r * N + (c + 1)];
          if (top && bottom && left && right) {
            nextBoxes[bIdx] = actor;
            captured++;
          }
        }
      }

      setHLines(nextH);
      setVLines(nextV);
      setBoxes(nextBoxes);
      playSound(captured > 0 ? 'correct' : 'tap');

      if (nextBoxes.every(Boolean)) {
        const s1 = nextBoxes.filter((b) => b === 'P1').length;
        const s2 = nextBoxes.filter((b) => b === 'P2').length;
        const won = vsBot ? s1 > s2 : s1 !== s2;
        const score = s1 * 120;
        recordLocalGameResult({ slug: 'dots-and-boxes', won, score });
        setFinished({ won, score, answer: `P1: ${s1} vs ${vsBot ? 'Bot' : 'P2'}: ${s2}` });
        return;
      }

      if (captured === 0) {
        setTurn(actor === 'P1' ? 'P2' : 'P1');
      }
    },
    [hLines, vLines, boxes, vsBot]
  );

  useEffect(() => {
    if (!vsBot || turn !== 'P2' || finished) return undefined;
    const id = setTimeout(() => {
      const candidates = [];
      hLines.forEach((v, i) => { if (!v) candidates.push({ type: 'h', idx: i }); });
      vLines.forEach((v, i) => { if (!v) candidates.push({ type: 'v', idx: i }); });
      if (!candidates.length) return;

      // Prefer a line that completes a box
      for (const cand of candidates) {
        const th = [...hLines];
        const tv = [...vLines];
        if (cand.type === 'h') th[cand.idx] = 'P2';
        else tv[cand.idx] = 'P2';
        let completes = false;
        for (let r = 0; r < N - 1; r++) {
          for (let c = 0; c < N - 1; c++) {
            if (boxes[r * (N - 1) + c]) continue;
            if (th[r * (N - 1) + c] && th[(r + 1) * (N - 1) + c] && tv[r * N + c] && tv[r * N + c + 1]) {
              completes = true;
            }
          }
        }
        if (completes) {
          applyLine(cand.type, cand.idx, 'P2');
          return;
        }
      }
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      applyLine(pick.type, pick.idx, 'P2');
    }, 360);
    return () => clearTimeout(id);
  }, [vsBot, turn, finished, hLines, vLines, boxes, applyLine]);

  const step = 76;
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
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={`pill${vsBot ? ' active' : ''}`} style={{ minHeight: 36, padding: '0 12px', fontSize: '0.78rem' }} onClick={() => reset(true)}>
            vs Bot
          </button>
          <button type="button" className={`pill${!vsBot ? ' active' : ''}`} style={{ minHeight: 36, padding: '0 12px', fontSize: '0.78rem' }} onClick={() => reset(false)}>
            Pass &amp; Play (2P)
          </button>
        </div>
      </div>

      <p className="muted" style={{ fontSize: '0.84rem', marginBottom: 10 }}>
        {finished ? 'Match Complete!' : turn === 'P1' ? 'Player 1 Turn (Magenta)' : vsBot ? 'Bot Turn (Cyan)...' : 'Player 2 Turn (Cyan)'}
      </p>

      <svg viewBox={`0 0 ${svgSize} ${svgSize}`} style={{ width: '100%', maxWidth: 310, height: 'auto', margin: '0 auto', display: 'block' }}>
        {boxes.map((owner, bIdx) => {
          const r = Math.floor(bIdx / (N - 1));
          const c = bIdx % (N - 1);
          if (!owner) return null;
          return (
            <rect
              key={`b-${bIdx}`}
              x={pad + c * step + 6}
              y={pad + r * step + 6}
              width={step - 12}
              height={step - 12}
              rx={8}
              fill={owner === 'P1' ? 'rgba(255,46,166,0.28)' : 'rgba(0,229,255,0.28)'}
              stroke={owner === 'P1' ? '#FF2EA6' : '#00E5FF'}
              strokeWidth="1.5"
            />
          );
        })}

        {hLines.map((owner, idx) => {
          const r = Math.floor(idx / (N - 1));
          const c = idx % (N - 1);
          const x1 = pad + c * step;
          const y = pad + r * step;
          return (
            <g key={`h-${idx}`} onClick={() => (!vsBot || turn === 'P1') && !finished && applyLine('h', idx, turn)} style={{ cursor: owner ? 'default' : 'pointer' }}>
              <line x1={x1} y1={y} x2={x1 + step} y2={y} stroke="transparent" strokeWidth="26" pointerEvents="stroke" />
              <line
                x1={x1 + 6}
                y1={y}
                x2={x1 + step - 6}
                y2={y}
                stroke={owner === 'P1' ? '#FF2EA6' : owner === 'P2' ? '#00E5FF' : 'rgba(242,240,233,0.16)'}
                strokeWidth={owner ? 5 : 3}
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {vLines.map((owner, idx) => {
          const r = Math.floor(idx / N);
          const c = idx % N;
          const x = pad + c * step;
          const y1 = pad + r * step;
          return (
            <g key={`v-${idx}`} onClick={() => (!vsBot || turn === 'P1') && !finished && applyLine('v', idx, turn)} style={{ cursor: owner ? 'default' : 'pointer' }}>
              <line x1={x} y1={y1} x2={x} y2={y1 + step} stroke="transparent" strokeWidth="26" pointerEvents="stroke" />
              <line
                x1={x}
                y1={y1 + 6}
                x2={x}
                y2={y1 + step - 6}
                stroke={owner === 'P1' ? '#FF2EA6' : owner === 'P2' ? '#00E5FF' : 'rgba(242,240,233,0.16)'}
                strokeWidth={owner ? 5 : 3}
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
          onRestart={() => reset(vsBot)}
        />
      )}
    </div>
  );
}
