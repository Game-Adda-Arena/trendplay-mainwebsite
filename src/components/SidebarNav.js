'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CATEGORIES } from '@/lib/games';

const TOP_ITEMS = [
  { href: '/', label: 'Home', icon: '🏠' },
  { href: '/#daily-missions', label: 'Daily', icon: '🔥' },
  { href: '/games', label: 'All Games', icon: '🎮' },
  { href: '/multiplayer', label: 'Multiplayer', icon: '👥' },
  { href: '/leaderboards', label: 'Leaderboard', icon: '🏆' },
  { href: '/how-to-play', label: 'How to Play', icon: '❓' }
];

const CAT_ICONS = {
  word: '🔤',
  logic: '🔢',
  movies: '🎬',
  world: '🌍',
  quick: '⚡'
};

export default function SidebarNav() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      className={`tp-sidebar${expanded ? ' expanded' : ''}`}
      aria-label="Sidebar Navigation"
    >
      <button
        type="button"
        className="tp-sidebar-toggle"
        onClick={() => setExpanded((e) => !e)}
        aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
        title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
      >
        <span style={{ fontSize: '1.1rem' }}>☰</span>
        {expanded && <span className="tp-sidebar-label">Menu</span>}
      </button>

      <div className="tp-sidebar-group">
        {TOP_ITEMS.map((item) => {
          const active = item.href === '/' ? pathname === '/' : !item.href.includes('#') && pathname.startsWith(item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`tp-sidebar-item${active ? ' active' : ''}`}
              title={item.label}
            >
              <span className="tp-sidebar-icon" aria-hidden="true">{item.icon}</span>
              {expanded && <span className="tp-sidebar-label">{item.label}</span>}
            </Link>
          );
        })}
      </div>

      <div className="tp-sidebar-divider" />

      <div className="tp-sidebar-group">
        {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
          <Link
            key={cat.id}
            href={`/games?category=${cat.id}`}
            className="tp-sidebar-item"
            title={cat.label}
          >
            <span className="tp-sidebar-icon" aria-hidden="true">{CAT_ICONS[cat.id] || '🎯'}</span>
            {expanded && <span className="tp-sidebar-label">{cat.label}</span>}
          </Link>
        ))}
      </div>
    </aside>
  );
}
