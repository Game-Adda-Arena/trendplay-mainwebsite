'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import BrandMark from './BrandMark';
import Icon from './Icon';
import Avatar from './Avatar';
import { readLocalProgress, clearLocalProgress } from '@/lib/storage';
import { getBrowserSupabase } from '@/lib/supabase';

const RAIL_ITEMS = [
  { href: '/', label: 'Home', icon: 'nav-home' },
  { href: '/games', label: 'All Games', icon: 'nav-games' },
  { href: '/daily', label: 'Daily', icon: 'nav-daily' },
  { href: '/tasks', label: 'Tasks', icon: 'nav-tasks' },
  { href: '/multiplayer', label: 'Multiplayer', icon: 'nav-multiplayer' },
  { href: '/leaderboards', label: 'Leaderboard', icon: 'nav-leaderboard' },
  { href: '/shop', label: 'Shop', icon: 'nav-shop' },
  { href: '/how-to-play', label: 'How to Play', icon: 'nav-howto' }
];

export default function SidebarNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [avatar, setAvatar] = useState('👤');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const sync = () => {
      const p = readLocalProgress();
      setAvatar(p.avatar || '👤');
      setIsLoggedIn(Boolean(p.onboarded || p.username));
    };
    sync();
    window.addEventListener('trendplay:profile-updated', sync);
    const sb = getBrowserSupabase();
    if (sb) {
      sb.auth.getSession().then(({ data }) => {
        if (data?.session?.user && !data.session.user.is_anonymous) setIsLoggedIn(true);
      });
    }
    return () => window.removeEventListener('trendplay:profile-updated', sync);
  }, [pathname]);

  useEffect(() => {
    function onDocClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  async function handleLogout() {
    setMenuOpen(false);
    const sb = getBrowserSupabase();
    if (sb) await sb.auth.signOut().catch(() => {});
    clearLocalProgress();
    router.push('/profile');
  }

  return (
    <aside className="tp-rail" aria-label="Primary Sidebar Navigation">
      <Link href="/" className="tp-rail-logo" title="TRENDPLAY Home" aria-label="TRENDPLAY Home">
        <BrandMark size={36} />
      </Link>

      <nav className="tp-rail-nav" aria-label="Sidebar Links">
        {RAIL_ITEMS.map((item) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`tp-rail-item${active ? ' active' : ''}`}
              title={item.label}
              aria-label={item.label}
              data-tooltip={item.label}
            >
              <span className="tp-rail-icon" aria-hidden="true">
                <Icon name={item.icon} size={24} alt="" />
              </span>
              <span className="tp-rail-label">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="tp-rail-bottom" ref={menuRef}>
        <button
          type="button"
          className="tp-rail-avatar"
          aria-label="Account Menu"
          aria-expanded={menuOpen}
          title={isLoggedIn ? 'Profile Menu' : 'Log in / Guest'}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {isLoggedIn ? <Avatar value={avatar} size={32} /> : <Icon name="ui-guest" size={28} alt="" />}
        </button>

        {menuOpen && (
          <div className="tp-rail-menu" role="menu">
            <Link href="/profile" className="tp-rail-menu-item" role="menuitem" onClick={() => setMenuOpen(false)}>
              Profile
            </Link>
            {isLoggedIn ? (
              <button type="button" className="tp-rail-menu-item is-danger" role="menuitem" onClick={handleLogout}>
                Log out
              </button>
            ) : (
              <Link href="/profile" className="tp-rail-menu-item" role="menuitem" onClick={() => setMenuOpen(false)}>
                Log in
              </Link>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
