import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { resolveGameStatus, filterVisibleGames, getGameStatuses } from '../src/lib/gameStatus.js';

test('resolveGameStatus returns live by default and treats expired maintenance_until as live', () => {
  assert.equal(resolveGameStatus({}, 'ludo').status, 'live');
  const past = new Date(Date.now() - 60_000).toISOString();
  const expired = resolveGameStatus({ ludo: { slug: 'ludo', status: 'maintenance', message: 'Test', until: past } }, 'ludo');
  assert.equal(expired.status, 'live');

  const future = new Date(Date.now() + 3600_000).toISOString();
  const active = resolveGameStatus({ ludo: { slug: 'ludo', status: 'maintenance', message: 'Dice patch', until: future } }, 'ludo');
  assert.equal(active.status, 'maintenance');
  assert.equal(active.message, 'Dice patch');
});

test('filterVisibleGames removes hidden games but keeps maintenance games', () => {
  const games = [{ slug: 'ludo' }, { slug: 'chess' }, { slug: 'jackaroo' }];
  const statusMap = {
    ludo: { slug: 'ludo', status: 'maintenance' },
    chess: { slug: 'chess', status: 'hidden' }
  };
  const visible = filterVisibleGames(games, statusMap);
  assert.deepEqual(visible.map((g) => g.slug), ['ludo', 'jackaroo']);
});

test('getGameStatuses fails open when API throws or returns non-200', async () => {
  const prev = process.env.NEXT_PUBLIC_API_URL;
  process.env.NEXT_PUBLIC_API_URL = 'http://127.0.0.1:59999';
  const map1 = await getGameStatuses({ fetchImpl: async () => { throw new Error('ECONNREFUSED'); } });
  assert.deepEqual(map1, {});
  const map2 = await getGameStatuses({ fetchImpl: async () => ({ ok: false, status: 500 }) });
  assert.deepEqual(map2, {});
  if (prev === undefined) delete process.env.NEXT_PUBLIC_API_URL;
  else process.env.NEXT_PUBLIC_API_URL = prev;
});

test('GameCard and games/[slug]/page.js wire maintenance badge, hidden 404, and 503 banner', () => {
  const card = fs.readFileSync(path.join(process.cwd(), 'src/components/GameCard.js'), 'utf8');
  assert.match(card, /Under Maintenance/);
  assert.match(card, /Back soon/);
  assert.match(card, /statusInfo\.status === 'hidden'/);

  const page = fs.readFileSync(path.join(process.cwd(), 'src/app/games/[slug]/page.js'), 'utf8');
  assert.match(page, /GameMaintenancePanel/);
  assert.match(page, /statusInfo\.status === 'hidden'.*notFound\(\)/);

  const frame = fs.readFileSync(path.join(process.cwd(), 'src/components/games/GamePlayFrame.js'), 'utf8');
  assert.match(frame, /This game just went under maintenance/);
});
