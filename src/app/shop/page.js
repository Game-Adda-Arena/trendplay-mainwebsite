'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  SHOP_ITEMS,
  applyBoardThemeToDom,
  buyOrEquipShopItem,
  claimDailyCoins,
  grantRewardedAdBonus,
  readEconomy
} from '@/lib/economy';
import { getIstDateString } from '@/lib/games';
import { getBrowserSupabase } from '@/lib/supabase';
import { apiFetch } from '@/lib/api';

const SHOP_TABS = [
  { id: 'marble', label: 'Marbles' },
  { id: 'board', label: 'Board Themes' },
  { id: 'hint', label: 'Hints' }
];

export default function ShopPage() {
  const [eco, setEco] = useState(null);
  const [activeTab, setActiveTab] = useState('marble');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [adsConfig, setAdsConfig] = useState({ rewardedAdsEnabled: false, adSlotId: '' });
  const [notice, setNotice] = useState('');
  const [sparkleId, setSparkleId] = useState(null);
  const envAdsEnabled = process.env.NEXT_PUBLIC_ADS_ENABLED === 'true';

  useEffect(() => {
    const current = readEconomy();
    setEco(current);
    applyBoardThemeToDom(current);

    const sync = () => setEco(readEconomy());
    window.addEventListener('trendplay:economy-updated', sync);

    const sb = getBrowserSupabase();
    if (sb) {
      sb.auth.getSession().then(({ data }) => {
        setIsLoggedIn(Boolean(data?.session?.user && !data.session.user.is_anonymous));
      });
    }

    apiFetch('/api/settings/public')
      .then((res) => {
        if (res) setAdsConfig({ rewardedAdsEnabled: Boolean(res.rewardedAdsEnabled), adSlotId: res.adSlotId || '' });
      })
      .catch(() => {});

    return () => window.removeEventListener('trendplay:economy-updated', sync);
  }, []);

  const today = getIstDateString();
  const coins = eco?.coins ?? 100;
  const canClaimDaily = eco ? eco.lastDailyClaimIst !== today || (isLoggedIn && !eco.welcomeBonusClaimed) : false;

  function handleDailyClaim() {
    const res = claimDailyCoins(isLoggedIn);
    if (!res.claimed) {
      setNotice('Today’s IST daily coins already claimed! Come back after 12:00 AM IST.');
      return;
    }
    const parts = [];
    if (res.added > 0) parts.push(`+${res.added} Daily Coins`);
    if (res.welcomeAdded > 0) parts.push(`+${res.welcomeAdded} Google Welcome Bonus`);
    setNotice(`Claimed ${parts.join(' & ')}!`);
  }

  function handleItemAction(itemId) {
    const res = buyOrEquipShopItem(itemId);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    setSparkleId(itemId);
    setTimeout(() => setSparkleId(null), 900);
    setNotice(res.action === 'bought_hint' ? 'Hint token added!' : 'Item equipped!');
  }

  function handleRewardedAd(type) {
    grantRewardedAdBonus(type);
    setNotice(type === 'hint' ? '+1 Free Hint token awarded!' : '+100 Free Coins awarded!');
  }

  const visibleItems = SHOP_ITEMS.filter((i) => i.category === activeTab);

  return (
    <section className="section">
      <div className="container">
        {/* Top Plaque Banner + Pinned Balance */}
        <div className="tp-shop-banner">
          <div className="tp-shop-plaque">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 2l2.2 5.8L20 10l-5.8 2.2L12 18l-2.2-5.8L4 10l5.8-2.2L12 2z" fill="#FDE047" />
            </svg>
            <h1 className="tp-shop-title">SHOP</h1>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" fill="#FF9F1C" />
            </svg>
          </div>

          <div className="tp-shop-balance">
            <div>
              <div className="muted" style={{ fontSize: '0.7rem', letterSpacing: '0.08em' }}>YOUR BALANCE</div>
              <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '1.45rem', fontWeight: 800, color: '#FDE047' }}>
                🪙 {coins}
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleDailyClaim} disabled={!canClaimDaily}>
              {canClaimDaily ? (isLoggedIn ? 'Claim +100 Daily' : 'Claim +50 Daily') : 'Claimed ✓'}
            </button>
          </div>
        </div>

        <p className="muted" style={{ margin: '0 0 18px', fontSize: '0.86rem', textAlign: 'center' }}>
          Coins are for fun and can&apos;t be cashed out. Win games (+25 🪙) or claim daily bonuses to unlock items!
        </p>

        {!isLoggedIn && (
          <div className="panel" style={{ marginBottom: 18, borderColor: 'rgba(0, 229, 255, 0.35)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong style={{ color: 'var(--cyan)' }}>Get +500 Welcome Bonus &amp; 100 Daily Coins!</strong>
              <div className="muted" style={{ fontSize: '0.84rem', marginTop: 2 }}>
                Sign in with Google to upgrade from 50 to 100 daily coins and keep your unlocks synced.
              </div>
            </div>
            <Link href="/profile" className="btn btn-secondary btn-sm">Continue with Google →</Link>
          </div>
        )}

        {(envAdsEnabled && adsConfig.rewardedAdsEnabled) && (
          <div className="panel" style={{ marginBottom: 18, borderColor: 'rgba(197, 243, 106, 0.4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong style={{ color: 'var(--lime)' }}>Rewarded Ad Bonus</strong>
              <div className="muted" style={{ fontSize: '0.84rem', marginTop: 2 }}>
                Watch a short sponsored video to earn free coins or a hint token.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => handleRewardedAd('coins')}>
                Watch Ad = +100 Free Coins
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleRewardedAd('hint')}>
                Watch Ad = 1 Free Hint
              </button>
            </div>
          </div>
        )}

        {notice && (
          <p style={{ color: '#4ADE80', fontWeight: 700, marginBottom: 14, textAlign: 'center' }}>
            {notice}
          </p>
        )}

        {/* Category Tabs */}
        <div className="pills" style={{ justifyContent: 'center', marginBottom: 20 }} role="tablist">
          {SHOP_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`pill${activeTab === t.id ? ' active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 4-Col Desktop / 2-Col Mobile Shelf Grid */}
        <div className="tp-shop-grid">
          {visibleItems.map((item) => {
            const isHint = activeTab === 'hint';
            const unlocked = !isHint && (eco?.unlockedItems || []).includes(item.id);
            const equipped = eco?.equippedBoard === item.id || eco?.equippedMarble === item.id;
            const hintCount = isHint ? eco?.hints?.[item.slug] || 0 : 0;
            const missingCoins = Math.max(0, item.price - coins);
            const canAfford = missingCoins === 0;
            const disabled = !unlocked && !canAfford;

            return (
              <div
                key={item.id}
                className={`tp-shop-card${equipped ? ' is-equipped' : ''}${sparkleId === item.id ? ' is-sparkle' : ''}`}
              >
                <div className="tp-shop-card-top">
                  {equipped && <span className="tp-shop-badge is-eq">Equipped ✓</span>}
                  {!equipped && unlocked && <span className="tp-shop-badge is-own">✓ Owned</span>}
                  {isHint && hintCount > 0 && <span className="tp-shop-badge is-own">Owned: {hintCount}</span>}
                </div>

                <div className="tp-shop-preview" aria-hidden="true">{item.preview}</div>
                <div className="tp-shop-item-name">{item.name}</div>
                <div className="tp-shop-price">🪙 {item.price}</div>

                <button
                  type="button"
                  disabled={disabled || equipped}
                  title={disabled ? `Need ${missingCoins} more coins` : undefined}
                  className={`btn btn-sm tp-shop-buy-btn${equipped ? ' btn-secondary' : unlocked ? ' btn-secondary' : ' btn-primary'}`}
                  onClick={() => handleItemAction(item.id)}
                >
                  {equipped
                    ? 'Equipped'
                    : unlocked
                    ? 'Equip'
                    : disabled
                    ? `Need ${missingCoins} more`
                    : 'Buy'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
