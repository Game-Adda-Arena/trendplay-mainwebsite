import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GAMES } from '../src/lib/games.js';
import { GAME_GUIDES } from '../src/lib/gameGuides.js';

const movieGamesSrc = fs.readFileSync(
  path.resolve('src/components/games/MovieGames.js'),
  'utf8'
);

test('MovieGames groups credits into Cast, Director, Producer, Music tabs and hides empty tabs', () => {
  assert.match(movieGamesSrc, /key:\s*'cast',\s*label:\s*'Cast'/);
  assert.match(movieGamesSrc, /key:\s*'director',\s*label:\s*'Director'/);
  assert.match(movieGamesSrc, /key:\s*'producer',\s*label:\s*'Producer'/);
  assert.match(movieGamesSrc, /key:\s*'music',\s*label:\s*'Music'/);
  assert.match(movieGamesSrc, /\.filter\(\(t\) => t\.items\.length > 0\)/);
  assert.match(movieGamesSrc, /role="tablist"/);
});

test('MovieGames renders genres as non-clickable info badges only when present', () => {
  assert.match(movieGamesSrc, /Array\.isArray\(currentMovieInfo\.genres\) && currentMovieInfo\.genres\.length > 0/);
  assert.match(movieGamesSrc, /aria-label="Movie genres"/);
  assert.match(movieGamesSrc, /<span[\s\S]*?\{g\}[\s\S]*?<\/span>/);
});

test('Film Link help and guide reflect Cast, Director, Producer, Music, and non-clickable Genres', () => {
  const game = GAMES.find((g) => g.slug === 'film-link');
  assert.ok(game);
  assert.match(game.description, /Cast, Director, Producer, or Music/i);

  const guide = GAME_GUIDES['film-link'];
  assert.ok(guide);
  assert.match(guide.overview, /Cast, Director, Producer, and Music Director/i);
  assert.match(guide.bullets.join(' '), /Genres appear as info badges only/i);
});

test('Multiplayer page renders Film Link Cast/Director/Producer/Music tabs and non-clickable genre badges', () => {
  const mpSrc = fs.readFileSync(path.resolve('src/app/multiplayer/page.js'), 'utf8');
  assert.match(mpSrc, /aria-label="Multiplayer movie credits"/);
  assert.match(mpSrc, /key:\s*'producer',\s*label:\s*'Producer'/);
  assert.match(mpSrc, /key:\s*'music',\s*label:\s*'Music'/);
  assert.match(mpSrc, /flGenres\.length > 0/);
  assert.match(mpSrc, /aria-label="Movie genres"/);
});
