/**
 * Pure Dots & Boxes rules engine and calibrated bot AI.
 */

export function createDotsState(N = 4) {
  const size = Math.max(3, Math.min(6, Number(N) || 4));
  return {
    N: size,
    hLines: Array(size * (size - 1)).fill(0),
    vLines: Array((size - 1) * size).fill(0),
    boxes: Array((size - 1) * (size - 1)).fill(0),
    turn: 1,
    lastMove: null
  };
}

export function boxEdges(N, r, c) {
  return {
    top: r * (N - 1) + c,
    bottom: (r + 1) * (N - 1) + c,
    left: r * N + c,
    right: r * N + (c + 1)
  };
}

export function countBoxSides(state, r, c) {
  const { top, bottom, left, right } = boxEdges(state.N, r, c);
  return (
    (state.hLines[top] ? 1 : 0) +
    (state.hLines[bottom] ? 1 : 0) +
    (state.vLines[left] ? 1 : 0) +
    (state.vLines[right] ? 1 : 0)
  );
}

export function legalMoves(state) {
  const moves = [];
  for (let i = 0; i < state.hLines.length; i += 1) {
    if (!state.hLines[i]) moves.push({ type: 'h', idx: i });
  }
  for (let i = 0; i < state.vLines.length; i += 1) {
    if (!state.vLines[i]) moves.push({ type: 'v', idx: i });
  }
  return moves;
}

export function applyLine(state, type, idx, actor = state.turn) {
  const isH = type === 'h';
  const arr = isH ? state.hLines : state.vLines;
  if (idx < 0 || idx >= arr.length || arr[idx]) {
    return { state, captured: 0, bonusTurn: false, valid: false };
  }

  const hLines = [...state.hLines];
  const vLines = [...state.vLines];
  const boxes = [...state.boxes];
  if (isH) hLines[idx] = actor;
  else vLines[idx] = actor;

  let captured = 0;
  const side = state.N - 1;
  const nextDraft = { ...state, hLines, vLines, boxes };

  for (let r = 0; r < side; r += 1) {
    for (let c = 0; c < side; c += 1) {
      const bi = r * side + c;
      if (!boxes[bi] && countBoxSides(nextDraft, r, c) === 4) {
        boxes[bi] = actor;
        captured += 1;
      }
    }
  }

  const bonusTurn = captured > 0;
  const nextTurn = bonusTurn ? actor : (actor === 1 ? 2 : 1);

  return {
    state: {
      ...nextDraft,
      turn: nextTurn,
      lastMove: { type, idx, actor }
    },
    captured,
    bonusTurn,
    valid: true
  };
}

export function scoreOf(state) {
  let p1 = 0;
  let p2 = 0;
  for (const b of state.boxes) {
    if (b === 1) p1 += 1;
    else if (b === 2) p2 += 1;
  }
  return { p1, p2, total: state.boxes.length };
}

export function isFinished(state) {
  return state.boxes.every((b) => b !== 0);
}

function createsThirdSide(state) {
  const side = state.N - 1;
  for (let r = 0; r < side; r += 1) {
    for (let c = 0; c < side; c += 1) {
      const bi = r * side + c;
      if (!state.boxes[bi] && countBoxSides(state, r, c) === 3) {
        return true;
      }
    }
  }
  return false;
}

function measureGreedyChain(state, actor) {
  let cur = state;
  let total = 0;
  while (true) {
    const moves = legalMoves(cur);
    const scoring = moves.find((m) => applyLine(cur, m.type, m.idx, actor).captured > 0);
    if (!scoring) break;
    const res = applyLine(cur, scoring.type, scoring.idx, actor);
    total += res.captured;
    cur = res.state;
  }
  return total;
}

export function botMove(state, difficulty = 'medium', rng = Math.random) {
  const moves = legalMoves(state);
  if (!moves.length) return null;

  if (difficulty === 'easy') {
    return moves[Math.floor(rng() * moves.length)];
  }

  const actor = state.turn;
  const scoringMoves = [];
  const safeMoves = [];

  for (const m of moves) {
    const res = applyLine(state, m.type, m.idx, actor);
    if (res.captured > 0) {
      scoringMoves.push({ move: m, captured: res.captured });
    } else if (!createsThirdSide(res.state)) {
      safeMoves.push(m);
    }
  }

  if (scoringMoves.length > 0) {
    scoringMoves.sort((a, b) => b.captured - a.captured);
    return scoringMoves[0].move;
  }

  if (safeMoves.length > 0) {
    return safeMoves[Math.floor(rng() * safeMoves.length)];
  }

  if (difficulty === 'hard') {
    const opponent = actor === 1 ? 2 : 1;
    let bestMove = moves[0];
    let bestChain = Infinity;
    for (const m of moves) {
      const res = applyLine(state, m.type, m.idx, actor);
      const chain = measureGreedyChain(res.state, opponent);
      if (chain < bestChain) {
        bestChain = chain;
        bestMove = m;
      }
    }
    return bestMove;
  }

  return moves[Math.floor(rng() * moves.length)];
}
