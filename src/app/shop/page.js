'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import {
  SHOP_ITEMS,
  applyBoardThemeToDom,
  buyOrEquipShopItem,
  claimDailyCoins,
  getAdStatus,
  readEconomy,
  recordRewardedAdCoin
} from '@/lib/economy';
import { getIstDateString } from '@/lib/games';
import { getBrowserSupabase } from '@/lib/supabase';
import { apiFetch } from '@/lib/api';
import { requestRewardedAd } from '@/lib/rewardedAds';
import ShopItemArt from '@/components/ShopItemArt';
import DailyCountdown from '@/components/DailyCountdown';
import Icon from '@/components/Icon';

const SHOP_TABS = [
  { id: 'recommended', label: 'Recommended', disabled: false },
  { id: 'marble', label: 'Marbles', disabled: false },
  { id: 'board', label: 'Board Themes', disabled: false },
  { id: 'hint', label: 'Hints', disabled: false },
  { id: 'avatars', label: 'Avatars (Coming soon)', disabled: true }
];

const ENTERED_KEY = 'trendplay_shop_entered_v1';

export default function ShopPage() {
  const [eco, setEco] = useState(null);
  const [activeTab, setActiveTab] = useState('recommended');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userId, setUserId] = useState('');
  const [adsConfig, setAdsConfig] = useState({
    rewardedAdsEnabled: false,
    adClientId: '',
    adSlotId: '',
    rewardCoins: 20,
    dailyLimit: 5,
    cooldownSec: 60
  });
  const [entered, setEntered] = useState(false);
  const [doorOpening, setDoorOpening] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [toast, setToast] = useState(null); // { msg, type: 'ok'|'err' }
  const [confirmItem, setConfirmItem] = useState(null);
  const [getCoinsModal, setGetCoinsModal] = useState(null); // { needed: number }
  const [adBusy, setAdBusy] = useState(false);
  const [adMsg, setAdMsg] = useState('');
  const shelfRef = useRef(null);

  const showToast = (msg, type = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(ENTERED_KEY) === '1') setEntered(true);
    } catch {
      // ignore storage issues
    }

    const current = readEconomy();
    setEco(current);
    applyBoardThemeToDom(current);

    const sync = () => setEco(readEconomy());
    window.addEventListener('trendplay:economy-updated', sync);

    const sb = getBrowserSupabase();
    if (sb) {
      sb.auth.getSession().then(({ data }) => {
        const u = data?.session?.user;
        if (u && !u.is_anonymous) {
          setIsLoggedIn(true);
          setUserId(u.id || '');
        }
      });
    }

    apiFetch('/api/settings/public')
      .then((res) => {
        if (res) {
          setAdsConfig({
            rewardedAdsEnabled: Boolean(res.rewardedAdsEnabled),
            adClientId: res.adClientId || '',
            adSlotId: res.adSlotId || '',
            rewardCoins: res.rewardCoins || 20,
            dailyLimit: res.dailyLimit ?? 5,
            cooldownSec: res.cooldownSec ?? 60
          });
        }
      })
      .catch(() => {});

    return () => window.removeEventListener('trendplay:economy-updated', sync);
  }, []);

  const today = getIstDateString();
  const coins = eco?.coins ?? 100;
  const canUpgradeDaily = eco && isLoggedIn && eco.lastDailyClaimIst === today && (eco.lastDailyClaimAmount || 50) < 100;
  const canWelcome = eco && isLoggedIn && (userId ? eco.welcomeBonusClaimedFor !== userId : !eco.welcomeBonusClaimed);
  const canClaimDaily = eco ? eco.lastDailyClaimIst !== today || canUpgradeDaily || canWelcome : false;

  function handleEnterDoor() {
    if (doorOpening) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    try {
      window.sessionStorage.setItem(ENTERED_KEY, '1');
    } catch {
      // ignore
    }
    if (reduced) {
      setEntered(true);
      shelfRef.current?.scrollIntoView({ behavior: 'auto' });
      return;
    }
    setDoorOpening(true);
    setTimeout(() => {
      setDoorOpening(false);
      setEntered(true);
      shelfRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 580);
  }

  function handleDailyClaim() {
    const res = claimDailyCoins(isLoggedIn, userId);
    if (!res.claimed) {
      showToast('Today’s IST daily coins already claimed!', 'err');
      return;
    }
    const parts = [];
    if (res.added > 0) parts.push(`+${res.added} Daily Coins`);
    if (res.welcomeAdded > 0) parts.push(`+${res.welcomeAdded} Welcome Bonus`);
    showToast(`Claimed ${parts.join(' & ')}!`);
  }

  function executeBuyOrEquip(item) {
    const res = buyOrEquipShopItem(item.id);
    if (!res.ok) {
      showToast(res.error, 'err');
      return;
    }
    setConfirmItem(null);
    showToast(res.action === 'bought_hint' ? `${item.name} added!` : `Equipped: ${item.name} — Try it in Jackaroo, Ludo, Chess or TTT!`);
  }

  function handleItemClick(item, owned) {
    if (!owned && item.category !== 'hint' && coins < item.price) {
      setAdMsg('');
      setGetCoinsModal({ needed: item.price - coins });
      return;
    }
    if (item.category === 'hint' && coins < item.price) {
      setAdMsg('');
      setGetCoinsModal({ needed: item.price - coins });
      return;
    }
    if (!owned && item.price >= 250) {
      setConfirmItem(item);
      return;
    }
    executeBuyOrEquip(item);
  }

  async function handleWatchAd() {
    if (adBusy) return;
    const adSt = getAdStatus(adsConfig.dailyLimit, adsConfig.cooldownSec);
    if (adSt.limitReached) {
      setAdMsg('Daily ad limit reached, come back tomorrow.');
      return;
    }
    if (adSt.cooldownLeft > 0) {
      setAdMsg(`Next ad in ${adSt.cooldownLeft} s`);
      return;
    }

    setAdBusy(true);
    setAdMsg('Loading ad…');
    const res = await requestRewardedAd(adsConfig);
    setAdBusy(false);

    if (res.status === 'viewed') {
      const rec = recordRewardedAdCoin(adsConfig.rewardCoins);
      setAdMsg('');
      setGetCoinsModal(null);
      showToast(`+${rec.added} Coins awarded!`);
    } else if (res.status === 'dismissed') {
      setAdMsg('Ad closed early — watch the full ad to earn coins.');
    } else {
      setAdMsg('No ads found. Please try again later.');
    }
  }

  const visibleItems =
    activeTab === 'recommended'
      ? SHOP_ITEMS.filter((i) => !i.featured)
      : SHOP_ITEMS.filter((i) => i.category === activeTab);

  const adStatus = eco ? getAdStatus(adsConfig.dailyLimit, adsConfig.cooldownSec) : { limitReached: false, cooldownLeft: 0 };

  return (
    <section className="section" style={{ paddingTop: 12 }}>
      <div className="container">
        {toast && (
          <div className={`tp-shop-toast ${toast.type === 'err' ? 'is-err' : 'is-ok'}`} role="status">
            {toast.msg}
          </div>
        )}

        {/* 3.1 STOREFRONT HERO (Full door before entering, compact storefront banner after entering) */}
        <div className={`tp-store-entrance${doorOpening ? ' is-opening' : ''}${entered ? ' is-compact' : ''}`}>
          {!heroImgFailed ? (
            <picture>
              <source media="(max-width: 699px)" srcSet="/artwork/shop/shop-hero-mobile.jpg" />
              <img
                src="/artwork/shop/shop-hero.jpg"
                alt="TRENDPLAY Shop storefront"
                width="1536"
                height="1024"
                className="tp-store-entrance-img"
                onError={() => setHeroImgFailed(true)}
              />
            </picture>
          ) : (
            <div className="tp-store-scene" aria-hidden="true" />
          )}
          <div className="tp-store-entrance-scrim" aria-hidden="true" />

          <div className="tp-store-side-labels" aria-hidden="true">
            <span className="tp-sign-pill">Daily Deals</span>
            <span className="tp-sign-pill">Marbles</span>
            <span className="tp-sign-pill">Hints</span>
          </div>

          {!entered && (
            <div className="tp-store-door-overlay">
              <button
                type="button"
                className="tp-door-btn"
                onClick={handleEnterDoor}
                aria-label="Tap the door to enter TRENDPLAY Shop"
              >
                <span aria-hidden="true">👆</span>
                <span>Tap the door to enter</span>
              </button>
              <div className="tp-store-strip">
                <span>Free daily coins</span>
                <span>·</span>
                <span>Daily rewards</span>
                <span>·</span>
                <span>Play-money only</span>
                <span>·</span>
                <span>Instant unlock</span>
              </div>
            </div>
          )}
        </div>

        {/* 3.2 SHOP TOP BAR + LAYOUT */}
        <div ref={shelfRef} className="tp-shop-topbar">
          <div>
            <h1 style={{ margin: 0, fontSize: 'clamp(1.35rem, 2.8vw, 1.9rem)' }}>TRENDPLAY Shop</h1>
            <p className="muted" style={{ margin: '2px 0 0', fontSize: '0.82rem' }}>
              Coins are play-money for fun and cannot be cashed out.
            </p>
          </div>

          <div className="tp-shop-coinbar">
            <span className="coin-pill" style={{ fontSize: '0.96rem', minHeight: 40, padding: '0 14px' }}>
              <Icon name="ui-coin" size={18} alt="" />
              <span>{eco ? coins : '—'}</span>
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ minWidth: 44, minHeight: 40 }}
              aria-label="Get coins"
              onClick={() => { setAdMsg(''); setGetCoinsModal({ needed: 0 }); }}
            >
              + Get Coins
            </button>
          </div>
        </div>

        {!isLoggedIn && (
          <div className="panel" style={{ marginBottom: 16, borderColor: 'rgba(0, 229, 255, 0.35)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong style={{ color: 'var(--cyan)' }}>Sign in with Google for a +500 welcome bonus and 100 daily coins.</strong>
            </div>
            <Link href="/profile" className="btn btn-secondary btn-sm">Continue with Google →</Link>
          </div>
        )}

        <div className="tp-shop-layout">
          {/* Category Rail */}
          <aside className="tp-shop-rail" role="tablist" aria-label="Shop Categories">
            {SHOP_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                disabled={t.disabled}
                aria-selected={activeTab === t.id}
                className={`tp-shop-tab${activeTab === t.id ? ' active' : ''}`}
                onClick={() => !t.disabled && setActiveTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </aside>

          {/* Main Shelf */}
          <div className="tp-shop-main">
            {activeTab === 'recommended' && (
              <div className="tp-daily-offer-box">
                <div className="tp-daily-offer-head">
                  <strong style={{ fontSize: '1.02rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Icon name="ui-streak" size={20} alt="" />
                    <span>Daily Offer</span>
                  </strong>
                  <span className="muted" style={{ fontSize: '0.8rem' }}>
                    Resets in <strong style={{ color: 'var(--amber)' }}><DailyCountdown /></strong>
                  </span>
                </div>

                <div className="tp-shop-grid">
                  {/* Daily Free Coins Tile */}
                  <div className="tp-shop-tile is-daily-gold">
                    <span className="tp-tile-badge is-gold">DAILY FREE</span>
                    <div className="tp-tile-art">
                      <img src="/artwork/shop/daily-coins.jpg" alt="Daily Free Coins" width="88" height="88" style={{ width: 88, height: 88, objectFit: 'cover', borderRadius: '20%' }} />
                    </div>
                    <div className="tp-tile-name">Daily Free Coins</div>
                    <div className="muted tp-tile-desc">{isLoggedIn ? '+100 coins' : '+50 coins'} every IST day</div>
                    <button
                      type="button"
                      className={`btn btn-sm ${canClaimDaily ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ width: '100%', minHeight: 44 }}
                      onClick={handleDailyClaim}
                      disabled={!canClaimDaily}
                    >
                      {canClaimDaily ? 'GET' : 'Claimed ✓'}
                    </button>
                  </div>

                  {SHOP_ITEMS.filter((i) => i.featured).slice(0, 3).map((item) => {
                    const unlocked = eco?.unlockedItems?.includes(item.id) || item.price === 0;
                    const equipped = eco?.equippedMarble === item.id || eco?.equippedBoard === item.id;
                    const needMore = !unlocked && coins < item.price;
                    return (
                      <div key={item.id} className="tp-shop-tile">
                        {(equipped || item.badge) && (
                          <span className={`tp-tile-badge ${equipped ? 'is-ok' : ''}`}>
                            {equipped ? 'Equipped ✓' : item.badge}
                          </span>
                        )}
                        <div className="tp-tile-art"><ShopItemArt item={item} size={88} /></div>
                        <div className="tp-tile-name">{item.name}</div>
                        <div className="muted tp-tile-desc">{item.desc}</div>
                        <button
                          type="button"
                          className={`btn btn-sm ${equipped ? 'btn-secondary' : 'btn-primary'}`}
                          style={{ width: '100%', minHeight: 44, gap: 6 }}
                          onClick={() => handleItemClick(item, unlocked)}
                          disabled={equipped}
                        >
                          {equipped ? 'Equipped ✓' : unlocked ? 'Equip' : needMore ? `Need ${item.price - coins} more` : (<><Icon name="ui-coin" size={16} alt="" /><span>{item.price}</span></>)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Category Grid */}
            {!eco ? (
              <div className="tp-shop-grid">
                {[1, 2, 3, 4].map((k) => (
                  <div key={k} className="tp-shop-tile" style={{ minHeight: 220, opacity: 0.4 }} />
                ))}
              </div>
            ) : (
              <div className="tp-shop-grid">
                {visibleItems.map((item) => {
                  const isHint = item.category === 'hint';
                  const unlocked = !isHint && (eco.unlockedItems?.includes(item.id) || item.price === 0);
                  const equipped = eco.equippedMarble === item.id || eco.equippedBoard === item.id;
                  const needMore = (isHint || !unlocked) && coins < item.price;
                  const hintCount = isHint ? eco.hints?.[item.slug] || 0 : 0;

                  return (
                    <div key={item.id} className="tp-shop-tile">
                      {(equipped || unlocked || item.badge) && (
                        <span className={`tp-tile-badge ${equipped || unlocked ? 'is-ok' : ''}`}>
                          {equipped ? 'Equipped ✓' : unlocked ? 'Owned' : item.badge}
                        </span>
                      )}
                      <div className="tp-tile-art"><ShopItemArt item={item} size={88} /></div>
                      <div className="tp-tile-name">{item.name}</div>
                      <div className="muted tp-tile-desc">
                        {isHint ? `Owned: ${hintCount}` : item.desc}
                      </div>
                      <button
                        type="button"
                        className={`btn btn-sm ${equipped ? 'btn-secondary' : 'btn-primary'}`}
                        style={{ width: '100%', minHeight: 44 }}
                        onClick={() => handleItemClick(item, unlocked)}
                        disabled={equipped}
                      >
                        {equipped ? 'Equipped ✓' : unlocked ? 'Equip' : needMore ? `Need ${item.price - coins} more` : (<><Icon name="ui-coin" size={16} alt="" /><span>{item.price}</span></>)}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* High-value Purchase Confirm Sheet (>=250 coins) */}
        {confirmItem && (
          <div className="tp-modal-backdrop" onClick={() => setConfirmItem(null)}>
            <div className="tp-modal-card" style={{ maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
              <h3 style={{ margin: '0 0 8px' }}>Confirm Unlock</h3>
              <p className="muted" style={{ margin: '0 0 16px', display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                Unlock <strong>{confirmItem.name}</strong> for <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="ui-coin" size={16} alt="" />{confirmItem.price}</strong>?
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmItem(null)}>Cancel</button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => executeBuyOrEquip(confirmItem)}>Buy &amp; Equip</button>
              </div>
            </div>
          </div>
        )}

        {/* 4.2 GET COINS POPUP */}
        {getCoinsModal && (
          <div className="tp-modal-backdrop" onClick={() => setGetCoinsModal(null)}>
            <div className="tp-modal-card" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
              <h3 style={{ margin: '0 0 6px' }}>
                {getCoinsModal.needed > 0 ? `You need ${getCoinsModal.needed} more coins.` : 'Get Play-Money Coins'}
              </h3>
              <p className="muted" style={{ margin: '0 0 14px', fontSize: '0.86rem' }}>
                Win games (+25 🪙 up to 8 wins/day), claim daily check-ins, or watch a short ad when available.
              </p>

              <div style={{ display: 'grid', gap: 10 }}>
                {canClaimDaily && (
                  <button type="button" className="btn btn-primary" style={{ minHeight: 44 }} onClick={() => { handleDailyClaim(); setGetCoinsModal(null); }}>
                    Claim Daily Coins
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ minHeight: 44 }}
                  disabled={adBusy || adStatus.limitReached || adStatus.cooldownLeft > 0}
                  onClick={handleWatchAd}
                >
                  {adBusy
                    ? 'Loading ad…'
                    : adStatus.limitReached
                      ? 'Daily ad limit reached, come back tomorrow'
                      : adStatus.cooldownLeft > 0
                        ? `Next ad in ${adStatus.cooldownLeft} s`
                        : `Watch ad = +${adsConfig.rewardCoins} coins`}
                </button>

                {adMsg && (
                  <div style={{ fontSize: '0.82rem', color: '#FDE047', textAlign: 'center', fontWeight: 700 }}>
                    {adMsg}
                  </div>
                )}

                <button type="button" className="btn btn-secondary btn-sm" style={{ minHeight: 44 }} onClick={() => setGetCoinsModal(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
