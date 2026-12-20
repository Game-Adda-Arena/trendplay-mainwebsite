'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CATEGORIES } from '@/lib/games';

const TOP_ITEMS = [
  { href: '/', label: 'Home', icon: '🏠' },
  { href: '/daily', label: 'Daily', icon: '🔥' },
  { href: '/games', label: 'All Games', icon: '🎮' },
  { href: '/multiplayer', label: 'Multiplayer', icon: '👥' },
  { href: '/leaderboards', label: 'Leaderboard', icon: '🏆' },
  { href: '/shop', label: 'Shop & Coins', icon: '🪙' },
  { href: '/how-to-play', label: 'How to Play', icon: '❓' }
];

const CAT_ICONS = {
  trending: '🔥',
  word: '🔤',
  logic: '🔢',
  movies: '🎬',
  world: '🌍',
  quick: '⚡'
};

export default function SidebarNav() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installTip, setInstallTip] = useState('');

  useEffect(() => {
    function onBeforeInstall(e) {
      e.preventDefault();
      setInstallPrompt(e);
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  async function handleInstallApp() {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      return;
    }
    setInstallTip('Browser menu → "Add to Home Screen" / "Install App"');
    setTimeout(() => setInstallTip(''), 5000);
  }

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

      <div className="tp-sidebar-divider" />

      <div className="tp-sidebar-group">
        <button
          type="button"
          className="tp-sidebar-item"
          onClick={handleInstallApp}
          title="Install App / Add to Home Screen"
          style={{ width: '100%', background: 'none', border: 0, textAlign: 'left', cursor: 'pointer' }}
        >
          <span className="tp-sidebar-icon" aria-hidden="true">📲</span>
          {expanded && <span className="tp-sidebar-label">Install App</span>}
        </button>
        {installTip && (
          <div style={{ fontSize: '0.68rem', color: 'var(--cyan)', padding: '4px 8px', lineHeight: 1.3 }}>
            {installTip}
          </div>
        )}
      </div>
    </aside>
  );
}
