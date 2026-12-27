export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const BOARDS = {
  2: { trackLen: 56, starts: { p1: 0, p2: 28 }, laneLen: 4 },
  4: { trackLen: 76, starts: { p1: 0, p2: 19, p3: 38, p4: 57 }, laneLen: 4 }
};

export const CARD_RULES = {
  A: { move: [1, 11], enter: true, badge: '1/11', desc: 'Move 1 or 11 steps, OR bring a new stone out' },
  2: { move: [2], enter: true, badge: '2', desc: 'Move 2 steps, OR bring a new stone out' },
  3: { move: [3], badge: '3', desc: 'Move 3 steps forward' },
  4: { move: [-4], badge: '-4', desc: 'Move 4 steps backward' },
  5: { moveAny: 5, badge: '5 ANY', desc: 'Move ANY stone forward 5 steps' },
  6: { move: [6], badge: '6', desc: 'Move 6 steps forward' },
  7: { split: 7, badge: '7 SPLIT', desc: 'Split 7 steps across two of your stones' },
  8: { move: [8], badge: '8', desc: 'Move 8 steps forward' },
  9: { move: [9], badge: '9', desc: 'Move 9 steps forward' },
  10: { move: [10], discardOpp: true, badge: '10/DROP', desc: 'Move 10 steps forward, OR make an opponent discard 1 random card' },
  J: { swap: true, badge: 'SWAP', desc: 'Swap one of your stones with an opponent’s stone' },
  Q: { discardOpp: true, badge: 'Q/DROP', desc: 'Choose an opponent with cards to discard 1 random card (no 12-step move)' },
  K: { move: [13], killAll: true, enter: true, badge: '13/KILL', desc: 'Move 13 steps (kill-all on path), OR bring a new stone out' }
};

export const RULE_DESC = Object.fromEntries(
  Object.entries(CARD_RULES).map(([k, v]) => [k, v.desc])
);

export const TURN_SECONDS = 15;
export const DISCARD_TARGET = 'next';
export const STAR_SHORTCUTS_2P = { 47: 5, 19: 33 };

export function getBoardConfig(playerCount = 2) {
  return BOARDS[playerCount === 4 ? 4 : 2];
}

export function getActivePlayers(playerCount = 2) {
  return playerCount === 4 ? ['p1', 'p2', 'p3', 'p4'] : ['p1', 'p2'];
}

export function getStartPos(playerCount, player) {
  return getBoardConfig(playerCount).starts[player];
}

export function getEntryIndex(playerCount, player) {
  const cfg = getBoardConfig(playerCount);
  return (cfg.starts[player] - 2 + cfg.trackLen) % cfg.trackLen;
}

export function getPartner(playerCount, player) {
  if (playerCount !== 4) return null;
  if (player === 'p1') return 'p3';
  if (player === 'p3') return 'p1';
  if (player === 'p2') return 'p4';
  return 'p2';
}

export function getOpponents(playerCount, player) {
  const all = getActivePlayers(playerCount);
  const partner = getPartner(playerCount, player);
  return all.filter((p) => p !== player && p !== partner);
}

export function isPlayerAllHome(state, player) {
  return state.marbles[player].every((p) => p >= 100);
}

export function getControlledPlayer(state, turnPlayer) {
  if (state.playerCount === 4 && isPlayerAllHome(state, turnPlayer)) {
    const partner = getPartner(4, turnPlayer);
    if (partner && !isPlayerAllHome(state, partner)) return partner;
  }
  return turnPlayer;
}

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

export function createJackarooState({ playerCount = 2, mode = 'bot', difficulty = 'medium', rng = Math.random } = {}) {
  const deck = buildDeck52(rng);
  const active = getActivePlayers(playerCount);
  const hands = { p1: [], p2: [], p3: [], p4: [] };
  let idx = 0;
  for (const pl of active) {
    hands[pl] = deck.slice(idx, idx + 4);
    idx += 4;
  }
  return {
    playerCount: playerCount === 4 ? 4 : 2,
    mode,
    difficulty,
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
  if (pos < 0 || pos >= 100) return null;
  for (const pl of activePlayers) {
    for (let i = 0; i < 4; i++) {
      if (marbles[pl][i] === pos) return { player: pl, ballIdx: i };
    }
  }
  return null;
}

function isStartLockedAt(state, pos, movingPlayer) {
  const active = getActivePlayers(state.playerCount);
  for (const pl of active) {
    const startPos = getStartPos(state.playerCount, pl);
    if (pos === startPos && state.marbles[pl].includes(startPos)) {
      // Locked start hole blocks everyone except the owner when leaving it
      return true;
    }
  }
  return false;
}

export function computeStoneMove(state, targetPlayer, currentPos, steps) {
  const cfg = getBoardConfig(state.playerCount);
  const { trackLen, laneLen } = cfg;
  const ownStones = state.marbles[targetPlayer];

  if (currentPos < 0) return null;

  // Inside home lane (100..103 = slots 1..4)
  if (currentPos >= 100) {
    if (steps <= 0) return null; // cannot move backward in lane
    const curSlot = currentPos - 99;
    const nextSlot = curSlot + steps;
    if (nextSlot > laneLen) return null;
    for (let s = curSlot + 1; s <= nextSlot; s++) {
      if (ownStones.includes(99 + s)) return null;
    }
    const path = [];
    for (let s = curSlot + 1; s <= nextSlot; s++) path.push(99 + s);
    return { dest: 99 + nextSlot, path };
  }

  // Backward move on outer track
  if (steps < 0) {
    const path = [];
    let cursor = currentPos;
    for (let k = 0; k < Math.abs(steps); k++) {
      cursor = (cursor - 1 + trackLen) % trackLen;
      if (isStartLockedAt(state, cursor, targetPlayer)) return null;
      path.push(cursor);
    }
    let dest = cursor;
    // Connected star jump (2P): if landing on 47 or 19, jump to connected 5th-hole star (5 or 33)
    if (state.playerCount === 2 && STAR_SHORTCUTS_2P[dest] !== undefined) {
      const jumped = STAR_SHORTCUTS_2P[dest];
      if (!ownStones.includes(jumped)) {
        dest = jumped;
        path.push(jumped);
      }
    }
    if (ownStones.includes(dest)) return null;
    return { dest, path };
  }

  const startPos = getStartPos(state.playerCount, targetPlayer);
  const walked = (currentPos - startPos + trackLen) % trackLen;
  const entryWalked = trackLen - 2; // middle hole of tip row, 2 holes before start

  // If stone is on a connected star portal (47 or 19 in 2P) and next start is locked, allow 1-step jump across star bridge
  if (state.playerCount === 2 && STAR_SHORTCUTS_2P[currentPos] !== undefined && steps >= 1) {
    const bridgePos = STAR_SHORTCUTS_2P[currentPos];
    const remaining = steps - 1;
    const bridgeDest = (bridgePos + remaining) % trackLen;
    let blocked = false;
    const bridgePath = [bridgePos];
    for (let k = 1; k <= remaining; k++) {
      const p = (bridgePos + k) % trackLen;
      if (isStartLockedAt(state, p, targetPlayer)) {
        blocked = true;
        break;
      }
      bridgePath.push(p);
    }
    if (!blocked && !ownStones.includes(bridgeDest)) {
      // If normal path is blocked by locked start, take the star bridge
      const normalFirstCheck = (currentPos + 1) % trackLen;
      if (isStartLockedAt(state, normalFirstCheck, targetPlayer) || walked > entryWalked) {
        return { dest: bridgeDest, path: bridgePath };
      }
    }
  }

  // Stone at walked === trackLen - 1 (1 hole before start) wraps around outer track
  if (walked > entryWalked) {
    const path = [];
    for (let k = 1; k <= steps; k++) {
      const p = (currentPos + k) % trackLen;
      if (isStartLockedAt(state, p, targetPlayer)) return null;
      path.push(p);
    }
    const dest = path[path.length - 1];
    if (ownStones.includes(dest)) return null;
    return { dest, path };
  }

  const nextWalked = walked + steps;
  if (nextWalked <= entryWalked) {
    const path = [];
    for (let k = 1; k <= steps; k++) {
      const p = (currentPos + k) % trackLen;
      if (isStartLockedAt(state, p, targetPlayer)) return null;
      path.push(p);
    }
    let dest = path[path.length - 1];
    if (state.playerCount === 2 && STAR_SHORTCUTS_2P[dest] !== undefined) {
      const jumped = STAR_SHORTCUTS_2P[dest];
      if (!ownStones.includes(jumped)) {
        dest = jumped;
        path.push(jumped);
      }
    }
    if (ownStones.includes(dest)) return null;
    return { dest, path };
  }

  // Turns into home lane
  const laneSlot = nextWalked - entryWalked;
  if (laneSlot < 1 || laneSlot > laneLen) return null;
  for (let s = 1; s <= laneSlot; s++) {
    if (ownStones.includes(99 + s)) return null;
  }
  const path = [];
  for (let k = 1; k <= steps; k++) {
    const w = walked + k;
    if (w <= entryWalked) {
      const p = (currentPos + k) % trackLen;
      if (isStartLockedAt(state, p, targetPlayer)) return null;
      path.push(p);
    } else {
      path.push(99 + (w - entryWalked));
    }
  }
  return { dest: 99 + laneSlot, path };
}

function findPathKills(state, movingOwner, path, killAllOnPath) {
  const active = getActivePlayers(state.playerCount);
  const kills = [];
  const checkPositions = killAllOnPath ? path : [path[path.length - 1]];
  for (const pos of checkPositions) {
    if (pos >= 100) continue;
    const occ = getOccupant(state.marbles, active, pos);
    if (occ && occ.player !== movingOwner) {
      kills.push(occ);
    }
  }
  return kills;
}

export function hasAnyEntryCard(state, turnPlayer) {
  return (state.hands[turnPlayer] || []).some((c) => Boolean(CARD_RULES[c.rank]?.enter));
}

export function getLegalMoves(state, turnPlayer, card) {
  if (!card || state.winner) return [];
  const rule = CARD_RULES[card.rank];
  if (!rule) return [];

  const active = getActivePlayers(state.playerCount);
  const owner = getControlledPlayer(state, turnPlayer);
  const myStones = state.marbles[owner];
  const hasStoneOut = myStones.some((p) => p >= 0);
  const moves = [];

  // Entry for A, 2, K
  if (rule.enter) {
    const startPos = getStartPos(state.playerCount, owner);
    const baseIdx = myStones.findIndex((p) => p === -1);
    if (baseIdx !== -1 && !myStones.includes(startPos)) {
      const occ = getOccupant(state.marbles, active, startPos);
      moves.push({
        type: 'enter',
        targetPlayer: owner,
        ballIdx: baseIdx,
        dest: startPos,
        kills: occ && occ.player !== owner ? [occ] : []
      });
    }
  }

  // Players with no stone on the board cannot play movement or opponent-action cards
  if (!hasStoneOut) {
    if (moves.length === 0) {
      moves.push({ type: hasAnyEntryCard(state, turnPlayer) ? 'burn' : 'burn_all' });
    }
    return moves;
  }

  // Forward / backward moves
  if (Array.isArray(rule.move)) {
    for (const steps of rule.move) {
      myStones.forEach((pos, ballIdx) => {
        const res = computeStoneMove(state, owner, pos, steps);
        if (!res) return;
        const kills = findPathKills(state, owner, res.path, Boolean(rule.killAll));
        moves.push({
          type: 'move',
          targetPlayer: owner,
          ballIdx,
          steps,
          dest: res.dest,
          path: res.path,
          kills
        });
      });
    }
  }

  // 5: Move ANY open stone (yours or opponent) 5 steps forward
  if (rule.moveAny) {
    for (const pl of active) {
      state.marbles[pl].forEach((pos, ballIdx) => {
        if (pos < 0 || pos >= 100) return;
        const res = computeStoneMove(state, pl, pos, rule.moveAny);
        if (!res) return;
        const kills = findPathKills(state, pl, res.path, false);
        moves.push({
          type: 'move',
          targetPlayer: pl,
          ballIdx,
          steps: rule.moveAny,
          dest: res.dest,
          path: res.path,
          kills
        });
      });
    }
  }

  // 7: Split 7 steps across 2 of your stones (or all 7 on 1)
  if (rule.split) {
    const movableIdx = myStones.map((p, i) => (p >= 0 && p < 103 ? i : -1)).filter((i) => i !== -1);
    for (const ballIdx of movableIdx) {
      const res = computeStoneMove(state, owner, myStones[ballIdx], rule.split);
      if (res) {
        moves.push({
          type: 'move',
          targetPlayer: owner,
          ballIdx,
          steps: rule.split,
          dest: res.dest,
          path: res.path,
          kills: findPathKills(state, owner, res.path, false)
        });
      }
    }
    if (movableIdx.length >= 2) {
      for (let a = 0; a < movableIdx.length; a++) {
        for (let b = 0; b < movableIdx.length; b++) {
          if (a === b) continue;
          const ballA = movableIdx[a];
          const ballB = movableIdx[b];
          for (let sA = 1; sA < rule.split; sA++) {
            const sB = rule.split - sA;
            const resA = computeStoneMove(state, owner, myStones[ballA], sA);
            const resB = computeStoneMove(state, owner, myStones[ballB], sB);
            if (!resA || !resB || resA.dest === resB.dest) continue;
            moves.push({
              type: 'split7',
              targetPlayer: owner,
              ballA,
              stepsA: sA,
              destA: resA.dest,
              pathA: resA.path,
              ballB,
              stepsB: sB,
              destB: resB.dest,
              pathB: resB.path,
              kills: [
                ...findPathKills(state, owner, resA.path, false),
                ...findPathKills(state, owner, resB.path, false)
              ]
            });
          }
        }
      }
    }
  }

  // J: Swap one of your outer-track stones with an opponent's outer-track stone
  if (rule.swap) {
    const opponents = getOpponents(state.playerCount, owner);
    myStones.forEach((myPos, myBallIdx) => {
      if (myPos < 0 || myPos >= 100) return;
      for (const opp of opponents) {
        state.marbles[opp].forEach((oppPos, oppBallIdx) => {
          if (oppPos < 0 || oppPos >= 100) return;
          moves.push({
            type: 'swap',
            targetPlayer: owner,
            myBallIdx,
            oppPlayer: opp,
            oppBallIdx
          });
        });
      }
    });
  }

  // 10: Optional opponent discard
  if (rule.discardOpp) {
    const opponents = getOpponents(state.playerCount, turnPlayer);
    for (const opp of opponents) {
      if (state.hands[opp].length > 0) {
        moves.push({ type: 'discard_opp', oppPlayer: opp });
      }
    }
  }

  if (moves.length === 0) {
    moves.push({ type: 'burn' });
  }

  return moves;
}

export function checkJackarooWinner(state) {
  if (state.playerCount === 2) {
    if (isPlayerAllHome(state, 'p1')) return 'p1';
    if (isPlayerAllHome(state, 'p2')) return 'p2';
    return null;
  }
  if (isPlayerAllHome(state, 'p1') && isPlayerAllHome(state, 'p3')) return 'team_1_3';
  if (isPlayerAllHome(state, 'p2') && isPlayerAllHome(state, 'p4')) return 'team_2_4';
  return null;
}

export function applyJackarooMove(state, turnPlayer, cardId, move, rng = Math.random) {
  const hand = state.hands[turnPlayer];
  const cardIdx = hand.findIndex((c) => c.id === cardId);
  if (cardIdx === -1) return { state, log: 'Card not in hand.' };

  const card = hand[cardIdx];
  const nextHands = {
    ...state.hands,
    [turnPlayer]: move.type === 'burn_all' ? [] : hand.filter((_, i) => i !== cardIdx)
  };
  const nextMarbles = {
    p1: [...state.marbles.p1],
    p2: [...state.marbles.p2],
    p3: [...state.marbles.p3],
    p4: [...state.marbles.p4]
  };
  const nextDiscard = move.type === 'burn_all' ? [...state.discardPile, ...hand] : [...state.discardPile, card];
  let log = '';
  const owner = move.targetPlayer || getControlledPlayer(state, turnPlayer);

  const applyKills = (kills = []) => {
    for (const k of kills) {
      nextMarbles[k.player][k.ballIdx] = -1;
    }
  };

  if (move.type === 'enter') {
    applyKills(move.kills);
    nextMarbles[owner][move.ballIdx] = move.dest;
    log = `${turnPlayer.toUpperCase()} played ${card.id} to bring out a new stone!`;
  } else if (move.type === 'move') {
    applyKills(move.kills);
    nextMarbles[owner][move.ballIdx] = move.dest;
    const laneMsg = move.dest >= 100 ? ' (Home Lane!)' : '';
    log = `${turnPlayer.toUpperCase()} played ${card.id} (${move.steps > 0 ? `+${move.steps}` : move.steps})${laneMsg}${move.kills?.length ? ` · Sent ${move.kills.length} home!` : ''}`;
  } else if (move.type === 'split7') {
    applyKills(move.kills);
    nextMarbles[owner][move.ballA] = move.destA;
    nextMarbles[owner][move.ballB] = move.destB;
    log = `${turnPlayer.toUpperCase()} split 7 (${move.stepsA} + ${move.stepsB})!`;
  } else if (move.type === 'swap') {
    const myPos = nextMarbles[owner][move.myBallIdx];
    const oppPos = nextMarbles[move.oppPlayer][move.oppBallIdx];
    nextMarbles[owner][move.myBallIdx] = oppPos;
    nextMarbles[move.oppPlayer][move.oppBallIdx] = myPos;
    log = `${turnPlayer.toUpperCase()} played ${card.id} to swap with ${move.oppPlayer.toUpperCase()}!`;
  } else if (move.type === 'discard_opp') {
    const oppHand = nextHands[move.oppPlayer];
    if (oppHand.length > 0) {
      const idxToRemove =
        typeof move.oppCardIdx === 'number' && move.oppCardIdx >= 0 && move.oppCardIdx < oppHand.length
          ? move.oppCardIdx
          : Math.floor(rng() * oppHand.length);
      const removed = oppHand[idxToRemove];
      nextHands[move.oppPlayer] = oppHand.filter((_, i) => i !== idxToRemove);
      nextDiscard.push(removed);
      log = `${turnPlayer.toUpperCase()} made ${move.oppPlayer.toUpperCase()} discard a card!`;
    } else {
      log = `${turnPlayer.toUpperCase()} played ${card.id}.`;
    }
  } else if (move.type === 'burn_all') {
    log = `${turnPlayer.toUpperCase()} had no entry card — discarded all ${hand.length} cards!`;
  } else {
    log = `${turnPlayer.toUpperCase()} discarded ${card.id}.`;
  }

  const active = getActivePlayers(state.playerCount);
  const nextTurn = active[(active.indexOf(turnPlayer) + 1) % active.length];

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

export function chooseJackarooBotMove(state, turnPlayer, difficulty = 'medium', rng = Math.random) {
  const hand = state.hands[turnPlayer] || [];
  if (hand.length === 0) return null;

  const allCandidates = [];
  for (const card of hand) {
    const moves = getLegalMoves(state, turnPlayer, card);
    for (const move of moves) {
      allCandidates.push({ card, move });
    }
  }

  const nonBurn = allCandidates.filter((c) => c.move.type !== 'burn');
  if (nonBurn.length === 0) return allCandidates[0] || null;

  if (difficulty === 'easy') {
    return nonBurn[Math.floor(rng() * nonBurn.length)];
  }

  const cfg = getBoardConfig(state.playerCount);
  const opponents = getOpponents(state.playerCount, turnPlayer);
  const oppPositions = opponents.flatMap((o) => state.marbles[o].filter((p) => p >= 0 && p < 100));

  let best = nonBurn[0];
  let bestScore = -Infinity;

  for (const cand of nonBurn) {
    const { move } = cand;
    let score = 0;

    if (move.type === 'enter') score += 45;
    if (move.type === 'move') {
      score += move.steps > 0 ? move.steps * 2 : -2;
      if (move.dest >= 100) score += 90;
      if (move.targetPlayer !== turnPlayer && move.targetPlayer !== getPartner(state.playerCount, turnPlayer)) {
        // 5 on opponent: prefer not advancing opponent into lane
        score = move.dest >= 100 ? -50 : 10;
      }
    }
    if (move.type === 'split7') {
      score += 20;
      if (move.destA >= 100) score += 80;
      if (move.destB >= 100) score += 80;
    }
    if (move.type === 'swap') score += 18;
    if (move.type === 'discard_opp') score += 14;
    if (move.kills?.length) score += move.kills.length * 60;

    if (difficulty === 'hard' && typeof move.dest === 'number' && move.dest < 100) {
      const inDanger = oppPositions.some((op) => {
        const dist = (move.dest - op + cfg.trackLen) % cfg.trackLen;
        return dist >= 1 && dist <= 13;
      });
      if (inDanger) score -= 35;
    }

    score += rng() * 2;
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  return best;
}
