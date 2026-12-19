'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import BrandMark from './BrandMark';
import { readLocalProgress } from '@/lib/storage';
import { getGameBySlug } from '@/lib/games';

export default function HomeStatsSidebar() {
  const [stats, setStats] = useState({
    streak: 0,
    longest: 0,
    played: 0,
    wins: 0,
    winRate: 0,
    latest: null
  });

  useEffect(() => {
    const p = readLocalProgress();
    const values = Object.values(p.byGame || {});
    const streak = values.reduce((m, g) => Math.max(m, g.streak || 0), 0);
    const played = p.totalGames || 0;
    const wins = p.totalWins || 0;
    const winRate = played > 0 ? Math.round((wins / played) * 100) : 0;
    setStats({
      streak,
      longest: streak,
      played,
      wins,
      winRate,
      latest: p.history?.[0] || null
    });
  }, []);

  const latestTitle = stats.latest ? (getGameBySlug(stats.latest.slug)?.title || stats.latest.slug) : null;

  return (
    <aside className="stats-sidebar" aria-label="Your TrendPlay Stats">
      <div className="sidebar-head">
        <BrandMark size={26} />
        <h3 className="display-italic" style={{ fontSize: '0.96rem', lineHeight: 1.15 }}>
          YOUR TRENDPLAY<br />STATS
        </h3>
      </div>

      <div className="sidebar-streak-row">
        <div>
          <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '1.55rem', fontWeight: 700, color: '#F59E0B', lineHeight: 1 }}>
            {stats.streak} DAY
          </div>
          <div className="muted" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', marginTop: 2 }}>STREAK</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '1.25rem', fontWeight: 700 }}>{stats.longest}</div>
          <div className="muted" style={{ fontSize: '0.68rem', letterSpacing: '0.08em' }}>LONGEST</div>
        </div>
      </div>

      <div className="sidebar-mini-grid">
        <div className="sidebar-stat">
          <div className="sidebar-num">{stats.played}</div>
          <div className="muted" style={{ fontSize: '0.66rem', letterSpacing: '0.06em' }}>PLAYED</div>
        </div>
        <div className="sidebar-stat">
          <div className="sidebar-num">{stats.wins}</div>
          <div className="muted" style={{ fontSize: '0.66rem', letterSpacing: '0.06em' }}>WINS</div>
        </div>
        <div className="sidebar-stat">
          <div className="sidebar-num">{stats.winRate}%</div>
          <div className="muted" style={{ fontSize: '0.66rem', letterSpacing: '0.06em' }}>WIN RATE</div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, marginTop: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span className="muted" style={{ fontSize: '0.68rem', letterSpacing: '0.09em' }}>RECENT ACTIVITY</span>
          <Link href="/leaderboards" style={{ fontSize: '0.72rem', color: 'var(--cyan)', fontWeight: 600 }}>
            Rankings →
          </Link>
        </div>
        <Link href="/profile" className="sidebar-achievement">
          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>
            {latestTitle ? `${latestTitle} (${stats.latest.won ? 'Won' : 'Played'})` : 'Play your first game'}
          </div>
          <div className="muted" style={{ fontSize: '0.74rem' }}>
            {latestTitle ? `Score ${stats.latest.score} · View dashboard` : 'Local stats save automatically'}
          </div>
        </Link>
      </div>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, marginTop: 14 }}>
        <div className="muted" style={{ fontSize: '0.68rem', letterSpacing: '0.09em', marginBottom: 8 }}>ARENA MODES</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Link href="/multiplayer" className="sidebar-achievement" style={{ padding: '10px 12px' }}>
            <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--magenta)' }}>Live Players &amp; Friend Rooms</div>
            <div className="muted" style={{ fontSize: '0.72rem' }}>Challenge friends or match online</div>
          </Link>
          <Link href="/games/word-blanks" className="sidebar-achievement" style={{ padding: '10px 12px' }}>
            <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--cyan)' }}>New: Word Blanks</div>
            <div className="muted" style={{ fontSize: '0.72rem' }}>Solo or 1-Phone Pass &amp; Play</div>
          </Link>
        </div>
      </div>
    </aside>
  );
}
