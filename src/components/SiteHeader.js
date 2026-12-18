'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import BrandMark from './BrandMark';

const NAV = [
  { href: '/', label: 'Arena' },
  { href: '/games', label: 'Games' },
  { href: '/multiplayer', label: 'Multiplayer' },
  { href: '/leaderboards', label: 'Leaderboards' },
  { href: '/profile', label: 'Profile' }
];

export default function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand-link" aria-label="GAMEADDA ARENA Home">
          <BrandMark size={30} />
          <span>GAMEADDA <span style={{ color: 'var(--lime)' }}>ARENA</span></span>
        </Link>
        <nav className="nav-links" aria-label="Primary">
          {NAV.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={`nav-link${active ? ' active' : ''}`}>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
