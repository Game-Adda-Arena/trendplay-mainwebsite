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
