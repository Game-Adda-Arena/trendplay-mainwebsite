'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import BrandMark from './BrandMark';
import { CATEGORIES, GAMES } from '@/lib/games';
import { readLocalProgress } from '@/lib/storage';

export default function SiteHeader() {
  const pathname = usePathname();
  const [streak, setStreak] = useState(0);
  const [playerName, setPlayerName] = useState('Guest Player');
  const [playerAvatar, setPlayerAvatar] = useState('🎮');
  const [gamesOpen, setGamesOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const p = readLocalProgress();
    const maxStreak = Object.values(p.byGame || {}).reduce((m, g) => Math.max(m, g.streak || 0), 0);
    setStreak(maxStreak);
    setPlayerName(p.username ? `@${p.username}` : (p.displayName || 'Guest Player'));
    if (p.avatar) setPlayerAvatar(p.avatar);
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

  const searchMatches = query.trim()
    ? GAMES.filter((g) => g.title.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6)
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
          <Link href="/" className={`nav-link${pathname === '/' ? ' nav-pill-active' : ''}`} onClick={() => setMobileMenu(false)}>
            Home
          </Link>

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
                  Browse All 16 Games →
                </Link>
              </div>
            )}
          </div>

          <Link href="/#daily-missions" className="nav-link" onClick={() => setMobileMenu(false)}>
            Daily Challenge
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
        </nav>

        <div className="header-actions">
          <div className="nav-dropdown-wrap">
            <button
              type="button"
              className="icon-btn"
              aria-label="Search games"
              onClick={() => { setSearchOpen((o) => !o); setGamesOpen(false); }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <line x1="20" y1="20" x2="16.2" y2="16.2" />
              </svg>
            </button>
            {searchOpen && (
              <div className="nav-dropdown search-dropdown">
                <input
                  className="input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 16 games..."
                  aria-label="Search games"
                  autoFocus
                  style={{ minHeight: 40, marginBottom: 8 }}
                />
                {searchMatches.map((g) => (
                  <Link key={g.slug} href={`/games/${g.slug}`} className="dropdown-item" onClick={() => setSearchOpen(false)}>
                    <span>{g.title}</span>
                    <span className="muted" style={{ fontSize: '0.75rem' }}>{g.categoryLabel}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link href="/profile" className="streak-pill" title="Set Guest Username, Google Login & View Stats">
            <span>{playerAvatar} {playerName}</span>
          </Link>
          <Link href="/profile" className="streak-pill" data-streak={streak} title="View your stats and streaks">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#F59E0B" aria-hidden="true">
              <path d="M13.5 2s.5 3.5-2 6c-1.5 1.5-1.5 3-1.5 3s-2-1.5-2-4C5 9.5 4 13 4 15a8 8 0 0 0 16 0c0-5-3.5-9-6.5-13z" />
            </svg>
            <span>{streak} DAY STREAK</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
