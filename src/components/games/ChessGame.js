'use client';

import { useState, useEffect, useCallback } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { readEconomy } from '@/lib/economy';
import { playSound } from '@/lib/sound';
import { getIconUrls } from '@/lib/icons';
import Icon from '@/components/Icon';
import GameResultBanner from './GameResultBanner';

const PIECE_VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 100 };

const CHESS_ICON_MAP = {
  wK: 'chess-w-king',
  wQ: 'chess-w-queen',
  wR: 'chess-w-rook',
  wB: 'chess-w-bishop',
  wN: 'chess-w-knight',
  wP: 'chess-w-pawn',
  bK: 'chess-b-king',
  bQ: 'chess-b-queen',
  bR: 'chess-b-rook',
  bB: 'chess-b-bishop',
  bN: 'chess-b-knight',
  bP: 'chess-b-pawn'
};

function ChessPieceSvg({ piece, size = 44 }) {
  const [imgErr, setImgErr] = useState(false);
  if (!piece) return null;
  const iconName = CHESS_ICON_MAP[piece];
  if (iconName && !imgErr) {
    const urls = getIconUrls(iconName, size);
    if (urls) {
      return (
        <img
          src={urls.src}
          srcSet={urls.srcSet}
          alt={piece}
          width={size}
          height={size}
          draggable={false}
          onError={() => setImgErr(true)}
          style={{ width: '86%', height: '86%', objectFit: 'contain', borderRadius: '18%', pointerEvents: 'none' }}
        />
      );
    }
  }
  const isWhite = piece[0] === 'w';
  const type = piece[1];
  const fill = isWhite ? '#F2F0E9' : '#141926';
  const stroke = isWhite ? '#181524' : '#00E5FF';

  return (
    <svg viewBox="0 0 45 45" width="80%" height="80%" style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.55))' }} aria-hidden="true">
      {type === 'P' && (
        <path d="M22.5 9a4 4 0 0 0-4 4c0 1.3.6 2.5 1.5 3.2-2.6 1.2-4.5 3.8-4.5 6.8 0 1.6.5 3.1 1.4 4.3-2.5 1.5-4.4 4.2-4.9 7.7h21c-.5-3.5-2.4-6.2-4.9-7.7.9-1.2 1.4-2.7 1.4-4.3 0-3-1.9-5.6-4.5-6.8.9-.7 1.5-1.9 1.5-3.2a4 4 0 0 0-4-4z" fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
      )}
      {type === 'R' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          <path d="M11 36h23v-4H11v4zm3-4h17l-2-14H16l-2 14zm-2-14h21v-6h-4v3h-4v-3h-5v3h-4v-3h-4v6z" />
        </g>
      )}
      {type === 'N' && (
        <path d="M14 36h20v-4c-2-3-2-7-1-11 1-4-1-9-5-11l-1-3-3 2c-4 0-8 3-10 7l4 3 4-1-4 5c-2 2-2 6 0 9H14v4z" fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
      )}
      {type === 'B' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          <circle cx="22.5" cy="8.5" r="2.5" />
          <path d="M15 36h15v-3.5c-2-1-2-2.5-1.5-4 3-3 4-7 2-11-1.5-3-4.5-5-8-5.5-3.5.5-6.5 2.5-8 5.5-2 4-1 8 2 11 .5 1.5.5 3-1.5 4V36z" />
          <path d="M19 20l7 7m0-7l-7 7" stroke={stroke} strokeWidth="1.8" />
        </g>
      )}
      {type === 'Q' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.1" strokeLinejoin="round">
          <circle cx="9" cy="14" r="2.2" />
          <circle cx="15.5" cy="10" r="2.2" />
          <circle cx="22.5" cy="8" r="2.4" />
          <circle cx="29.5" cy="10" r="2.2" />
          <circle cx="36" cy="14" r="2.2" />
          <path d="M10 16l4 13h17l4-13-7 7-5.5-11-5.5 11-7-7zM12 34h21v3H12z" />
        </g>
      )}
      {type === 'K' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          <path d="M22.5 6v7M19 9.5h7" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M13 36h19v-4H13v4zm1.5-4l-3.5-9c-1-3 2-7 6-7 2.5 0 4.5 1.5 5.5 3 1-1.5 3-3 5.5-3 4 0 7 4 6 7l-3.5 9h-16z" />
        </g>
      )}
    </svg>
  );
}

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

const BOARD_PALETTES = {
  'board-dark': { light: '#2E2A42', dark: '#171424', border: 'rgba(242,240,233,0.22)' },
  'board-cyber': { light: '#163547', dark: '#0B1622', border: '#00E5FF' },
  'board-wood': { light: '#D4A373', dark: '#7F4F24', border: '#F59E0B' }
};

export function ChessGame({ lobbyConfig }) {
  const [vsBot, setVsBot] = useState(lobbyConfig?.mode !== 'passplay');
  const [board, setBoard] = useState(() => createInitialBoard());
  const [turn, setTurn] = useState('w');
  const [selected, setSelected] = useState(null);
  const [lastMove, setLastMove] = useState(null);
  const [captured, setCaptured] = useState({ w: [], b: [] });
  const [boardTheme, setBoardTheme] = useState('board-dark');
  const [finished, setFinished] = useState(null);

  useEffect(() => {
    const eco = readEconomy();
    setBoardTheme(eco.equippedBoard || 'board-dark');
  }, []);

  const palette = BOARD_PALETTES[boardTheme] || BOARD_PALETTES['board-dark'];
  const legalForSelected = selected !== null ? getLegalMoves(board, selected) : [];
  const inCheck = !finished && isInCheck(board, turn);

  const reset = useCallback((bot = vsBot) => {
    setVsBot(bot);
    setBoard(createInitialBoard());
    setTurn('w');
    setSelected(null);
    setLastMove(null);
    setCaptured({ w: [], b: [] });
    setFinished(null);
  }, [vsBot]);

  const makeMove = useCallback((from, to) => {
    const cap = board[to];
    if (cap) {
      setCaptured((prev) => ({
        ...prev,
        [turn]: [...prev[turn], cap]
      }));
    }
    const next = applyMoveOnBoard(board, from, to);
    const nextTurn = turn === 'w' ? 'b' : 'w';
    setBoard(next);
    setLastMove({ from, to });
    setSelected(null);
    playSound(cap ? 'correct' : 'tap');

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: inCheck ? '#FF5C7A' : 'var(--cyan)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {finished && <Icon name="chess-checkmate" size={22} alt="" />}
          {!finished && inCheck && <Icon name="chess-check" size={22} alt="" />}
          <span>{finished ? finished.answer : inCheck ? `CHECK on ${turn === 'w' ? 'White' : 'Black'}!` : turn === 'w' ? 'White to Move' : vsBot ? 'Bot (Black) Thinking...' : 'Black to Move'}</span>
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

      {/* Captured tray */}
      <div style={{ display: 'flex', justifyContent: 'space-between', maxWidth: 416, margin: '0 auto 8px', minHeight: 24, fontSize: '0.8rem' }}>
        <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          {captured.w.map((p, i) => <span key={i} style={{ width: 20, height: 20, display: 'inline-flex' }}><ChessPieceSvg piece={p} size={20} /></span>)}
        </div>
        <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          {captured.b.map((p, i) => <span key={i} style={{ width: 20, height: 20, display: 'inline-flex' }}><ChessPieceSvg piece={p} size={20} /></span>)}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, minmax(0, 1fr))', maxWidth: 416, margin: '0 auto 16px', border: `2px solid ${palette.border}`, borderRadius: 10, overflow: 'hidden', boxShadow: '0 12px 32px rgba(0,0,0,0.45)' }}>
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
              aria-label={`Square ${'ABCDEFGH'[c]}${8 - r}`}
              style={{
                aspectRatio: '1 / 1',
                border: 0,
                padding: 0,
                position: 'relative',
                background: isSel ? 'rgba(255,46,166,0.45)' : isLast ? 'rgba(0,229,255,0.28)' : dark ? palette.dark : palette.light,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              {c === 0 && (
                <span style={{ position: 'absolute', top: 2, left: 3, fontSize: '0.55rem', opacity: 0.45, color: dark ? '#fff' : '#000', fontWeight: 700 }}>
                  {8 - r}
                </span>
              )}
              {r === 7 && (
                <span style={{ position: 'absolute', bottom: 1, right: 3, fontSize: '0.55rem', opacity: 0.45, color: dark ? '#fff' : '#000', fontWeight: 700 }}>
                  {'abcdefgh'[c]}
                </span>
              )}
              <ChessPieceSvg piece={piece} />
              {isLegal && (
                <span
                  style={{
                    position: 'absolute',
                    width: piece ? '82%' : 11,
                    height: piece ? '82%' : 11,
                    borderRadius: '50%',
                    border: piece ? '2.5px solid #C5F36A' : undefined,
                    background: piece ? 'transparent' : 'rgba(197,243,106,0.82)',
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
