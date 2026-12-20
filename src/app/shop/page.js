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

export default function ShopPage() {
  const [eco, setEco] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [adsConfig, setAdsConfig] = useState({ rewardedAdsEnabled: false, adSlotId: '' });
  const [notice, setNotice] = useState('');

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
    setNotice(res.action === 'bought_hint' ? 'Hint token added!' : 'Item equipped!');
  }

  function handleRewardedAd(type) {
    grantRewardedAdBonus(type);
    setNotice(type === 'hint' ? '+1 Free Hint token awarded!' : '+100 Free Coins awarded!');
  }

  return (
    <section className="section">
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14, marginBottom: 22 }}>
          <div>
            <span className="eyebrow">100% Virtual · Free to Play</span>
            <h1 className="hero-title" style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.8rem)', marginTop: 10, marginBottom: 6 }}>
              TrendPlay Shop
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              Earn free virtual coins from daily check-ins and game wins (+25 per win). Unlock board themes, marbles &amp; hints!
            </p>
          </div>

          <div className="panel" style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
            <div>
              <div className="muted" style={{ fontSize: '0.72rem', letterSpacing: '0.08em' }}>YOUR BALANCE</div>
              <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '1.5rem', fontWeight: 700, color: 'var(--amber)' }}>
                🪙 {eco?.coins ?? 100}
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleDailyClaim} disabled={!canClaimDaily}>
              {canClaimDaily ? (isLoggedIn ? 'Claim +100 Daily' : 'Claim +50 Daily') : 'Claimed Today ✓'}
            </button>
          </div>
        </div>

        {!isLoggedIn && (
          <div className="panel" style={{ marginBottom: 20, borderColor: 'rgba(0, 229, 255, 0.35)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong style={{ color: 'var(--cyan)' }}>Get +500 Welcome Bonus &amp; 100 Daily Coins!</strong>
              <div className="muted" style={{ fontSize: '0.86rem', marginTop: 2 }}>
                Sign in with Google to upgrade from 50 to 100 daily coins and keep your unlocks synced.
              </div>
            </div>
            <Link href="/profile" className="btn btn-secondary btn-sm">Sign In with Google →</Link>
          </div>
        )}

        {adsConfig.rewardedAdsEnabled && (
          <div className="panel" style={{ marginBottom: 20, borderColor: 'rgba(197, 243, 106, 0.4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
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

        {notice && <p style={{ color: 'var(--lime)', fontWeight: 600, marginBottom: 16 }}>{notice}</p>}

        {['board', 'marble', 'hint'].map((cat) => {
          const title = cat === 'board' ? 'Board Themes' : cat === 'marble' ? 'Balls & Marbles' : 'Game Hint Tokens';
          const list = SHOP_ITEMS.filter((i) => i.category === cat);
          return (
            <div key={cat} style={{ marginBottom: 28 }}>
              <h2 className="display-italic" style={{ fontSize: '1.25rem', marginBottom: 12 }}>{title}</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                {list.map((item) => {
                  const unlocked = cat === 'hint' ? false : (eco?.unlockedItems || []).includes(item.id);
                  const equipped = eco?.equippedBoard === item.id || eco?.equippedMarble === item.id;
                  const hintCount = cat === 'hint' ? eco?.hints?.[item.slug] || 0 : 0;
                  return (
                    <div key={item.id} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10, borderColor: equipped ? 'var(--lime)' : undefined }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '1.75rem' }}>{item.preview}</span>
                        {cat === 'hint' ? (
                          <span className="badge">Owned: {hintCount}</span>
                        ) : equipped ? (
                          <span className="badge badge-lime">Equipped</span>
                        ) : unlocked ? (
                          <span className="badge">Unlocked</span>
                        ) : (
                          <span className="badge" style={{ color: 'var(--amber)', borderColor: 'rgba(255,159,28,0.4)' }}>🪙 {item.price}</span>
                        )}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '1rem' }}>{item.name}</div>
                        <div className="muted" style={{ fontSize: '0.82rem', marginTop: 2 }}>{item.desc}</div>
                      </div>
                      <button
                        type="button"
                        className={`btn btn-sm ${equipped ? 'btn-secondary' : 'btn-primary'}`}
                        disabled={equipped}
                        onClick={() => handleItemAction(item.id)}
                        style={{ marginTop: 'auto' }}
                      >
                        {equipped ? 'Equipped' : unlocked ? 'Equip' : `Buy (${item.price} 🪙)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
