'use client';

import { useState, useEffect, useCallback } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { playSound } from '@/lib/sound';
import GameResultBanner from './GameResultBanner';

const PIECE_UNICODE = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
};
const PIECE_VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 100 };

function createInitialBoard() {
  const b = Array(64).fill(null);
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    b[c] = 'b' + back[c];
    b[8 + c] = 'bP';
    b[48 + c] = 'wP';
    b[56 + c] = 'w' + back[c];
  }
  return b;
}

function getPseudoMoves(board, idx) {
  const p = board[idx];
  if (!p) return [];
  const color = p[0];
  const type = p[1];
  const r = Math.floor(idx / 8);
  const c = idx % 8;
  const moves = [];
  const add = (nr, nc) => {
    if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) return false;
    const t = board[nr * 8 + nc];
    if (!t) {
      moves.push(nr * 8 + nc);
      return true;
    }
    if (t[0] !== color) moves.push(nr * 8 + nc);
    return false;
  };

  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    if (r + dir >= 0 && r + dir < 8 && !board[(r + dir) * 8 + c]) {
      moves.push((r + dir) * 8 + c);
      if (r === startRow && !board[(r + dir * 2) * 8 + c]) moves.push((r + dir * 2) * 8 + c);
    }
    for (const dc of [-1, 1]) {
      const nr = r + dir;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const target = board[nr * 8 + nc];
        if (target && target[0] !== color) moves.push(nr * 8 + nc);
      }
    }
  } else if (type === 'N') {
    for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) add(r + dr, c + dc);
  } else if (type === 'K') {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (dr || dc) add(r + dr, c + dc);
  } else {
    const dirs =
      type === 'R' ? [[-1,0],[1,0],[0,-1],[0,1]] :
      type === 'B' ? [[-1,-1],[-1,1],[1,-1],[1,1]] :
      [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
    for (const [dr, dc] of dirs) {
      let step = 1;
      while (add(r + dr * step, c + dc * step)) step++;
    }
  }
  return moves;
}

function isInCheck(board, color) {
  const kingIdx = board.findIndex((p) => p === `${color}K`);
  if (kingIdx < 0) return true;
  const opp = color === 'w' ? 'b' : 'w';
  for (let i = 0; i < 64; i++) {
    if (board[i]?.[0] === opp && getPseudoMoves(board, i).includes(kingIdx)) return true;
  }
  return false;
}

function applyMoveOnBoard(board, from, to) {
  const next = [...board];
  const piece = next[from];
  next[to] = piece;
  next[from] = null;
  const toRow = Math.floor(to / 8);
  if (piece === 'wP' && toRow === 0) next[to] = 'wQ';
  if (piece === 'bP' && toRow === 7) next[to] = 'bQ';
  return next;
}

function getLegalMoves(board, idx) {
  const p = board[idx];
  if (!p) return [];
  const color = p[0];
  return getPseudoMoves(board, idx).filter((to) => !isInCheck(applyMoveOnBoard(board, idx, to), color));
}

function getAllLegalMoves(board, color) {
  const all = [];
  for (let i = 0; i < 64; i++) {
    if (board[i]?.[0] === color) {
      for (const to of getLegalMoves(board, i)) all.push({ from: i, to });
    }
  }
  return all;
}

function pickBotMove(board) {
  const moves = getAllLegalMoves(board, 'b');
  if (!moves.length) return null;
  let best = moves[0];
  let bestScore = -9999;
  for (const m of moves) {
    let sc = Math.random() * 0.4;
    const cap = board[m.to];
    if (cap) sc += (PIECE_VAL[cap[1]] || 1) * 10;
    const after = applyMoveOnBoard(board, m.from, m.to);
    if (isInCheck(after, 'w')) sc += 3;
    const r = Math.floor(m.to / 8);
    const c = m.to % 8;
    if (r >= 2 && r <= 5 && c >= 2 && c <= 5) sc += 0.6;
    if (sc > bestScore) {
      bestScore = sc;
      best = m;
    }
  }
  return best;
}

export function ChessGame() {
  const [vsBot, setVsBot] = useState(true);
  const [board, setBoard] = useState(() => createInitialBoard());
  const [turn, setTurn] = useState('w');
  const [selected, setSelected] = useState(null);
  const [lastMove, setLastMove] = useState(null);
  const [finished, setFinished] = useState(null);

  const legalForSelected = selected !== null ? getLegalMoves(board, selected) : [];
  const inCheck = !finished && isInCheck(board, turn);

  const reset = useCallback((bot = vsBot) => {
    setVsBot(bot);
    setBoard(createInitialBoard());
    setTurn('w');
    setSelected(null);
    setLastMove(null);
    setFinished(null);
  }, [vsBot]);

  const makeMove = useCallback((from, to) => {
    const captured = board[to];
    const next = applyMoveOnBoard(board, from, to);
    const nextTurn = turn === 'w' ? 'b' : 'w';
    setBoard(next);
    setLastMove({ from, to });
    setSelected(null);
    playSound(captured ? 'correct' : 'tap');

    const oppMoves = getAllLegalMoves(next, nextTurn);
    if (oppMoves.length === 0) {
      const checkmate = isInCheck(next, nextTurn);
      const won = checkmate ? (!vsBot || turn === 'w') : false;
      const score = checkmate ? (won ? 1000 : 0) : 250;
      recordLocalGameResult({ slug: 'chess', won, score });
      setFinished({
        won,
        score,
        answer: checkmate ? `${turn === 'w' ? 'White' : 'Black'} wins by Checkmate!` : 'Stalemate Draw'
      });
      return;
    }
    setTurn(nextTurn);
  }, [board, turn, vsBot]);

  useEffect(() => {
    if (!vsBot || turn !== 'b' || finished) return undefined;
    const id = setTimeout(() => {
      const m = pickBotMove(board);
      if (m) makeMove(m.from, m.to);
    }, 420);
    return () => clearTimeout(id);
  }, [vsBot, turn, finished, board, makeMove]);

  function onSquareClick(idx) {
    if (finished) return;
    if (vsBot && turn !== 'w') return;

    if (selected !== null && legalForSelected.includes(idx)) {
      makeMove(selected, idx);
      return;
    }
    if (board[idx]?.[0] === turn) {
      setSelected(idx);
    } else {
      setSelected(null);
    }
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: inCheck ? '#FF5C7A' : 'var(--cyan)' }}>
          {finished ? finished.answer : inCheck ? `CHECK on ${turn === 'w' ? 'White' : 'Black'}!` : turn === 'w' ? 'White to Move' : vsBot ? 'Bot (Black) Thinking...' : 'Black to Move'}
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, minmax(0, 1fr))', maxWidth: 400, margin: '0 auto 16px', border: '2px solid var(--border-strong)', borderRadius: 10, overflow: 'hidden' }}>
        {board.map((piece, idx) => {
          const r = Math.floor(idx / 8);
          const c = idx % 8;
          const dark = (r + c) % 2 === 1;
          const isSel = selected === idx;
          const isLegal = legalForSelected.includes(idx);
          const isLast = lastMove && (lastMove.from === idx || lastMove.to === idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSquareClick(idx)}
              aria-label={`Square ${r},${c}`}
              style={{
                aspectRatio: '1 / 1',
                border: 0,
                padding: 0,
                position: 'relative',
                background: isSel ? 'rgba(255,46,166,0.42)' : isLast ? 'rgba(0,229,255,0.22)' : dark ? '#181625' : '#29263D',
                color: piece?.[0] === 'w' ? '#F2F0E9' : '#00E5FF',
                fontSize: 'clamp(1.2rem, 4.5vw, 1.75rem)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              {piece ? PIECE_UNICODE[piece] : ''}
              {isLegal && (
                <span
                  style={{
                    position: 'absolute',
                    width: piece ? '80%' : 10,
                    height: piece ? '80%' : 10,
                    borderRadius: '50%',
                    border: piece ? '2px solid var(--lime)' : undefined,
                    background: piece ? 'transparent' : 'rgba(197,243,106,0.75)',
                    pointerEvents: 'none'
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          gameTitle="CHESS"
          shareText={`TRENDPLAY · Chess\n♟️ ${finished.answer} · Score: ${finished.score}`}
          onRestart={() => reset(vsBot)}
        />
      )}
    </div>
  );
}
