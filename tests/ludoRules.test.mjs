import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createLudoState,
  legalMoves,
  registerRoll,
  applyMove,
  START_OFFSET
} from '../src/lib/ludoRules.js';

test('tokens can leave base only on rolling a 6', () => {
  const s = createLudoState(2);
  assert.deepEqual(legalMoves(s, 5), []);
  assert.deepEqual(legalMoves(s, 6), [0, 1, 2, 3]);
  const res = applyMove(s, 0, 6);
  assert.equal(res.valid, true);
  assert.equal(res.state.tokens.red[0], 0);
  assert.equal(res.bonusRoll, true);
});

test('single opponent token on non-safe square is captured and grants bonus roll', () => {
  const s = createLudoState(2);
  s.tokens.red[0] = 2; // global 2 (unsafe)
  s.tokens.yellow[0] = (2 - START_OFFSET.yellow + 52) % 52; // global 2
  s.tokens.red[0] = 0;
  const res = applyMove(s, 0, 2); // lands on global 2
  assert.equal(res.captured, true);
  assert.equal(res.bonusRoll, true);
  assert.equal(res.state.tokens.yellow[0], -1);
});

test('tokens on safe squares or stacked opponent tokens (2+) cannot be captured', () => {
  const s = createLudoState(2);
  // Safe star square at global 8
  s.tokens.red[0] = 6;
  s.tokens.yellow[0] = (8 - START_OFFSET.yellow + 52) % 52;
  const safeRes = applyMove(s, 0, 2);
  assert.equal(safeRes.captured, false);
  assert.notEqual(safeRes.state.tokens.yellow[0], -1);

  // Stack of 2 yellow tokens on unsafe global 3
  const s2 = createLudoState(2);
  s2.tokens.red[0] = 1;
  const yPos = (3 - START_OFFSET.yellow + 52) % 52;
  s2.tokens.yellow[0] = yPos;
  s2.tokens.yellow[1] = yPos;
  const stackRes = applyMove(s2, 0, 2);
  assert.equal(stackRes.captured, false);
  assert.equal(stackRes.state.tokens.yellow[0], yPos);
  assert.equal(stackRes.state.tokens.yellow[1], yPos);
});

test('exact finish at 57 and overshoot blocked', () => {
  const s = createLudoState(2);
  s.tokens.red[0] = 54;
  assert.deepEqual(legalMoves(s, 5), []); // 54 + 5 = 59 > 57 blocked
  assert.deepEqual(legalMoves(s, 3), [0]); // 54 + 3 = 57 exact
  const res = applyMove(s, 0, 3);
  assert.equal(res.reachedHome, true);
  assert.equal(res.state.tokens.red[0], 57);
});

test('three consecutive 6s cancel turn', () => {
  let s = createLudoState(2);
  const r1 = registerRoll(s, 6);
  assert.equal(r1.cancelled, false);
  const r2 = registerRoll(r1.state, 6);
  assert.equal(r2.cancelled, false);
  const r3 = registerRoll(r2.state, 6);
  assert.equal(r3.cancelled, true);
  assert.equal(r3.state.turn, 'yellow');
  assert.equal(r3.state.consecutiveSixes, 0);
});
