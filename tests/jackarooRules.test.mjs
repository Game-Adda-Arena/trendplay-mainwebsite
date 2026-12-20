import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDeck52,
  createJackarooState,
  dealRoundIfEmpty,
  getLegalMoves,
  applyJackarooMove
} from '../src/lib/jackarooRules.js';

test('Jackaroo deck has 52 unique cards', () => {
  const deck = buildDeck52();
  assert.equal(deck.length, 52);
  const unique = new Set(deck.map((c) => c.id));
  assert.equal(unique.size, 52);
});

test('Jackaroo deals 4 cards per player and reshuffles discard pile when deck runs out', () => {
  let state = createJackarooState({ playerCount: 2 });
  assert.equal(state.hands.p1.length, 4);
  assert.equal(state.hands.p2.length, 4);
  assert.equal(state.deck.length, 44);

  // Empty hands and shrink deck to trigger reshuffle from discardPile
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

test('A, 2, and K allow entering a marble from base while 3 does not', () => {
  const state = createJackarooState({ playerCount: 2 });
  assert.ok(getLegalMoves(state, 'p1', { id: 'A♠', rank: 'A', suit: '♠' }).some((m) => m.type === 'enter'));
  assert.ok(getLegalMoves(state, 'p1', { id: '2♥', rank: '2', suit: '♥' }).some((m) => m.type === 'enter'));
  assert.ok(getLegalMoves(state, 'p1', { id: 'K♦', rank: 'K', suit: '♦' }).some((m) => m.type === 'enter'));
  assert.ok(!getLegalMoves(state, 'p1', { id: '3♣', rank: '3', suit: '♣' }).some((m) => m.type === 'enter'));
});

test('4 moves backwards by 4 steps', () => {
  const state = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [10, -1, -1, -1], p2: [-1, -1, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  const card = { id: '4♠', rank: '4', suit: '♠' };
  state.hands.p1 = [card];
  const moves = getLegalMoves(state, 'p1', card);
  const moveBack = moves.find((m) => m.type === 'move' && m.steps === -4);
  assert.ok(moveBack);
  assert.equal(moveBack.dest, 6);
});

test('5 can move any open marble including opponent marble', () => {
  const state = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [-1, -1, -1, -1], p2: [10, -1, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  const card = { id: '5♥', rank: '5', suit: '♥' };
  const moves = getLegalMoves(state, 'p1', card);
  assert.ok(moves.some((m) => m.type === 'move' && m.targetPlayer === 'p2' && m.dest === 15));
});

test('7 split totals exactly 7 across two open marbles', () => {
  const state = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [30, 35, -1, -1], p2: [-1, -1, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  const card = { id: '7♣', rank: '7', suit: '♣' };
  const moves = getLegalMoves(state, 'p1', card).filter((m) => m.type === 'split7');
  assert.ok(moves.length > 0);
  for (const m of moves) {
    assert.equal(m.stepsA + m.stepsB, 7);
  }
});

test('J swaps player marble with opponent marble', () => {
  const state = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [30, -1, -1, -1], p2: [12, -1, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  const card = { id: 'J♠', rank: 'J', suit: '♠' };
  state.hands.p1 = [card];
  const swap = getLegalMoves(state, 'p1', card).find((m) => m.type === 'swap');
  assert.ok(swap);
  const { state: next } = applyJackarooMove(state, 'p1', 'J♠', swap);
  assert.equal(next.marbles.p1[0], 12);
  assert.equal(next.marbles.p2[0], 30);
});

test('K moves 13 steps and kills all opponent marbles along the path', () => {
  const state = {
    ...createJackarooState({ playerCount: 2 }),
    marbles: { p1: [30, -1, -1, -1], p2: [33, 39, -1, -1], p3: [-1, -1, -1, -1], p4: [-1, -1, -1, -1] }
  };
  const card = { id: 'K♠', rank: 'K', suit: '♠' };
  state.hands.p1 = [card];
  const move13 = getLegalMoves(state, 'p1', card).find((m) => m.type === 'move' && m.steps === 13);
  assert.ok(move13);
  assert.equal(move13.kills.length, 2);
  const { state: next } = applyJackarooMove(state, 'p1', 'K♠', move13);
  assert.equal(next.marbles.p2[0], -1);
  assert.equal(next.marbles.p2[1], -1);
});

test('Q forces opponent to discard 1 card', () => {
  const state = createJackarooState({ playerCount: 2 });
  const qCard = { id: 'Q♦', rank: 'Q', suit: '♦' };
  state.hands.p1 = [qCard, { id: '3♠', rank: '3', suit: '♠' }];
  const oppBefore = state.hands.p2.length;
  const move = getLegalMoves(state, 'p1', qCard).find((m) => m.type === 'discard_opp');
  assert.ok(move);
  const { state: next } = applyJackarooMove(state, 'p1', 'Q♦', move);
  assert.equal(next.hands.p2.length, oppBefore - 1);
});
