import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, CATEGORIES, getGameBySlug, getRelatedGames, getIstDateString } from '../src/lib/games.js';
import { readLocalProgress } from '../src/lib/storage.js';

test('catalog contains all 26 unique games across categories including trending', () => {
  assert.equal(GAMES.length, 26);
  const slugs = new Set(GAMES.map((g) => g.slug));
  assert.equal(slugs.size, 26);
  assert.ok(slugs.has('word-blanks'));
  assert.ok(slugs.has('dont-touch-color'));
  assert.ok(slugs.has('jackaroo'));
  assert.ok(slugs.has('undercover-imposter'));
  assert.ok(slugs.has('name-place-animal-thing'));
  assert.ok(slugs.has('bollywood-cricket-trivia'));
  assert.equal(GAMES.filter((g) => g.trending).length, 12);
  const validCategories = new Set(CATEGORIES.filter((c) => c.id !== 'all').map((c) => c.id));
  for (const g of GAMES) {
    assert.ok(validCategories.has(g.category), `Invalid category on ${g.slug}`);
    assert.ok(g.instructions.length >= 2, `Missing instructions on ${g.slug}`);
    assert.match(g.accent, /^#[0-9A-Fa-f]{6}$/);
  }
});

test('getGameBySlug and getRelatedGames work consistently', () => {
  const g = getGameBySlug('shabd-guess');
  assert.equal(g.title, 'Shabd Guess');
  assert.equal(getGameBySlug('non-existent'), null);
  const related = getRelatedGames('shabd-guess', 3);
  assert.equal(related.length, 3);
  assert.ok(!related.some((r) => r.slug === 'shabd-guess'));
});

test('getIstDateString formats Asia/Kolkata date correctly across UTC boundary', () => {
  const d = new Date('2026-12-18T18:45:00Z'); // 00:15 IST on Dec 19
  assert.equal(getIstDateString(d), '2026-12-19');
});

test('readLocalProgress degrades safely outside the browser', () => {
  const progress = readLocalProgress();
  assert.equal(progress.totalGames, 0);
  assert.equal(progress.displayName, 'Guest Player');
});
