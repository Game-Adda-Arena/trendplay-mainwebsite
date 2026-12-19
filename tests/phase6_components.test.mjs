import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AI_WORD_POOL, getBotIntervalMs } from '../src/lib/computerOpponents.js';
import { SHABD_MAX_ATTEMPTS, SHABD_WORD_LIST, isValidFiveLetterWord } from '../src/lib/fiveLetterDictionary.js';

test('Phase 6: Shabd Guess dictionary and bot pool have >= 500 words and 5 max attempts', () => {
  assert.equal(SHABD_MAX_ATTEMPTS, 5);
  assert.ok(SHABD_WORD_LIST.length >= 500);
  assert.ok(AI_WORD_POOL.length >= 500);
  assert.equal(isValidFiveLetterWord('SHABD'), true);
  assert.equal(isValidFiveLetterWord('ZZZZZ'), false);
  assert.ok(getBotIntervalMs('hard') < getBotIntervalMs('medium'));
  assert.ok(getBotIntervalMs('medium') < getBotIntervalMs('easy'));
  assert.ok(getBotIntervalMs('easy') <= 5000);
});

test('Phase 6: Game components contain required Phase 1-5 fixes', () => {
  const wordSrc = fs.readFileSync('src/components/games/WordGames.js', 'utf8');
  assert.equal((wordSrc.match(/window\.addEventListener\('keydown'/g) || []).length, 1);

  const movieSrc = fs.readFileSync('src/components/games/MovieGames.js', 'utf8');
  assert.equal(movieSrc.includes("submitLiveDailyAttempt('dialogue-guess', choice.trim ? choice : choice") || movieSrc.includes("submitLiveDailyAttempt('dialogue-guess', choice, sessionId, { guestAttemptsUsed: tries })"), true);
  assert.equal(movieSrc.includes("submitLiveDailyAttempt('song-guess', choice, sessionId, { guestAttemptsUsed: tries })"), true);
  assert.equal((movieSrc.match(/const \[tries, setTries\] = useState\(0\);/g) || []).length >= 3, true);

  const worldSrc = fs.readFileSync('src/components/games/WorldGames.js', 'utf8');
  assert.equal(worldSrc.includes('guestAttemptsUsed: tries'), true);
  assert.equal(worldSrc.includes('guestAttemptsUsed: 0'), false);

  const quickSrc = fs.readFileSync('src/components/games/QuickGames.js', 'utf8');
  assert.equal(quickSrc.includes('if (finished) return;'), true);
  assert.equal(quickSrc.includes('disabled={Boolean(finished)}'), true);
});
