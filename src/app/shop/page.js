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
import ShopItemArt from '@/components/ShopItemArt';

const SHOP_TABS = [
  { id: 'marble', label: 'Marbles', disabled: false },
  { id: 'board', label: 'Board Themes', disabled: false },
  { id: 'hint', label: 'Hints', disabled: false },
  { id: 'avatars', label: 'Avatars (Coming soon)', disabled: true }
];

export default function ShopPage() {
  const [eco, setEco] = useState(null);
  const [activeTab, setActiveTab] = useState('marble');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [adsConfig, setAdsConfig] = useState({ rewardedAdsEnabled: false, adSlotId: '' });
  const [notice, setNotice] = useState('');
  const [sparkleId, setSparkleId] = useState(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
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
        {/* 6A. NEON ARCADE STOREFRONT HERO SCENE */}
        <div className="tp-store-hero">
          {!heroImgFailed && (
            <img
              src="/artwork/shop/shop-hero.jpg"
              alt="TRENDPLAY Shop storefront"
              width="1280"
              height="360"
              className="tp-store-hero-img"
              onError={() => setHeroImgFailed(true)}
            />
          )}

          {heroImgFailed && (
            <div className="tp-store-scene" aria-hidden="true">
              {/* Striped Awning SVG */}
              <svg className="tp-store-awning" viewBox="0 0 1200 68" preserveAspectRatio="none">
                {Array.from({ length: 24 }).map((_, i) => (
                  <path
                    key={i}
                    d={`M${i * 50},0 H${(i + 1) * 50} V48 Q${i * 50 + 25},68 ${i * 50},48 Z`}
                    fill={i % 2 === 0 ? '#FF2EA6' : '#00E5FF'}
                    fillOpacity="0.88"
                  />
                ))}
              </svg>

              {/* Hanging Lanterns */}
              <div className="tp-lantern is-left"><span /></div>
              <div className="tp-lantern is-right"><span /></div>

              {/* Side Signboards (hidden on mobile) */}
              <div className="tp-side-sign is-left" style={{ padding: '10px 16px', fontSize: '0.88rem' }}>🎁 Daily Deals</div>
              <div className="tp-side-sign is-right" style={{ padding: '10px 16px', fontSize: '0.88rem' }}>🪙 Play-money only</div>

              {/* Counter Display Cards ("Item of the day" + "New") */}
              <div style={{ position: 'absolute', left: 24, right: 24, bottom: 20, display: 'flex', justifyContent: 'space-between', gap: 12, pointerEvents: 'none' }}>
                <div style={{ background: 'rgba(13,10,24,0.85)', border: '1px solid rgba(255,46,166,0.45)', borderRadius: 12, padding: '8px 14px', backdropFilter: 'blur(8px)' }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#FF2EA6', letterSpacing: '0.06em' }}>ITEM OF THE DAY</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#FFF' }}>🟡 Royal Gold · 150 🪙</div>
                </div>
                <div style={{ background: 'rgba(13,10,24,0.85)', border: '1px solid rgba(0,229,255,0.45)', borderRadius: 12, padding: '8px 14px', backdropFilter: 'blur(8px)' }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#00E5FF', letterSpacing: '0.06em' }}>NEW ARRIVAL</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#FFF' }}>⚡ Cyber Neon Board · 200 🪙</div>
                </div>
              </div>

              {/* Wooden Counter */}
              <div className="tp-store-counter" />
            </div>
          )}

          <div className="tp-store-hero-scrim" aria-hidden="true" />

          {/* Top-right Pinned Coin Chip */}
          <div className="tp-store-coin-chip">
            <div>
              <div className="muted" style={{ fontSize: '0.68rem', letterSpacing: '0.08em' }}>BALANCE</div>
              <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '1.35rem', fontWeight: 800, color: '#FDE047' }}>
                🪙 {coins}
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleDailyClaim} disabled={!canClaimDaily}>
              {canClaimDaily ? (isLoggedIn ? 'Claim +100' : 'Claim +50') : 'Claimed ✓'}
            </button>
          </div>

          <div className="tp-store-neon-wrap">
            <h1 className="tp-store-neon-sign">TRENDPLAY SHOP</h1>
          </div>
        </div>

        <p className="muted" style={{ margin: '10px 0 18px', fontSize: '0.84rem', textAlign: 'center' }}>
          Coins are for fun and can&apos;t be cashed out. Win games (+25 🪙) or claim daily check-ins to unlock gear!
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

        {/* Hanging Shop Sign Category Tabs */}
        <div className="tp-shop-signs-bar" role="tablist" aria-label="Shop Categories">
          {SHOP_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              disabled={t.disabled}
              aria-selected={activeTab === t.id}
              className={`tp-shop-sign-tab${activeTab === t.id ? ' active' : ''}`}
              onClick={() => !t.disabled && setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 6B. WOODEN SHELF ITEM CARDS */}
        <div className="tp-shop-shelf-wrap">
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
                  {(equipped || unlocked || (isHint && hintCount > 0)) && (
                    <span className={`tp-shop-ribbon${equipped ? ' is-eq' : ' is-own'}`}>
                      {equipped ? 'Equipped ✓' : isHint ? `Owned: ${hintCount}` : '✓ Owned'}
                    </span>
                  )}

                  <div className="tp-shop-pedestal">
                    <ShopItemArt item={item} />
                  </div>

                  <div className="tp-shop-item-name">{item.name}</div>
                  <div className="tp-shop-price-pill">🪙 {item.price}</div>

                  <button
                    type="button"
                    disabled={disabled || equipped}
                    title={disabled ? `Need ${missingCoins} more coins` : undefined}
                    className={`btn btn-sm tp-shop-buy-btn${equipped || unlocked ? ' btn-secondary' : ' btn-primary'}`}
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
          <div className="tp-shop-shelf-plank" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
