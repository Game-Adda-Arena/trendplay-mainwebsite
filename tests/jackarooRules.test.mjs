import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARDS,
  getEntryIndex,
  buildDeck52,
  createJackarooState,
  dealRoundIfEmpty,
  getLegalMoves,
  applyJackarooMove,
  chooseJackarooBotMove
} from '../src/lib/jackarooRules.js';

test('Jackaroo board configs have 56 (2P) and 76 (4P) holes with middle-tip entry', () => {
  assert.equal(BOARDS[2].trackLen, 56);
  assert.deepEqual(BOARDS[2].starts, { p1: 0, p2: 28 });
  assert.equal(getEntryIndex(2, 'p1'), 54);
  assert.equal(getEntryIndex(2, 'p2'), 26);

  assert.equal(BOARDS[4].trackLen, 76);
  assert.deepEqual(BOARDS[4].starts, { p1: 0, p2: 19, p3: 38, p4: 57 });
  assert.equal(getEntryIndex(4, 'p1'), 74);
});

test('Jackaroo deck has 52 unique cards and reshuffles discard pile when deck runs out', () => {
  const deck = buildDeck52();
  assert.equal(deck.length, 52);
  assert.equal(new Set(deck.map((c) => c.id)).size, 52);

  let state = createJackarooState({ playerCount: 2 });
  assert.equal(state.hands.p1.length, 4);
  assert.equal(state.hands.p2.length, 4);

  state = {
    ...state,
    hands: { p1: [], p2: [], p3: [], p4: [] },
    deck: [state.deck[0], state.deck[1]],
    discardPile: state.deck.slice(2, 16)
  };
  const next = dealRoundIfEmpty(state);
  assert.equal(next.hands.p1.length, 4);
  assert.equal(next.hands.p2.length, 4);
  assert.equal(next.reshuffleCount, 1);
});

test('A, 2, and K allow entering a stone from nest while 3 does not', () => {
  const state = createJackarooState({ playerCount: 2 });
  assert.ok(getLegalMoves(state, 'p1', { id: 'A♠', rank: 'A', suit: '♠' }).some((m) => m.type === 'enter'));
  assert.ok(getLegalMoves(state, 'p1', { id: '2♥', rank: '2', suit: '♥' }).some((m) => m.type === 'enter'));
  assert.ok(getLegalMoves(state, 'p1', { id: 'K♦', rank: 'K', suit: '♦' }).some((m) => m.type === 'enter'));
  assert.ok(!getLegalMoves(state, 'p1', { id: '3♣', rank: '3', suit: '♣' }).some((m) => m.type === 'enter'));
});

test('Home lane requires exact steps, blocks overshoot, and blocks jumping own stone in lane', () => {
  const state = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [54, 101, -1, -1], p2: [-1, -1, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  // At entry 54 (walked=54), 1 step -> slot 1 (100) is legal; 2 steps -> slot 2 (101) blocked by own stone
  const m1 = getLegalMoves(state, 'p1', { id: 'A♠', rank: 'A', suit: '♠' }).find((m) => m.type === 'move' && m.ballIdx === 0 && m.steps === 1);
  assert.equal(m1?.dest, 100);
  const m2 = getLegalMoves(state, 'p1', { id: '2♠', rank: '2', suit: '♠' }).find((m) => m.type === 'move' && m.ballIdx === 0);
  assert.equal(m2, undefined);
  // 3 steps would jump over slot 2 (101) -> blocked
  const m3 = getLegalMoves(state, 'p1', { id: '3♠', rank: '3', suit: '♠' }).find((m) => m.type === 'move' && m.ballIdx === 0);
  assert.equal(m3, undefined);
  // 6 steps overshoots lane -> blocked
  const m6 = getLegalMoves(state, 'p1', { id: '6♠', rank: '6', suit: '♠' }).find((m) => m.type === 'move' && m.ballIdx === 0);
  assert.equal(m6, undefined);
});

test('4 moves backwards on outer track and wraps past start', () => {
  const state = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [1, -1, -1, -1], p2: [-1, -1, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  const moves = getLegalMoves(state, 'p1', { id: '4♠', rank: '4', suit: '♠' });
  const back = moves.find((m) => m.type === 'move' && m.steps === -4);
  assert.equal(back?.dest, 53);
});

test('5 moves any open stone including opponent stone', () => {
  const state = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [2, -1, -1, -1], p2: [10, -1, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  const moves = getLegalMoves(state, 'p1', { id: '5♥', rank: '5', suit: '♥' });
  assert.ok(moves.some((m) => m.type === 'move' && m.targetPlayer === 'p2' && m.dest === 15));
});

test('7 split totals exactly 7 across two stones', () => {
  const state = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [0, 10, -1, -1], p2: [-1, -1, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  const splits = getLegalMoves(state, 'p1', { id: '7♣', rank: '7', suit: '♣' }).filter((m) => m.type === 'split7');
  assert.ok(splits.length > 0);
  for (const m of splits) assert.equal(m.stepsA + m.stepsB, 7);
});

test('J swaps stone with opponent, Q discards opponent card, K kills along path, 10 discards chosen opponent card', () => {
  const state = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [1, -1, -1, -1], p2: [3, 9, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  // Q = opponent discard
  const qMoves = getLegalMoves(state, 'p1', { id: 'Q♦', rank: 'Q', suit: '♦' });
  assert.ok(qMoves.some((m) => m.type === 'discard_opp'));

  // K kills all opponent stones on path (when p1 is NOT locked on start, move p1 from 1 -> 14)
  const kState = {
    ...state,
    marbles: { p1: [1, -1, -1, -1], p2: [3, 9, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  kState.hands.p1 = [{ id: 'K♠', rank: 'K', suit: '♠' }];
  const k13 = getLegalMoves(kState, 'p1', kState.hands.p1[0]).find((m) => m.type === 'move' && m.steps === 13);
  assert.equal(k13?.kills.length, 2);
  const afterK = applyJackarooMove(kState, 'p1', 'K♠', k13).state;
  assert.equal(afterK.marbles.p2[0], -1);
  assert.equal(afterK.marbles.p2[1], -1);

  // J swaps
  const s2 = { ...state, hands: { ...state.hands, p1: [{ id: 'J♠', rank: 'J', suit: '♠' }] } };
  const swap = getLegalMoves(s2, 'p1', s2.hands.p1[0]).find((m) => m.type === 'swap');
  const afterJ = applyJackarooMove(s2, 'p1', 'J♠', swap).state;
  assert.equal(afterJ.marbles.p1[0], 3);
  assert.equal(afterJ.marbles.p2[0], 1);

  // 10 discards specific chosen card index
  const s3 = { ...state, hands: { ...state.hands, p1: [{ id: '10♣', rank: '10', suit: '♣' }] } };
  const targetCardId = s3.hands.p2[1].id;
  const after10 = applyJackarooMove(s3, 'p1', '10♣', { type: 'discard_opp', oppPlayer: 'p2', oppCardIdx: 1 }).state;
  assert.equal(after10.hands.p2.length, 3);
  assert.ok(!after10.hands.p2.some((c) => c.id === targetCardId));
});

test('Locked start hole blocks passing, and connected star (47 -> 5) jumps across', () => {
  const state = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [0, -1, -1, -1], p2: [45, -1, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  // p2 at 45 moving 2 lands on star 47 and jumps to connected 5th-hole star 5!
  const m2 = getLegalMoves(state, 'p2', { id: '2♠', rank: '2', suit: '♠' }).find((m) => m.type === 'move');
  assert.equal(m2?.dest, 5);
  // p2 at 55 would be blocked by p1's locked start 0
  const blockedState = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [0, -1, -1, -1], p2: [55, -1, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  const mBlocked = getLegalMoves(blockedState, 'p2', { id: '3♠', rank: '3', suit: '♠' }).find((m) => m.type === 'move');
  assert.equal(mBlocked, undefined);
});

test('4P finished player controls partner stones and team wins when both partners finish', () => {
  const state = {
    ...createJackarooState({ playerCount: 4 }),
    marbles: {
      p1: [100, 101, 102, 103],
      p2: [-1, -1, -1, -1],
      p3: [53, 101, 102, 103], // p3 entry is 36 -> wait: p3 start=38, entry=36!
      p4: [-1, -1, -1, -1]
    }
  };
  state.marbles.p3 = [36, 101, 102, 103];
  state.hands.p1 = [{ id: 'A♠', rank: 'A', suit: '♠' }];
  const m1 = getLegalMoves(state, 'p1', state.hands.p1[0]).find((m) => m.type === 'move' && m.steps === 1);
  assert.equal(m1?.targetPlayer, 'p3');
  assert.equal(m1?.dest, 100);
  const { state: next } = applyJackarooMove(state, 'p1', 'A♠', m1);
  assert.equal(next.winner, 'team_1_3');
});

test('chooseJackarooBotMove returns legal move and no-legal-move falls back to burn', () => {
  const state = createJackarooState({ playerCount: 2, difficulty: 'hard' });
  state.hands.p2 = [{ id: '3♠', rank: '3', suit: '♠' }];
  const botPick = chooseJackarooBotMove(state, 'p2', 'hard');
  assert.equal(botPick?.move.type, 'burn_all');
});

test('confirmed Q (discard only) and 4 (no Home Lane backward) rules hold', () => {
  const state = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [1, -1, -1, -1], p2: [-1, -1, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  const qMoves = getLegalMoves(state, 'p1', { id: 'Q♦', rank: 'Q', suit: '♦' });
  assert.ok(qMoves.some((m) => m.type === 'discard_opp'));
  assert.ok(!qMoves.some((m) => m.type === 'move'));

  const emptyOppHand = { ...state, hands: { ...state.hands, p2: [] } };
  const qEmpty = getLegalMoves(emptyOppHand, 'p1', { id: 'Q♦', rank: 'Q', suit: '♦' });
  assert.equal(qEmpty.length, 1);
  assert.equal(qEmpty[0].type, 'burn');

  // Player with NO stone out cannot use 5 or Q, and burns all cards if no A/2/K
  const noStoneState = createJackarooState({ playerCount: 2 });
  noStoneState.hands.p1 = [
    { id: '5♥', rank: '5', suit: '♥' },
    { id: 'Q♦', rank: 'Q', suit: '♦' },
    { id: '9♠', rank: '9', suit: '♠' },
    { id: '4♣', rank: '4', suit: '♣' }
  ];
  noStoneState.marbles.p2 = [10, -1, -1, -1];
  const m5 = getLegalMoves(noStoneState, 'p1', noStoneState.hands.p1[0]);
  assert.equal(m5.length, 1);
  assert.equal(m5[0].type, 'burn_all');
  const afterBurnAll = applyJackarooMove(noStoneState, 'p1', '5♥', m5[0]).state;
  assert.equal(afterBurnAll.hands.p1.length, 0);
  assert.equal(afterBurnAll.discardPile.length, 4);

  const laneState = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [101, -1, -1, -1], p2: [-1, -1, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  const fourLane = getLegalMoves(laneState, 'p1', { id: '4♥', rank: '4', suit: '♥' });
  assert.equal(fourLane.length, 1);
  assert.equal(fourLane[0].type, 'burn');
});

test('all 52 Jackaroo card art files and default card back exist on disk', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { cardImageSrc, cardBackSrc } = await import('../src/lib/jackarooCardArt.js');

  const deck = buildDeck52();
  for (const card of deck) {
    const src = cardImageSrc(card);
    assert.ok(src, `missing src for ${card.id}`);
    const full = path.resolve('public', src.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(full), `missing file ${full}`);
  }

  const back = cardBackSrc();
  assert.equal(back, '/artwork/games/jackaroo/jk-back-neon.webp');
  assert.ok(fs.existsSync(path.resolve('public', back.replace(/^\/+/, ''))));
});
