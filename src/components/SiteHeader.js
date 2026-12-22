'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import BrandMark from './BrandMark';
import Icon from './Icon';
import { CATEGORIES, GAME_COUNT, GAMES } from '@/lib/games';
import { getStorageAssetUrl } from '@/lib/assets';
import { readLocalProgress } from '@/lib/storage';
import { applyBoardThemeToDom, readEconomy, setActiveEconomyAccount, syncCosmeticsWithSupabase } from '@/lib/economy';
import { getBrowserSupabase } from '@/lib/supabase';
import { isSoundEnabled, playSound, setSoundEnabled } from '@/lib/sound';

export default function SiteHeader() {
  const pathname = usePathname();
  const [streak, setStreak] = useState(0);
  const [playerLabel, setPlayerLabel] = useState('Log in');
  const [playerAvatar, setPlayerAvatar] = useState('🎮');
  const [hasProfile, setHasProfile] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [coins, setCoins] = useState(100);
  const [achToast, setAchToast] = useState(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    const syncEco = () => {
      const eco = readEconomy();
      setCoins(eco.coins ?? 100);
      applyBoardThemeToDom(eco);
    };
    syncEco();
    const sb = getBrowserSupabase();
    let authSub = null;
    if (sb) {
      sb.auth.getUser().then(({ data }) => {
        const uid = data?.user && !data.user.is_anonymous ? data.user.id : null;
        setActiveEconomyAccount(uid);
        if (uid) syncCosmeticsWithSupabase(sb, uid);
      }).catch(() => {});
      const { data } = sb.auth.onAuthStateChange((_evt, session) => {
        const uid = session?.user && !session.user.is_anonymous ? session.user.id : null;
        setActiveEconomyAccount(uid);
        if (uid) syncCosmeticsWithSupabase(sb, uid);
      });
      authSub = data?.subscription || null;
    }
    window.addEventListener('trendplay:economy-updated', syncEco);
    const onAch = (e) => {
      const list = Array.isArray(e?.detail) ? e.detail : [];
      if (list[0]) {
        setAchToast(list[0]);
        setTimeout(() => setAchToast(null), 4000);
      }
    };
    window.addEventListener('trendplay:achievement-unlocked', onAch);
    return () => {
      window.removeEventListener('trendplay:economy-updated', syncEco);
      window.removeEventListener('trendplay:achievement-unlocked', onAch);
      authSub?.unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    const sync = () => {
      const p = readLocalProgress();
      const maxStreak = Object.values(p.byGame || {}).reduce((m, g) => Math.max(m, g.streak || 0), 0);
      setStreak(maxStreak);
      if (p.username || p.onboarded) {
        setHasProfile(true);
        setPlayerLabel(p.username ? `@${p.username}` : p.displayName);
      } else {
        setHasProfile(false);
        setPlayerLabel('Log in');
      }
      if (p.avatar) setPlayerAvatar(p.avatar);
    };
    sync();
    window.addEventListener('trendplay:profile-updated', sync);
    return () => window.removeEventListener('trendplay:profile-updated', sync);
  }, [pathname]);

  useEffect(() => {
    function onDocClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setGamesOpen(false);
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const isProfilePage = pathname === '/profile';

  const searchMatches = query.trim()
    ? GAMES.filter((g) => g.title.toLowerCase().includes(query.trim().toLowerCase()) || g.categoryLabel.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6)
    : GAMES.slice(0, 6);

  return (
    <header className="site-header" ref={wrapRef}>
      <div className="container header-inner">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenu}
          onClick={() => setMobileMenu((m) => !m)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <line x1="3" y1="7" x2="21" y2="7" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="17" x2="21" y2="17" />
          </svg>
        </button>

        <Link href="/" className="brand-link" aria-label="TRENDPLAY Home">
          <BrandMark size={36} showWordmark />
        </Link>

        <nav className={`nav-links${mobileMenu ? ' nav-open' : ''}`} aria-label="Primary">
          <div className="nav-dropdown-wrap">
            <button
              type="button"
              className={`nav-link nav-btn${pathname.startsWith('/games') ? ' nav-pill-active' : ''}`}
              aria-expanded={gamesOpen}
              onClick={() => { setGamesOpen((o) => !o); setSearchOpen(false); }}
            >
              Games ▾
            </button>
            {gamesOpen && (
              <div className="nav-dropdown">
                {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                  <Link key={cat.id} href={`/games?category=${cat.id}`} className="dropdown-item" onClick={() => { setGamesOpen(false); setMobileMenu(false); }}>
                    {cat.label}
                  </Link>
                ))}
                <Link href="/games" className="dropdown-item dropdown-highlight" onClick={() => { setGamesOpen(false); setMobileMenu(false); }}>
                  Browse All {GAME_COUNT} Games →
                </Link>
              </div>
            )}
          </div>

          <Link href="/daily" className={`nav-link${pathname.startsWith('/daily') ? ' nav-pill-active' : ''}`} onClick={() => setMobileMenu(false)}>
            Daily
          </Link>
          <Link href="/multiplayer" className={`nav-link${pathname.startsWith('/multiplayer') ? ' nav-pill-active' : ''}`} onClick={() => setMobileMenu(false)}>
            Multiplayer
          </Link>
          <Link href="/leaderboards" className={`nav-link${pathname.startsWith('/leaderboards') ? ' nav-pill-active' : ''}`} onClick={() => setMobileMenu(false)}>
            Leaderboard
          </Link>
          <Link href="/how-to-play" className={`nav-link${pathname.startsWith('/how-to-play') ? ' nav-pill-active' : ''}`} onClick={() => setMobileMenu(false)}>
            How to Play
          </Link>
          <Link href="/shop" className={`nav-link${pathname.startsWith('/shop') ? ' nav-pill-active' : ''}`} onClick={() => setMobileMenu(false)}>
            Shop
          </Link>
        </nav>

        {/* CrazyGames-style Centered Pill Search (hidden on /profile to avoid crowding) */}
        {!isProfilePage && (
        <div className="header-search-wrap nav-dropdown-wrap">
          <div className="header-search-box">
            <input
              className="header-search-input"
              value={query}
              onFocus={() => { setSearchOpen(true); setGamesOpen(false); }}
              onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }}
              placeholder="Search games and categories..."
              aria-label="Search games and categories"
            />
            <Icon name="ui-search" size={22} alt="" style={{ flexShrink: 0 }} />
          </div>
          {searchOpen && (
            <div className="nav-dropdown search-dropdown" style={{ width: '100%', minWidth: 280 }}>
              {searchMatches.map((g) => (
                <Link key={g.slug} href={`/games/${g.slug}`} className="dropdown-item" style={{ gap: 10, justifyContent: 'flex-start' }} onClick={() => { setSearchOpen(false); setQuery(''); }}>
                  <img
                    src={getStorageAssetUrl(`artwork/games/${g.slug}.webp`)}
                    alt=""
                    width="34"
                    height="24"
                    style={{ width: 34, height: 24, objectFit: 'cover', borderRadius: 6, flexShrink: 0, background: g.accent }}
                    loading="lazy"
                  />
                  <span style={{ flex: 1, fontWeight: 600 }}>{g.title}</span>
                  <span className="muted" style={{ fontSize: '0.72rem' }}>{g.categoryLabel}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
        )}

        <div className="header-actions">
          <button
            type="button"
            className={`icon-btn tp-header-sound-btn${!soundOn ? ' is-muted' : ''}`}
            aria-label={soundOn ? 'Mute game sounds' : 'Enable game sounds'}
            title={soundOn ? 'Sound On' : 'Sound Muted'}
            onClick={() => {
              const next = !soundOn;
              setSoundOn(next);
              setSoundEnabled(next);
              if (next) playSound('tap');
            }}
          >
            <Icon name="ui-sound" size={20} alt="" />
          </button>

          {!isProfilePage && (
            <>
              <Link href="/shop" className="coin-pill" title="TrendPlay Shop & Daily Coins">
                <Icon name="ui-coin" size={16} alt="" />
                <span>{coins}</span>
              </Link>

              <Link href="/profile" className="streak-pill" data-streak={streak} title="Your Daily Streak">
                <Icon name="ui-streak" size={16} alt="" />
                <span>{streak}</span>
              </Link>
            </>
          )}

          {!hasProfile && (
            <Link
              href="/profile"
              className="btn btn-primary btn-sm"
              style={{ minHeight: 38, padding: '0 14px', borderRadius: 999, fontSize: '0.82rem' }}
              title="Log in or Play as Guest"
            >
              Log in
            </Link>
          )}
        </div>
      </div>
      {achToast && (
        <Link
          href="/profile"
          style={{
            position: 'fixed',
            bottom: 76,
            right: 16,
            zIndex: 95,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 14px',
            borderRadius: 14,
            background: 'rgba(13, 10, 24, 0.96)',
            border: '1.5px solid var(--lime)',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.65)',
            color: '#fff',
            textDecoration: 'none'
          }}
        >
          <Icon name={achToast.icon || 'ui-trophy'} size={28} alt="" />
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--lime)', letterSpacing: '0.06em' }}>
              ACHIEVEMENT UNLOCKED
            </div>
            <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>
              {achToast.title} <span style={{ color: 'var(--amber)' }}>+{achToast.points} pts</span>
            </div>
          </div>
        </Link>
      )}
    </header>
  );
}
