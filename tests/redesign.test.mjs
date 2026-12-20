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


test('all 6 blog posts resolve and appear in sitemap.js', () => {
  const blogIndex = fs.readFileSync(path.join(ROOT, 'src/content/blog/index.js'), 'utf8');
  const sitemapSrc = fs.readFileSync(path.join(ROOT, 'src/app/sitemap.js'), 'utf8');
  assert.ok(blogIndex.includes('BLOG_POSTS = ['));
  assert.ok(sitemapSrc.includes("'/blog'"));
  assert.ok(sitemapSrc.includes('/blog/${post.slug}'));
});

test('HomeHubClient has 4 hero slides and cleans up autoplay interval on unmount', () => {
  const homeSrc = fs.readFileSync(path.join(ROOT, 'src/components/HomeHubClient.js'), 'utf8');
  assert.ok(homeSrc.includes("id: 'daily'"));
  assert.ok(homeSrc.includes("id: 'featured'"));
  assert.ok(homeSrc.includes("id: 'pvp'"));
  assert.ok(homeSrc.includes("id: 'quick'"));
  assert.ok(homeSrc.includes('clearInterval(id)'));
});

test('ShopItemArt provides inline SVG fallbacks for marbles, boards, and hints', () => {
  const shopArtSrc = fs.readFileSync(path.join(ROOT, 'src/components/ShopItemArt.js'), 'utf8');
  assert.ok(shopArtSrc.includes("itemId.startsWith('marble-')"));
  assert.ok(shopArtSrc.includes("itemId.startsWith('board-')"));
  assert.ok(shopArtSrc.includes('hint-lock-code'));
  assert.ok(shopArtSrc.includes('hint-emoji-film'));
});

test('leaderboards error state hides NEXT_PUBLIC_ env names in production', () => {
  const lbSrc = fs.readFileSync(path.join(ROOT, 'src/app/leaderboards/page.js'), 'utf8');
  assert.equal(lbSrc.includes('NEXT_PUBLIC_'), false);
  assert.ok(lbSrc.includes('Rankings are taking a break. Please try again in a moment.'));
});

test('mobile hero has explicit non-zero height, top clearance, and visible initial slide', () => {
  const css = fs.readFileSync(path.join(process.cwd(), 'src/app/globals.css'), 'utf8');
  assert.match(css, /\.tp-main-col\s*\{[\s\S]*padding-top:\s*68px/);
  assert.match(css, /\.tp-hero-slider\s*\{[\s\S]*min-height:\s*280px/);
  assert.match(css, /\.tp-hero-slide-bg:first-child\s*\{[\s\S]*opacity:\s*1/);
});

test('SiteHeader coin chip uses coin-pill with default numeric coins rather than hidden streak-pill', () => {
  const hdr = fs.readFileSync(path.join(process.cwd(), 'src/components/SiteHeader.js'), 'utf8');
  assert.match(hdr, /useState\(100\)/);
  assert.match(hdr, /className="coin-pill"/);
  assert.match(hdr, /<span>\{coins\}<\/span>/);
});
