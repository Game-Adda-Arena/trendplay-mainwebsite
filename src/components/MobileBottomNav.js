'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  {
    href: '/',
    label: 'Home',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" />
      </svg>
    )
  },
  {
    href: '/games',
    label: 'Games',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="6" width="20" height="12" rx="4" />
        <line x1="8" y1="10" x2="8" y2="14" />
        <line x1="6" y1="12" x2="10" y2="12" />
        <circle cx="15.5" cy="11" r="1" fill="currentColor" />
        <circle cx="17.5" cy="13" r="1" fill="currentColor" />
      </svg>
    )
  },
  {
    href: '/daily',
    label: 'Daily',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M13.5 2s.5 3.5-2 6c-1.5 1.5-1.5 3-1.5 3s-2-1.5-2-4C5 9.5 4 13 4 15a8 8 0 0 0 16 0c0-5-3.5-9-6.5-13z" />
      </svg>
    )
  },
  {
    href: '/multiplayer',
    label: 'Multiplayer',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    )
  }
];

const MORE_LINKS = [
  { href: '/tasks', label: 'Daily Tasks', icon: '✅' },
  { href: '/leaderboards', label: 'Leaderboard', icon: '🏆' },
  { href: '/shop', label: 'Shop & Coins', icon: '🪙' },
  { href: '/how-to-play', label: 'How to Play', icon: '❓' },
  { href: '/blog', label: 'Blog', icon: '📝' },
  { href: '/faq', label: 'FAQ', icon: '💬' },
  { href: '/about', label: 'About TRENDPLAY', icon: 'ℹ️' },
  { href: '/contact', label: 'Contact Support', icon: '✉️' },
  { href: '/privacy', label: 'Privacy Policy', icon: '🔒' },
  { href: '/terms', label: 'Terms of Use', icon: '📜' }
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
                  <span aria-hidden="true">{item.icon}</span>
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
              {item.icon}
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
