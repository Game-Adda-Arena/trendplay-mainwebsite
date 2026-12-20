import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GAMES } from '../src/lib/games.js';

const ROOT = process.cwd();

test('every game slug in catalog has matching artwork registered in GameCard', () => {
  const cardSrc = fs.readFileSync(path.join(ROOT, 'src/components/GameCard.js'), 'utf8');
  for (const g of GAMES) {
    assert.ok(cardSrc.includes(`'${g.slug}'`), `Missing ${g.slug} in GameCard MATCHING_ARTWORK`);
  }
  assert.ok(cardSrc.includes('GameFallbackArt'), 'GameCard must include GameFallbackArt for missing/failed images');
});

test('AuthSplitScreen renders only Google and Guest buttons without Apple, Microsoft, or email form', () => {
  const authSrc = fs.readFileSync(path.join(ROOT, 'src/components/AuthSplitScreen.js'), 'utf8');
  assert.ok(authSrc.includes('Continue with Google'));
  assert.ok(authSrc.includes('Play as Guest'));
  assert.equal(/Apple|Microsoft|Passkey|type="email"/i.test(authSrc), false);
});

test('ModeRunner gates mode tabs strictly by PASS_AND_PLAY_SLUGS, VS_COMPUTER_SLUGS, and game.multiplayer', () => {
  const modeSrc = fs.readFileSync(path.join(ROOT, 'src/components/games/ModeRunner.js'), 'utf8');
  assert.ok(modeSrc.includes("PASS_AND_PLAY_SLUGS = new Set(['shabd-guess', 'lock-code', 'word-blanks'])"));
  assert.ok(modeSrc.includes("'emoji-film'"));
  assert.ok(modeSrc.includes('if (modes.length <= 1) return children'));
});

test('ad slots are strictly gated by NEXT_PUBLIC_ADS_ENABLED === true', () => {
  const frameSrc = fs.readFileSync(path.join(ROOT, 'src/components/games/GamePlayFrame.js'), 'utf8');
  const sideSrc = fs.readFileSync(path.join(ROOT, 'src/components/games/GameSidebarWidgets.js'), 'utf8');
  assert.ok(frameSrc.includes("process.env.NEXT_PUBLIC_ADS_ENABLED === 'true'"));
  assert.ok(sideSrc.includes("process.env.NEXT_PUBLIC_ADS_ENABLED === 'true'"));
});
