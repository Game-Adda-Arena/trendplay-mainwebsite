import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARD_RULES,
  createJackarooState,
  getLegalMoves,
  applyJackarooMove,
  chooseJackarooBotMove
} from '../src/lib/jackarooRules.js';

test('Card 2 can bring a stone out from nest AND move an open stone 2 steps', () => {
  const state = createJackarooState({ playerCount: 2, rng: () => 0.1 });
  const twoCard = { id: '2♠', rank: '2', suit: '♠' };
  state.hands.p1 = [twoCard];
  state.marbles.p1 = [4, -1, -1, -1];

  const moves = getLegalMoves(state, 'p1', twoCard);
  const enterMove = moves.find((m) => m.type === 'enter');
  const move2 = moves.find((m) => m.type === 'move' && m.steps === 2);

  assert.ok(enterMove, '2 should offer an enter move when a stone is in nest');
  assert.ok(move2, '2 should offer a 2-step forward move when a stone is on track');
  assert.equal(move2.dest, 6);

  const afterEnter = applyJackarooMove(state, 'p1', twoCard.id, enterMove);
  assert.equal(afterEnter.state.marbles.p1[1], 0);
});

test('Queen (Q) has no 12-step move and discards 1 random card from chosen opponent', () => {
  assert.equal(CARD_RULES.Q.move, undefined, 'Q must not have a 12-step move');
  assert.equal(CARD_RULES.Q.discardOpp, true);

  const state = createJackarooState({ playerCount: 2, rng: () => 0.2 });
  const qCard = { id: 'Q♥', rank: 'Q', suit: '♥' };
  state.hands.p1 = [qCard];
  state.hands.p2 = [
    { id: '3♠', rank: '3', suit: '♠' },
    { id: '8♦', rank: '8', suit: '♦' }
  ];
  state.marbles.p1 = [5, -1, -1, -1];

  const moves = getLegalMoves(state, 'p1', qCard);
  assert.equal(moves.some((m) => m.type === 'move'), false, 'Q must never produce a movement option');
  assert.equal(moves.length, 1);
  assert.deepEqual(moves[0], { type: 'discard_opp', oppPlayer: 'p2' });

  // Deterministic rng picks index 1 (8♦) randomly without revealing hand
  const { state: next } = applyJackarooMove(state, 'p1', qCard.id, moves[0], () => 0.75);
  assert.equal(next.hands.p2.length, 1);
  assert.equal(next.hands.p2[0].id, '3♠');
  assert.ok(next.discardPile.some((c) => c.id === '8♦'));
});

test('Queen (Q) cannot choose an opponent with 0 cards (2P and 4P)', () => {
  const state4 = createJackarooState({ playerCount: 4, rng: () => 0.2 });
  const qCard = { id: 'Q♣', rank: 'Q', suit: '♣' };
  state4.hands.p1 = [qCard];
  state4.hands.p2 = []; // empty hand -> cannot be chosen
  state4.hands.p3 = [{ id: '4♠', rank: '4', suit: '♠' }]; // partner -> not opponent
  state4.hands.p4 = [{ id: '9♥', rank: '9', suit: '♥' }]; // valid opponent
  state4.marbles.p1 = [5, -1, -1, -1];

  const moves = getLegalMoves(state4, 'p1', qCard);
  assert.equal(moves.length, 1);
  assert.equal(moves[0].type, 'discard_opp');
  assert.equal(moves[0].oppPlayer, 'p4', 'Only opponent with cards (p4) can be chosen');

  // If all opponents have 0 cards, Q falls back to burn (no opponent selectable)
  state4.hands.p4 = [];
  const noOppMoves = getLegalMoves(state4, 'p1', qCard);
  assert.equal(noOppMoves.length, 1);
  assert.equal(noOppMoves[0].type, 'burn');
});

test('Timeout/bot auto-play (chooseJackarooBotMove) picks a valid opponent with cards for Q', () => {
  const state4 = createJackarooState({ playerCount: 4, rng: () => 0.2 });
  const qCard = { id: 'Q♦', rank: 'Q', suit: '♦' };
  state4.hands.p1 = [qCard];
  state4.hands.p2 = []; // 0 cards -> invalid target
  state4.hands.p3 = [{ id: '6♠', rank: '6', suit: '♠' }]; // partner -> invalid target
  state4.hands.p4 = [{ id: '9♣', rank: '9', suit: '♣' }]; // valid opponent
  state4.marbles.p1 = [8, -1, -1, -1];

  for (const diff of ['easy', 'medium', 'hard']) {
    const pick = chooseJackarooBotMove(state4, 'p1', diff, () => 0.5);
    assert.ok(pick, `${diff} bot should pick a move`);
    assert.equal(pick.card.rank, 'Q');
    assert.equal(pick.move.type, 'discard_opp');
    assert.equal(pick.move.oppPlayer, 'p4');
  }
});
