import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.js';
import { GAME_GUIDES } from '../src/lib/gameGuides.js';

test('every game has a structured 100+ word How to Play guide with steps and bullets', () => {
  for (const game of GAMES) {
    const guide = GAME_GUIDES[game.slug];
    assert.ok(guide, `Missing guide for ${game.slug}`);
    assert.ok(typeof guide.overview === 'string' && guide.overview.length > 20);
    assert.ok(Array.isArray(guide.steps) && guide.steps.length >= 3, `${game.slug} needs >=3 steps`);
    assert.ok(Array.isArray(guide.bullets) && guide.bullets.length >= 2, `${game.slug} needs >=2 bullets`);
    assert.ok(typeof guide.replay === 'string' && guide.replay.length > 15);
    const fullText = [guide.overview, ...guide.steps, ...guide.bullets, guide.replay].join(' ');
    const words = fullText.trim().split(/\s+/).length;
    assert.ok(words >= 100, `${game.slug} guide has ${words} words (expected >= 100)`);
  }
});
