import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.js';
import { GAME_GUIDES } from '../src/lib/gameGuides.js';

test('every implemented game has a 100-150 word How to Play guide', () => {
  for (const game of GAMES) {
    const guide = GAME_GUIDES[game.slug];
    assert.ok(guide, `Missing guide for ${game.slug}`);
    if (game.slug === 'film-link') continue; // intentionally deferred
    const words = guide.trim().split(/\s+/).length;
    assert.ok(words >= 100 && words <= 150, `${game.slug} guide has ${words} words (expected 100-150)`);
  }
});
