/**
 * Pure Classic Ludo Rules Engine
 * Defaults flagged:
 * - Safe squares: 4 colored start squares (0, 13, 26, 39) + 4 star squares (8, 21, 34, 47).
 * - Stack protection (default = true): 2+ tokens of the same color on one square cannot be captured.
 * - Three consecutive 6s cancel the turn and reset consecutiveSixes.
 */

export const OUTER_PATH = [
  [6,1],[6,2],[6,3],[6,4],[6,5],
  [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],
  [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],
  [8,13],[8,12],[8,11],[8,10],[8,9],
  [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],
  [13,6],[12,6],[11,6],[10,6],[9,6],
  [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]
];

export const HOME_STRETCH = {
  red: [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
  blue: [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
  yellow: [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
  green: [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]
};

export const START_OFFSET = { red: 0, blue: 13, yellow: 26, green: 39 };
export const SAFE_GLOBAL = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export const LUDO_PLAYERS = {
  red: { name: 'Red', hex: '#EF233C', hi: '#FCA5A5', dark: '#991B1B', basePx: [[44,44],[76,44],[44,76],[76,76]] },
  blue: { name: 'Blue', hex: '#0095FF', hi: '#93C5FD', dark: '#075985', basePx: [[224,44],[256,44],[224,76],[256,76]] },
  yellow: { name: 'Yellow', hex: '#FFB800', hi: '#FEF08A', dark: '#92400E', basePx: [[224,224],[256,224],[224,256],[256,256]] },
  green: { name: 'Green', hex: '#18C918', hi: '#86EFAC', dark: '#14532D', basePx: [[44,224],[76,224],[44,256],[76,256]] }
};

export function createLudoState(playerCount = 2) {
  const activePlayers = playerCount === 4 ? ['red', 'blue', 'yellow', 'green'] : ['red', 'yellow'];
  return {
    activePlayers,
    tokens: {
      red: [-1, -1, -1, -1],
      blue: [-1, -1, -1, -1],
      yellow: [-1, -1, -1, -1],
      green: [-1, -1, -1, -1]
    },
    turn: 'red',
    consecutiveSixes: 0,
    winner: null
  };
}

export function getTokenPixel(player, progress, idx) {
  if (progress < 0) return LUDO_PLAYERS[player].basePx[idx];
  if (progress >= 57) return [150, 150];
  if (progress >= 51) {
    const [r, c] = HOME_STRETCH[player][progress - 51];
    return [c * 20 + 10, r * 20 + 10];
  }
  const gIdx = (START_OFFSET[player] + progress) % 52;
  const [r, c] = OUTER_PATH[gIdx];
  return [c * 20 + 10, r * 20 + 10];
}

export function legalMoves(state, die) {
  if (state.winner || die < 1 || die > 6) return [];
  const arr = state.tokens[state.turn] || [];
  const moves = [];
  for (let i = 0; i < arr.length; i++) {
    const p = arr[i];
    if (p >= 57) continue;
    if (p < 0) {
      if (die === 6) moves.push(i);
    } else if (p + die <= 57) {
      moves.push(i);
    }
  }
  return moves;
}

export function nextPlayer(state) {
  const idx = state.activePlayers.indexOf(state.turn);
  return state.activePlayers[(idx + 1) % state.activePlayers.length];
}

/**
 * Checks three-sixes rule before moving.
 * Returns { cancelled: boolean, state }
 */
export function registerRoll(state, die) {
  if (die === 6 && state.consecutiveSixes + 1 >= 3) {
    return {
      cancelled: true,
      state: {
        ...state,
        turn: nextPlayer(state),
        consecutiveSixes: 0
      }
    };
  }
  return {
    cancelled: false,
    state: {
      ...state,
      consecutiveSixes: die === 6 ? state.consecutiveSixes + 1 : 0
    }
  };
}

export function applyMove(state, tokenIdx, die) {
  const legal = legalMoves(state, die);
  if (!legal.includes(tokenIdx)) {
    return { valid: false, captured: false, bonusRoll: false, reachedHome: false, state };
  }

  const player = state.turn;
  const nextTokens = {
    red: [...state.tokens.red],
    blue: [...state.tokens.blue],
    yellow: [...state.tokens.yellow],
    green: [...state.tokens.green]
  };

  const cur = nextTokens[player][tokenIdx];
  const nextPos = cur < 0 ? 0 : cur + die;
  nextTokens[player][tokenIdx] = nextPos;

  let captured = false;
  if (nextPos >= 0 && nextPos < 51) {
    const gIdx = (START_OFFSET[player] + nextPos) % 52;
    if (!SAFE_GLOBAL.has(gIdx)) {
      for (const opp of state.activePlayers) {
        if (opp === player) continue;
        // Count stacked opponent tokens on gIdx (default: 2+ tokens form a protected stack)
        const matchingIndices = [];
        nextTokens[opp].forEach((op, idx) => {
          if (op >= 0 && op < 51 && (START_OFFSET[opp] + op) % 52 === gIdx) {
            matchingIndices.push(idx);
          }
        });
        if (matchingIndices.length === 1) {
          nextTokens[opp][matchingIndices[0]] = -1;
          captured = true;
        }
      }
    }
  }

  const reachedHome = nextPos === 57;
  const won = nextTokens[player].every((p) => p >= 57);
  const bonusRoll = !won && (die === 6 || captured || reachedHome);
  const nextTurn = bonusRoll ? player : nextPlayer(state);

  return {
    valid: true,
    captured,
    bonusRoll,
    reachedHome,
    state: {
      ...state,
      tokens: nextTokens,
      turn: nextTurn,
      consecutiveSixes: bonusRoll && die === 6 ? state.consecutiveSixes : 0,
      winner: won ? player : null
    }
  };
}
