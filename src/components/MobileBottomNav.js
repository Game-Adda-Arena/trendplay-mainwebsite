'use client';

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
    href: '/#daily-missions',
    label: 'Daily',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M13.5 2s.5 3.5-2 6c-1.5 1.5-1.5 3-1.5 3s-2-1.5-2-4C5 9.5 4 13 4 15a8 8 0 0 0 16 0c0-5-3.5-9-6.5-13z" />
      </svg>
    )
  },
  {
    href: '/leaderboards',
    label: 'Leaderboard',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9H4a2 2 0 0 1 0-4h2" />
        <path d="M18 9h2a2 2 0 0 0 0-4h-2" />
        <path d="M6 4h12v6a6 6 0 0 1-12 0V4z" />
        <path d="M12 16v4" />
        <path d="M8 20h8" />
      </svg>
    )
  },
  {
    href: '/#how-to-play',
    label: 'How to Play',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.8-2.5 2-2.5 4" />
        <circle cx="12" cy="17" r="0.6" fill="currentColor" />
      </svg>
    )
  }
];

export default function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      {ITEMS.map((item) => {
        const active =
          item.href === '/'
            ? pathname === '/'
            : !item.href.includes('#') && pathname.startsWith(item.href);
        return (
          <Link
            key={item.label}
            href={item.href}
            className={`mobile-nav-item${active ? ' active' : ''}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
