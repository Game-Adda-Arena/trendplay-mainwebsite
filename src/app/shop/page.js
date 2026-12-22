'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import {
  SHOP_ITEMS,
  applyBoardThemeToDom,
  buyOrEquipShopItem,
  claimDailyCoins,
  getAdStatus,
  getServerNowMs,
  isDailyCoinsClaimedToday,
  readEconomy,
  recordRewardedAdCoin
} from '@/lib/economy';
import { getBuiltinCatalogItems, getCatalog, getEffectivePrice, isItemActiveNow } from '@/lib/shopCatalog';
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
  { id: 'cardback', label: 'Card Backs', disabled: false },
  { id: 'hint', label: 'Hints', disabled: false },
  { id: 'avatar', label: 'Avatars', disabled: false }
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
  const [catalogItems, setCatalogItems] = useState(() => getBuiltinCatalogItems());
  const [banners, setBanners] = useState([]);
  const [bannerIdx, setBannerIdx] = useState(0);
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

    getCatalog()
      .then((cat) => {
        if (Array.isArray(cat?.items) && cat.items.length) setCatalogItems(cat.items);
        if (Array.isArray(cat?.banners)) setBanners(cat.banners);
      })
      .catch(() => {});

    return () => window.removeEventListener('trendplay:economy-updated', sync);
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return undefined;
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;
    const id = setInterval(() => setBannerIdx((i) => (i + 1) % banners.length), 6000);
    return () => clearInterval(id);
  }, [banners.length]);

  const today = getIstDateString();
  const coins = eco?.coins ?? 100;
  const canWelcome = eco && isLoggedIn && (userId ? eco.welcomeBonusClaimedFor !== userId : !eco.welcomeBonusClaimed);
  const canClaimDaily = eco ? !isDailyCoinsClaimedToday(isLoggedIn, userId) || canWelcome : false;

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

  async function handleGoogleLogin() {
    const sb = getBrowserSupabase();
    if (!sb) {
      showToast('Sign-in service unavailable right now.', 'err');
      return;
    }
    try {
      await sb.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: typeof window !== 'undefined' ? window.location.href : 'https://www.trendplay.online/shop'
        }
      });
    } catch {
      showToast('Unable to start Google sign-in.', 'err');
    }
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

  function executeBuyOrEquip(item, expectedPrice) {
    const res = buyOrEquipShopItem(item.id, { catalogItems, expectedPrice });
    if (!res.ok) {
      if (res.priceChanged) getCatalog({ force: true }).then((c) => c?.items && setCatalogItems(c.items));
      showToast(res.error, 'err');
      return;
    }
    setConfirmItem(null);
    showToast(res.action === 'bought_hint' ? `${item.name} added!` : `Equipped: ${item.name} — Try it in Jackaroo, Ludo, Chess or TTT!`);
  }

  function handleItemClick(item, owned, effectivePrice) {
    if (!owned && item.category !== 'hint' && coins < effectivePrice) {
      setAdMsg('');
      setGetCoinsModal({ needed: effectivePrice - coins });
      return;
    }
    if (item.category === 'hint' && coins < effectivePrice) {
      setAdMsg('');
      setGetCoinsModal({ needed: effectivePrice - coins });
      return;
    }
    if (!owned && effectivePrice >= 250) {
      setConfirmItem({ ...item, effectivePrice });
      return;
    }
    executeBuyOrEquip(item, effectivePrice);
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

  const nowMs = getServerNowMs(eco);
  const activeGrants = (eco?.grants || []).filter((g) => new Date(g.expires_at).getTime() > nowMs);
  const grantById = new Map(activeGrants.map((g) => [g.item_id, g]));

  const activeCatalog = catalogItems.filter((i) => {
    const owned = eco?.unlockedItems?.includes(i.id) || grantById.has(i.id);
    return owned || isItemActiveNow(i, nowMs);
  });

  const visibleItems =
    activeTab === 'recommended'
      ? activeCatalog.filter((i) => !i.featured)
      : activeCatalog.filter((i) => i.category === activeTab);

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
            <button type="button" onClick={handleGoogleLogin} className="btn btn-primary btn-sm">
              Continue with Google →
            </button>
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
            {banners.length > 0 && (() => {
              const b = banners[bannerIdx % banners.length];
              return (
                <div className="tp-glass" style={{ position: 'relative', overflow: 'hidden', marginBottom: 16, minHeight: 140 }}>
                  {b.imageUrl && (
                    <img src={b.imageUrl} alt={b.title} width="1600" height="600" style={{ width: '100%', height: 170, objectFit: 'cover', display: 'block' }} />
                  )}
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(7,6,11,0.92) 0%, rgba(7,6,11,0.45) 55%, transparent 100%)', padding: '18px 22px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6 }}>
                    <strong style={{ fontSize: '1.15rem' }}>{b.title}</strong>
                    {b.subtitle && <span className="muted" style={{ fontSize: '0.84rem', maxWidth: 360 }}>{b.subtitle}</span>}
                    {b.itemId && (
                      <button type="button" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start', marginTop: 4 }} onClick={() => setActiveTab('recommended')}>
                        View Drop →
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {activeGrants.length > 0 && (
              <div className="tp-glass" style={{ padding: '12px 16px', marginBottom: 16, borderColor: 'rgba(0,229,255,0.45)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Icon name="ui-gift" size={20} alt="" />
                  <strong style={{ fontSize: '0.94rem', color: 'var(--cyan)' }}>Active Trial Gifts</strong>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {activeGrants.map((g) => {
                    const item = activeCatalog.find((i) => i.id === g.item_id) || { id: g.item_id, name: g.item_id, category: 'marble' };
                    const daysLeft = Math.max(1, Math.ceil((new Date(g.expires_at).getTime() - nowMs) / 86400000));
                    return (
                      <div key={g.item_id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 12, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.82rem' }}>{item.name}</span>
                        <span className="badge" style={{ fontSize: '0.68rem', color: '#FDE047' }}>{daysLeft}d left</span>
                        <button type="button" className="btn btn-primary btn-sm" style={{ minHeight: 32, padding: '0 10px', fontSize: '0.74rem' }} onClick={() => executeBuyOrEquip(item, 0)}>
                          Equip
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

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

                  {activeCatalog.filter((i) => i.featured).slice(0, 3).map((item) => {
                    const grant = grantById.get(item.id);
                    const effPrice = getEffectivePrice(item, nowMs);
                    const unlocked = eco?.unlockedItems?.includes(item.id) || Boolean(grant) || effPrice === 0;
                    const equipped = eco?.equippedMarble === item.id || eco?.equippedBoard === item.id || eco?.equippedCardback === item.id;
                    const needMore = !unlocked && coins < effPrice;
                    const onSale = effPrice < item.price && effPrice > 0;
                    return (
                      <div key={item.id} className="tp-shop-tile">
                        {(equipped || grant || onSale || item.badge) && (
                          <span className={`tp-tile-badge ${equipped ? 'is-ok' : ''}`}>
                            {equipped ? 'Equipped ✓' : grant ? 'Trial' : onSale ? 'SALE' : item.badge}
                          </span>
                        )}
                        <div className="tp-tile-art"><ShopItemArt item={item} size={88} /></div>
                        <div className="tp-tile-name">{item.name}</div>
                        <div className="muted tp-tile-desc">{item.description || item.desc}</div>
                        <button
                          type="button"
                          className={`btn btn-sm ${equipped ? 'btn-secondary' : 'btn-primary'}`}
                          style={{ width: '100%', minHeight: 44, gap: 6 }}
                          onClick={() => handleItemClick(item, unlocked, effPrice)}
                          disabled={equipped}
                        >
                          {equipped ? 'Equipped ✓' : unlocked ? 'Equip' : needMore ? `Need ${effPrice - coins} more` : (
                            <>
                              <Icon name="ui-coin" size={16} alt="" />
                              {onSale && <span style={{ textDecoration: 'line-through', opacity: 0.65, fontSize: '0.75rem' }}>{item.price}</span>}
                              <span>{effPrice}</span>
                            </>
                          )}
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
                  const grant = grantById.get(item.id);
                  const effPrice = getEffectivePrice(item, nowMs);
                  const unlocked = !isHint && (eco.unlockedItems?.includes(item.id) || Boolean(grant) || effPrice === 0);
                  const equipped = eco.equippedMarble === item.id || eco.equippedBoard === item.id || eco.equippedCardback === item.id || eco.equippedAvatar === item.id;
                  const needMore = (isHint || !unlocked) && coins < effPrice;
                  const hintKey = item.hintSlug || item.slug;
                  const hintCount = isHint ? eco.hints?.[hintKey] || 0 : 0;
                  const onSale = effPrice < item.price && effPrice > 0;
                  const worksLabel = Array.isArray(item.games) && !item.games.includes('all') ? `Works in: ${item.games.join(', ')}` : '';

                  return (
                    <div key={item.id} className="tp-shop-tile">
                      {(equipped || unlocked || grant || onSale || item.badge) && (
                        <span className={`tp-tile-badge ${equipped || unlocked ? 'is-ok' : ''}`}>
                          {equipped ? 'Equipped ✓' : grant ? 'Trial' : unlocked ? 'Owned' : onSale ? 'SALE' : item.badge}
                        </span>
                      )}
                      <div className="tp-tile-art"><ShopItemArt item={item} size={88} /></div>
                      <div className="tp-tile-name">{item.name}</div>
                      <div className="muted tp-tile-desc">
                        {isHint ? `Owned: ${hintCount}` : (item.description || item.desc)}
                      </div>
                      {worksLabel && (
                        <div className="muted" style={{ fontSize: '0.68rem', marginBottom: 4 }}>{worksLabel}</div>
                      )}
                      <button
                        type="button"
                        className={`btn btn-sm ${equipped ? 'btn-secondary' : 'btn-primary'}`}
                        style={{ width: '100%', minHeight: 44, gap: 6 }}
                        onClick={() => handleItemClick(item, unlocked, effPrice)}
                        disabled={equipped}
                      >
                        {equipped ? 'Equipped ✓' : unlocked ? 'Equip' : needMore ? `Need ${effPrice - coins} more` : (
                          <>
                            <Icon name="ui-coin" size={16} alt="" />
                            {onSale && <span style={{ textDecoration: 'line-through', opacity: 0.65, fontSize: '0.75rem' }}>{item.price}</span>}
                            <span>{effPrice}</span>
                          </>
                        )}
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
                Unlock <strong>{confirmItem.name}</strong> for <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="ui-coin" size={16} alt="" />{confirmItem.effectivePrice ?? confirmItem.price}</strong>?
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmItem(null)}>Cancel</button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => executeBuyOrEquip(confirmItem, confirmItem.effectivePrice ?? confirmItem.price)}>Buy &amp; Equip</button>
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
