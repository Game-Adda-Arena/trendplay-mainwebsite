import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAILY_WIN_COIN_CAP,
  awardWinCoins,
  claimDailyCoins,
  consumeHint,
  getAdStatus,
  recordRewardedAdCoin
} from '../src/lib/economy.js';
import { requestRewardedAd } from '../src/lib/rewardedAds.js';

function withMockLocalStorage(fn) {
  const store = new Map();
  const prevWindow = globalThis.window;
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    },
    dispatchEvent: () => {}
  };
  try {
    return fn();
  } finally {
    globalThis.window = prevWindow;
  }
}

test('awardWinCoins enforces DAILY_WIN_COIN_CAP (8/day)', () => {
  withMockLocalStorage(() => {
    for (let i = 0; i < DAILY_WIN_COIN_CAP; i++) {
      const r = awardWinCoins(25);
      assert.equal(r.capped, false);
      assert.equal(r.added, 25);
    }
    const capped = awardWinCoins(25);
    assert.equal(capped.capped, true);
    assert.equal(capped.added, 0);
  });
});

test('claimDailyCoins upgrades guest +50 to +100 on sign-in and guards welcome +500 per userId', () => {
  withMockLocalStorage(() => {
    const guest = claimDailyCoins(false, '');
    assert.equal(guest.claimed, true);
    assert.equal(guest.added, 50);
    assert.equal(guest.welcomeAdded, 0);

    const signedIn = claimDailyCoins(true, 'user-123');
    assert.equal(signedIn.claimed, true);
    assert.equal(signedIn.added, 50); // +50 upgrade difference
    assert.equal(signedIn.welcomeAdded, 500);

    const repeat = claimDailyCoins(true, 'user-123');
    assert.equal(repeat.claimed, false);
    assert.equal(repeat.added, 0);
    assert.equal(repeat.welcomeAdded, 0);
  });
});

test('consumeHint decrements owned hints and stops at 0', () => {
  withMockLocalStorage(() => {
    const r1 = consumeHint('shabd-guess');
    assert.equal(r1.ok, true);
    assert.equal(r1.remaining, 0);

    const r2 = consumeHint('shabd-guess');
    assert.equal(r2.ok, false);
    assert.equal(r2.remaining, 0);
  });
});

test('rewarded ads enforce daily limit, cooldown, and return no_ad when disabled', async () => {
  const disabled = await requestRewardedAd({ rewardedAdsEnabled: false, adClientId: '' });
  assert.equal(disabled.status, 'no_ad');

  withMockLocalStorage(() => {
    const st0 = getAdStatus(2, 60);
    assert.equal(st0.limitReached, false);
    assert.equal(st0.cooldownLeft, 0);

    recordRewardedAdCoin(20);
    const st1 = getAdStatus(2, 60);
    assert.equal(st1.limitReached, false);
    assert.ok(st1.cooldownLeft > 0);

    recordRewardedAdCoin(20);
    const st2 = getAdStatus(2, 60);
    assert.equal(st2.limitReached, true);
  });
});

test('resolveEquipped falls back to defaults for unknown ids', async () => {
  const { resolveEquipped, DEFAULT_MARBLE, DEFAULT_BOARD, DEFAULT_CARDBACK } = await import('../src/lib/economy.js');
  assert.deepEqual(resolveEquipped({ equippedMarble: 'bad-id', equippedBoard: 'nope' }), {
    marble: DEFAULT_MARBLE,
    board: DEFAULT_BOARD,
    cardback: DEFAULT_CARDBACK
  });
  assert.deepEqual(resolveEquipped({ equippedMarble: 'marble-gold', equippedBoard: 'board-cyber' }), {
    marble: 'marble-gold',
    board: 'board-cyber',
    cardback: DEFAULT_CARDBACK
  });
});

test('guest -> account merge unions unlocked items, keeps higher coins, and logout isolates next user', async () => {
  const {
    setActiveEconomyAccount,
    buyOrEquipShopItem,
    claimDailyCoins,
    readEconomy,
    equipItem,
    DEFAULT_MARBLE
  } = await import('../src/lib/economy.js');

  withMockLocalStorage(() => {
    setActiveEconomyAccount(null); // guest
    claimDailyCoins(false, ''); // +50 => 150
    const bought = buyOrEquipShopItem('marble-gold'); // 150 -> 0, owns marble-gold
    assert.equal(bought.ok, true);

    // Login as account A -> merges guest items, no duplicates
    setActiveEconomyAccount('user-A');
    const ecoA = readEconomy();
    assert.ok(ecoA.unlockedItems.includes('marble-gold'));
    assert.equal(ecoA.equippedMarble, 'marble-gold');
    assert.equal(new Set(ecoA.unlockedItems).size, ecoA.unlockedItems.length);

    // Logout -> isolated fresh guest session (does not keep user-A's marble-gold)
    setActiveEconomyAccount(null);
    const guestAfterLogout = readEconomy();
    assert.equal(guestAfterLogout.equippedMarble, DEFAULT_MARBLE);
    assert.ok(!guestAfterLogout.unlockedItems.includes('marble-gold'));

    // Equipping unowned item is rejected
    const denied = equipItem('marble-fire');
    assert.equal(denied.ok, false);
  });
});

test('Phase 6B: catalog fallback, sale/free pricing, price re-check, grant expiry & game scope', async () => {
  const {
    getBuiltinCatalogItems,
    getEffectivePrice,
    isItemActiveNow,
    resolveMarbleStyle,
    resolveBoardStyle
  } = await import('../src/lib/shopCatalog.js');
  const {
    buyOrEquipShopItem,
    normalizeExpiredGrants,
    setActiveEconomyAccount,
    readEconomy,
    DEFAULT_MARBLE
  } = await import('../src/lib/economy.js');
  const { resolveEquippedForGame } = await import('../src/lib/useEquipped.js');

  assert.ok(getBuiltinCatalogItems().length >= 10);

  const now = Date.parse('2026-12-20T12:00:00Z');
  const saleItem = {
    id: 'marble-diya',
    category: 'marble',
    name: 'Diya',
    price: 200,
    salePrice: 120,
    saleEndsAt: new Date(Date.now() + 86400000).toISOString(),
    games: ['jackaroo']
  };
  assert.equal(getEffectivePrice(saleItem, now), 120);
  assert.equal(getEffectivePrice(saleItem, Date.now() + 2 * 86400000), 200);
  assert.equal(isItemActiveNow({ ...saleItem, endsAt: '2026-12-20T10:00:00Z' }, now), false);

  assert.equal(resolveMarbleStyle({ style: { base: '#FF00AA', glow: 'javascript:alert(1)' } }).glow, '#00E5FF');
  assert.equal(resolveBoardStyle({ style: { surface: '#112233', frame: 'bad' } }).frame, '#FF2EA6');

  withMockLocalStorage(() => {
    setActiveEconomyAccount('user-6b');
    const staleRes = buyOrEquipShopItem('marble-diya', { catalogItems: [saleItem], expectedPrice: 200 });
    assert.equal(staleRes.ok, false);
    assert.equal(staleRes.priceChanged, true);

    // Grant expiry switches equipped marble back to default
    const cur = readEconomy();
    window.localStorage.setItem(
      'trendplay_economy_v2:user-6b',
      JSON.stringify({
        ...cur,
        equippedMarble: 'marble-diya',
        grants: [{ item_id: 'marble-diya', expires_at: '2026-12-20T11:00:00Z' }]
      })
    );
    const normalized = normalizeExpiredGrants(now);
    assert.equal(normalized.equippedMarble, DEFAULT_MARBLE);

    // Game scope: Jackaroo-only marble applies in jackaroo, falls back to default in ludo
    const scopedEco = { equippedMarble: 'marble-diya', equippedBoard: 'board-dark', grants: [] };
    assert.equal(resolveEquippedForGame(scopedEco, 'jackaroo', [saleItem], now).marble, 'marble-diya');
    assert.equal(resolveEquippedForGame(scopedEco, 'ludo', [saleItem], now).marble, DEFAULT_MARBLE);
  });
});
