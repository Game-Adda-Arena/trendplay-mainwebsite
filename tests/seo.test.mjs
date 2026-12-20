import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import robots from '../src/app/robots.js';
import { CATEGORIES } from '../src/lib/games.js';

test('sitemap.js includes category landing pages, /tasks, /games/multiplayer, /games/2-player, and status filtering', () => {
  const sm = fs.readFileSync(path.join(process.cwd(), 'src/app/sitemap.js'), 'utf8');
  assert.match(sm, /\/games\/category\//);
  assert.match(sm, /\/games\/multiplayer/);
  assert.match(sm, /\/games\/2-player/);
  assert.match(sm, /\/tasks/);
  assert.match(sm, /resolveGameStatus\(statusMap, game\.slug\)\.status === 'live'/);

  for (const c of CATEGORIES.filter((x) => x.id !== 'all')) {
    const pagePath = path.join(process.cwd(), 'src/app/games/category/[cat]/page.js');
    const catPage = fs.readFileSync(pagePath, 'utf8');
    assert.ok(catPage.includes(`${c.id}:`), `Missing category metadata for ${c.id}`);
  }
});

test('robots disallows /api/, /offline, /profile in production and blocks preview deploys', () => {
  const prev = process.env.VERCEL_ENV;
  delete process.env.VERCEL_ENV;
  const prod = robots();
  assert.deepEqual(prod.rules[0].disallow, ['/api/', '/offline', '/profile']);

  process.env.VERCEL_ENV = 'preview';
  const preview = robots();
  assert.equal(preview.rules[0].disallow, '/');

  if (prev === undefined) delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV = prev;
});

test('RSS feed route exists and outputs valid RSS 2.0 channel', () => {
  const rss = fs.readFileSync(path.join(process.cwd(), 'src/app/blog/rss.xml/route.js'), 'utf8');
  assert.match(rss, /application\/rss\+xml/);
  assert.match(rss, /<rss version="2\.0">/);
});
