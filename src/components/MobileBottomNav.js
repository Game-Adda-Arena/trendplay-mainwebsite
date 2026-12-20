'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon from './Icon';

const ITEMS = [
  { href: '/', label: 'Home', icon: 'nav-home' },
  { href: '/games', label: 'Games', icon: 'nav-games' },
  { href: '/daily', label: 'Daily', icon: 'nav-daily' },
  { href: '/multiplayer', label: 'Multiplayer', icon: 'nav-multiplayer' }
];

const MORE_LINKS = [
  { href: '/tasks', label: 'Daily Tasks', icon: 'nav-tasks' },
  { href: '/leaderboards', label: 'Leaderboard', icon: 'nav-leaderboard' },
  { href: '/shop', label: 'Shop & Coins', icon: 'nav-shop' },
  { href: '/how-to-play', label: 'How to Play', icon: 'nav-howto' },
  { href: '/blog', label: 'Blog', icon: 'menu-blog' },
  { href: '/faq', label: 'FAQ', icon: 'menu-faq' },
  { href: '/about', label: 'About TRENDPLAY', icon: 'menu-about' },
  { href: '/contact', label: 'Contact Support', icon: 'menu-contact' },
  { href: '/privacy', label: 'Privacy Policy', icon: 'menu-privacy' },
  { href: '/terms', label: 'Terms of Use', icon: 'menu-terms' }
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <>
      {moreOpen && (
        <div
          className="tp-more-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="More navigation links"
          onClick={() => setMoreOpen(false)}
        >
          <div className="tp-more-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ fontSize: '1rem' }}>More on TRENDPLAY</strong>
              <button type="button" className="icon-btn" onClick={() => setMoreOpen(false)} aria-label="Close menu">✕</button>
            </div>
            <div className="tp-more-grid">
              {MORE_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="tp-more-link"
                  onClick={() => setMoreOpen(false)}
                >
                  <Icon name={item.icon} size={20} alt="" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
        {ITEMS.map((item) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`mobile-nav-item${active ? ' active' : ''}`}
              onClick={() => setMoreOpen(false)}
            >
              <Icon name={item.icon} size={20} alt="" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          className={`mobile-nav-item${moreOpen ? ' active' : ''}`}
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((o) => !o)}
          style={{ background: 'none', border: 'none' }}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
            <circle cx="5" cy="12" r="1.5" fill="currentColor" />
            <circle cx="12" cy="12" r="1.5" fill="currentColor" />
            <circle cx="19" cy="12" r="1.5" fill="currentColor" />
          </svg>
          <span>More</span>
        </button>
      </nav>
    </>
  );
}
