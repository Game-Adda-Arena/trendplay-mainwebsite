'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import BrandMark from './BrandMark';
import { CATEGORIES, GAME_COUNT, GAMES } from '@/lib/games';
import { getStorageAssetUrl } from '@/lib/assets';
import { readLocalProgress } from '@/lib/storage';
import { applyBoardThemeToDom, readEconomy } from '@/lib/economy';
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
  const wrapRef = useRef(null);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    const syncEco = () => {
      const eco = readEconomy();
      setCoins(eco.coins ?? 100);
      applyBoardThemeToDom(eco);
    };
    syncEco();
    window.addEventListener('trendplay:economy-updated', syncEco);
    return () => window.removeEventListener('trendplay:economy-updated', syncEco);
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
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: 'var(--muted)', flexShrink: 0 }}>
              <circle cx="11" cy="11" r="7" />
              <line x1="20" y1="20" x2="16.2" y2="16.2" />
            </svg>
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
            className="icon-btn"
            aria-label={soundOn ? 'Mute game sounds' : 'Enable game sounds'}
            title={soundOn ? 'Sound On' : 'Sound Muted'}
            onClick={() => {
              const next = !soundOn;
              setSoundOn(next);
              setSoundEnabled(next);
              if (next) playSound('tap');
            }}
          >
            <span style={{ fontSize: '1rem' }} aria-hidden="true">{soundOn ? '🔊' : '🔇'}</span>
          </button>

          {!isProfilePage && (
            <>
              <Link href="/shop" className="streak-pill" title="TrendPlay Shop & Daily Coins" style={{ color: 'var(--amber)' }}>
                <span aria-hidden="true">🪙</span>
                <span>{coins}</span>
              </Link>

              <Link href="/profile" className="streak-pill" data-streak={streak} title="Your Daily Streak">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="#F59E0B" aria-hidden="true">
                  <path d="M13.5 2s.5 3.5-2 6c-1.5 1.5-1.5 3-1.5 3s-2-1.5-2-4C5 9.5 4 13 4 15a8 8 0 0 0 16 0c0-5-3.5-9-6.5-13z" />
                </svg>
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
    </header>
  );
}
