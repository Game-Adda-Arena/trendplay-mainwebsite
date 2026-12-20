export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const TRACK_LEN = 48;

export const START_OFFSET_2P = { p1: 30, p2: 6 };
export const START_OFFSET_4P = { p1: 0, p2: 12, p3: 24, p4: 36 };

export const RULE_DESC = {
  A: 'Move 1 or 11 steps, OR bring out a New Ball',
  2: 'Move 2 steps, OR bring out a New Ball',
  3: 'Move 3 steps',
  4: 'Move -4 steps (backwards)',
  5: 'Move ANY open ball (yours or opponent) 5 steps',
  6: 'Move 6 steps',
  7: 'Split 7 steps across 2 balls (e.g. 3 + 4)',
  8: 'Move 8 steps',
  9: 'Move 9 steps',
  10: 'Move 10 steps OR discard',
  J: 'Swap your ball with an opponent’s open ball',
  Q: 'Opponent discards 1 card',
  K: 'Move 13 steps (kill-all on path) OR New Ball'
};

export function buildDeck52(rng = Math.random) {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${rank}${suit}`, rank, suit });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function getActivePlayers(playerCount = 2) {
  return playerCount === 4 ? ['p1', 'p2', 'p3', 'p4'] : ['p1', 'p2'];
}

export function getStartPos(playerCount, player) {
  return playerCount === 4 ? START_OFFSET_4P[player] : START_OFFSET_2P[player];
}

export function getOpponents(playerCount, player) {
  const all = getActivePlayers(playerCount);
  if (playerCount === 2) return all.filter((p) => p !== player);
  // 4P teams: p1+p3 vs p2+p4
  const partner = player === 'p1' ? 'p3' : player === 'p3' ? 'p1' : player === 'p2' ? 'p4' : 'p2';
  return all.filter((p) => p !== player && p !== partner);
}

export function getPartner(playerCount, player) {
  if (playerCount !== 4) return null;
  if (player === 'p1') return 'p3';
  if (player === 'p3') return 'p1';
  if (player === 'p2') return 'p4';
  return 'p2';
}

export function createJackarooState({ playerCount = 2, mode = 'bot', rng = Math.random } = {}) {
  const deck = buildDeck52(rng);
  const active = getActivePlayers(playerCount);
  const hands = { p1: [], p2: [], p3: [], p4: [] };
  let idx = 0;
  for (const pl of active) {
    hands[pl] = deck.slice(idx, idx + 4);
    idx += 4;
  }
  return {
    playerCount,
    mode,
    deck: deck.slice(idx),
    discardPile: [],
    hands,
    marbles: {
      p1: [-1, -1, -1, -1],
      p2: [-1, -1, -1, -1],
      p3: [-1, -1, -1, -1],
      p4: [-1, -1, -1, -1]
    },
    turn: 'p1',
    winner: null,
    reshuffleCount: 0
  };
}

export function dealRoundIfEmpty(state, rng = Math.random) {
  const active = getActivePlayers(state.playerCount);
  const allEmpty = active.every((pl) => state.hands[pl].length === 0);
  if (!allEmpty) return state;

  let deck = [...state.deck];
  let discardPile = [...state.discardPile];
  let reshuffleCount = state.reshuffleCount || 0;
  const needed = active.length * 4;

  if (deck.length < needed) {
    const recycled = [...deck, ...discardPile];
    for (let i = recycled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [recycled[i], recycled[j]] = [recycled[j], recycled[i]];
    }
    deck = recycled.length >= needed ? recycled : buildDeck52(rng);
    discardPile = [];
    reshuffleCount += 1;
  }

  const hands = { ...state.hands };
  let idx = 0;
  for (const pl of active) {
    hands[pl] = deck.slice(idx, idx + 4);
    idx += 4;
  }

  return {
    ...state,
    deck: deck.slice(idx),
    discardPile,
    hands,
    reshuffleCount
  };
}

function getOccupant(marbles, activePlayers, pos) {
  for (const pl of activePlayers) {
    for (let i = 0; i < 4; i++) {
      if (marbles[pl][i] === pos) return { player: pl, ballIdx: i };
    }
  }
  return null;
}

export function computeForwardDest(state, targetPlayer, currentPos, steps) {
  if (currentPos < 0 || currentPos >= 100) return null;
  const startPos = getStartPos(state.playerCount, targetPlayer);
  const walked = ((currentPos - startPos) % TRACK_LEN + TRACK_LEN) % TRACK_LEN;

  if (steps < 0) {
    // Backwards on outer track
    const dest = ((currentPos + steps) % TRACK_LEN + TRACK_LEN) % TRACK_LEN;
    return { dest, path: Array.from({ length: Math.abs(steps) }, (_, k) => ((currentPos - k - 1) % TRACK_LEN + TRACK_LEN) % TRACK_LEN) };
  }

  const nextWalked = walked + steps;
  if (nextWalked < TRACK_LEN) {
    const dest = (currentPos + steps) % TRACK_LEN;
    const path = Array.from({ length: steps }, (_, k) => (currentPos + k + 1) % TRACK_LEN);
    return { dest, path };
  }

  const homeIndex = nextWalked - TRACK_LEN;
  if (homeIndex >= 0 && homeIndex <= 3) {
    const dest = 100 + homeIndex;
    const path = [];
    for (let k = 1; k <= steps; k++) {
      const w = walked + k;
      path.push(w < TRACK_LEN ? (currentPos + k) % TRACK_LEN : 100 + (w - TRACK_LEN));
    }
    return { dest, path };
  }

  return null;
}

function findPathKills(state, movingPlayer, path, killAllOnPath) {
  const active = getActivePlayers(state.playerCount);
  const kills = [];
  const checkPositions = killAllOnPath ? path : [path[path.length - 1]];
  for (const pos of checkPositions) {
    if (pos >= 100) continue;
    const occ = getOccupant(state.marbles, active, pos);
    if (occ && occ.player !== movingPlayer) {
      if (killAllOnPath || pos === path[path.length - 1]) {
        kills.push(occ);
      }
    }
  }
  return kills;
}

export function getLegalMoves(state, player, card) {
  if (!card || state.winner) return [];
  const rank = card.rank;
  const active = getActivePlayers(state.playerCount);
  const myMarbles = state.marbles[player];
  const moves = [];

  const isOwnOccupied = (pl, pos) => {
    if (pos >= 100) return state.marbles[pl].includes(pos);
    return state.marbles[pl].includes(pos);
  };

  // Entry for A, 2, K
  if (rank === 'A' || rank === '2' || rank === 'K') {
    const startPos = getStartPos(state.playerCount, player);
    const baseIdx = myMarbles.findIndex((p) => p === -1);
    if (baseIdx !== -1 && !myMarbles.includes(startPos)) {
      const occ = getOccupant(state.marbles, active, startPos);
      moves.push({
        type: 'enter',
        ballIdx: baseIdx,
        dest: startPos,
        kills: occ && occ.player !== player ? [occ] : []
      });
    }
  }

  // Forward / backward step moves
  const stepOptions =
    rank === 'A' ? [1, 11] :
    rank === '2' ? [2] :
    rank === '3' ? [3] :
    rank === '4' ? [-4] :
    rank === '6' ? [6] :
    rank === '8' ? [8] :
    rank === '9' ? [9] :
    rank === '10' ? [10] :
    rank === 'K' ? [13] : [];

  for (const steps of stepOptions) {
    myMarbles.forEach((pos, ballIdx) => {
      if (pos < 0 || pos >= 100) return;
      const res = computeForwardDest(state, player, pos, steps);
      if (!res) return;
      if (isOwnOccupied(player, res.dest)) return;
      const kills = findPathKills(state, player, res.path, rank === 'K');
      moves.push({
        type: 'move',
        targetPlayer: player,
        ballIdx,
        steps,
        dest: res.dest,
        path: res.path,
        kills
      });
    });
  }

  // 5: Move ANY open ball (yours or opponent) 5 steps
  if (rank === '5') {
    for (const pl of active) {
      state.marbles[pl].forEach((pos, ballIdx) => {
        if (pos < 0 || pos >= 100) return;
        const res = computeForwardDest(state, pl, pos, 5);
        if (!res) return;
        if (state.marbles[pl].includes(res.dest)) return;
        const kills = findPathKills(state, pl, res.path, false);
        moves.push({
          type: 'move',
          targetPlayer: pl,
          ballIdx,
          steps: 5,
          dest: res.dest,
          path: res.path,
          kills
        });
      });
    }
  }

  // 7: Split 7 steps across 2 balls (or 7 on 1 ball if only 1 open)
  if (rank === '7') {
    const openIdx = myMarbles.map((p, i) => (p >= 0 && p < 100 ? i : -1)).filter((i) => i !== -1);
    if (openIdx.length >= 2) {
      for (let a = 0; a < openIdx.length; a++) {
        for (let b = 0; b < openIdx.length; b++) {
          if (a === b) continue;
          const ballA = openIdx[a];
          const ballB = openIdx[b];
          for (let sA = 1; sA <= 6; sA++) {
            const sB = 7 - sA;
            const resA = computeForwardDest(state, player, myMarbles[ballA], sA);
            const resB = computeForwardDest(state, player, myMarbles[ballB], sB);
            if (!resA || !resB) continue;
            if (resA.dest === resB.dest) continue;
            if (myMarbles.includes(resA.dest) || myMarbles.includes(resB.dest)) continue;
            moves.push({
              type: 'split7',
              ballA,
              stepsA: sA,
              destA: resA.dest,
              pathA: resA.path,
              ballB,
              stepsB: sB,
              destB: resB.dest,
              pathB: resB.path,
              kills: [
                ...findPathKills(state, player, resA.path, false),
                ...findPathKills(state, player, resB.path, false)
              ]
            });
          }
        }
      }
    } else if (openIdx.length === 1) {
      const ballIdx = openIdx[0];
      const res = computeForwardDest(state, player, myMarbles[ballIdx], 7);
      if (res && !myMarbles.includes(res.dest)) {
        moves.push({
          type: 'move',
          targetPlayer: player,
          ballIdx,
          steps: 7,
          dest: res.dest,
          path: res.path,
          kills: findPathKills(state, player, res.path, false)
        });
      }
    }
  }

  // J: Swap with opponent's open ball
  if (rank === 'J') {
    const opponents = getOpponents(state.playerCount, player);
    myMarbles.forEach((myPos, myBallIdx) => {
      if (myPos < 0 || myPos >= 100) return;
      for (const opp of opponents) {
        state.marbles[opp].forEach((oppPos, oppBallIdx) => {
          if (oppPos < 0 || oppPos >= 100) return;
          moves.push({
            type: 'swap',
            myBallIdx,
            oppPlayer: opp,
            oppBallIdx
          });
        });
      }
    });
  }

  // Q & 10: Discard opponent card
  if (rank === 'Q' || rank === '10') {
    const opponents = getOpponents(state.playerCount, player);
    for (const opp of opponents) {
      if (state.hands[opp].length > 0) {
        moves.push({ type: 'discard_opp', oppPlayer: opp });
      }
    }
  }

  // Fallback burn/discard if no moves
  if (moves.length === 0) {
    moves.push({ type: 'burn' });
  }

  return moves;
}

export function checkJackarooWinner(state) {
  const isHome = (pl) => state.marbles[pl].every((p) => p >= 100);
  if (state.playerCount === 2) {
    if (isHome('p1')) return 'p1';
    if (isHome('p2')) return 'p2';
    return null;
  }
  if (isHome('p1') && isHome('p3')) return 'team_1_3';
  if (isHome('p2') && isHome('p4')) return 'team_2_4';
  return null;
}

export function applyJackarooMove(state, player, cardId, move, rng = Math.random) {
  const hand = state.hands[player];
  const cardIdx = hand.findIndex((c) => c.id === cardId);
  if (cardIdx === -1) return { state, log: 'Card not in hand.' };

  const card = hand[cardIdx];
  const nextHands = {
    ...state.hands,
    [player]: hand.filter((_, i) => i !== cardIdx)
  };
  const nextMarbles = {
    p1: [...state.marbles.p1],
    p2: [...state.marbles.p2],
    p3: [...state.marbles.p3],
    p4: [...state.marbles.p4]
  };
  const nextDiscard = [...state.discardPile, card];
  let log = '';

  const applyKills = (kills = []) => {
    for (const k of kills) {
      nextMarbles[k.player][k.ballIdx] = -1;
    }
  };

  if (move.type === 'enter') {
    applyKills(move.kills);
    nextMarbles[player][move.ballIdx] = move.dest;
    log = `${player.toUpperCase()} played ${card.id} to bring out a new marble!`;
  } else if (move.type === 'move') {
    const tp = move.targetPlayer || player;
    applyKills(move.kills);
    nextMarbles[tp][move.ballIdx] = move.dest;
    log = `${player.toUpperCase()} played ${card.id} (${move.steps > 0 ? '+' : ''}${move.steps} steps)${move.kills?.length ? ` · Killed ${move.kills.length}!` : ''}`;
  } else if (move.type === 'split7') {
    applyKills(move.kills);
    nextMarbles[player][move.ballA] = move.destA;
    nextMarbles[player][move.ballB] = move.destB;
    log = `${player.toUpperCase()} split 7 (${move.stepsA} + ${move.stepsB})!`;
  } else if (move.type === 'swap') {
    const myPos = nextMarbles[player][move.myBallIdx];
    const oppPos = nextMarbles[move.oppPlayer][move.oppBallIdx];
    nextMarbles[player][move.myBallIdx] = oppPos;
    nextMarbles[move.oppPlayer][move.oppBallIdx] = myPos;
    log = `${player.toUpperCase()} played J to swap with ${move.oppPlayer.toUpperCase()}!`;
  } else if (move.type === 'discard_opp') {
    const oppHand = nextHands[move.oppPlayer];
    if (oppHand.length > 0) {
      const rIdx = Math.floor(rng() * oppHand.length);
      const removed = oppHand[rIdx];
      nextHands[move.oppPlayer] = oppHand.filter((_, i) => i !== rIdx);
      nextDiscard.push(removed);
      log = `${player.toUpperCase()} played ${card.id}: ${move.oppPlayer.toUpperCase()} discarded ${removed.id}!`;
    } else {
      log = `${player.toUpperCase()} played ${card.id}.`;
    }
  } else {
    log = `${player.toUpperCase()} discarded ${card.id}.`;
  }

  const active = getActivePlayers(state.playerCount);
  const nextTurn = active[(active.indexOf(player) + 1) % active.length];

  let nextState = {
    ...state,
    hands: nextHands,
    marbles: nextMarbles,
    discardPile: nextDiscard,
    turn: nextTurn
  };

  const winner = checkJackarooWinner(nextState);
  if (winner) {
    nextState = { ...nextState, winner };
  } else {
    nextState = dealRoundIfEmpty(nextState, rng);
  }

  return { state: nextState, log };
}
