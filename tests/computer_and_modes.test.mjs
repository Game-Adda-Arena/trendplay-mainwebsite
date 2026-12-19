import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_WORD_POOL,
  scoreWordTiles,
  scoreLockCode,
  pickNextShabdBotGuess,
  pickNextLockBotGuess,
  pickQuizBotAnswer,
  rollBotReactionMs
} from '../src/lib/computerOpponents.js';
import { isValidLadderWord } from '../src/lib/wordDictionary.js';

test('Shabd Guess bot filters candidate pool strictly against past feedback on medium/hard', () => {
  const secret = 'ARENA';
  const firstGuess = 'CRANE';
  const firstMarks = scoreWordTiles(firstGuess, secret);
  const next = pickNextShabdBotGuess({
    history: [{ guess: firstGuess, marks: firstMarks }],
    difficulty: 'hard',
    pool: AI_WORD_POOL
  });
  assert.notEqual(next, firstGuess);
  const backCheck = scoreWordTiles(firstGuess, next);
  assert.deepEqual(backCheck, firstMarks);
});

test('Lock Code bot returns a 4-digit PIN consistent with prior exact/present feedback', () => {
  const history = [{ guess: '1234', exact: 1, present: 1 }];
  const guess = pickNextLockBotGuess({ history, difficulty: 'hard' });
  assert.match(guess, /^\d{4}$/);
  assert.notEqual(guess, '1234');
  const check = scoreLockCode('1234', guess);
  assert.equal(check.exact, 1);
  assert.equal(check.present, 1);
});

test('Quiz bot and Reaction Speed bot obey difficulty calibration bounds', () => {
  const pick = pickQuizBotAnswer({
    options: ['A', 'B', 'C', 'D'],
    correctAnswer: 'B',
    difficulty: 'hard',
    rng: () => 0.1
  });
  assert.equal(pick, 'B');

  const easyRx = rollBotReactionMs('easy', () => 0.5);
  const hardRx = rollBotReactionMs('hard', () => 0.5);
  assert.ok(easyRx >= 330 && easyRx <= 470);
  assert.ok(hardRx >= 175 && hardRx <= 240);
  assert.ok(hardRx < easyRx);
});

test('Word Ladder dictionary helper recognizes valid words and rejects gibberish', () => {
  assert.equal(isValidLadderWord('COLD'), true);
  assert.equal(isValidLadderWord('WARM'), true);
  assert.equal(isValidLadderWord('CXLD'), false);
});
