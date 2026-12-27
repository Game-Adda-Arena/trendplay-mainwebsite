'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { readLocalProgress } from '@/lib/storage';
import { apiFetch } from '@/lib/api';
import { getStorageAssetUrl } from '@/lib/assets';
import Icon from '@/components/Icon';

export default function GameSidebarWidgets({ slug, playNextGames = [] }) {
  const [best, setBest] = useState({ score: 0, streak: 0 });
  const [top5, setTop5] = useState([]);
  const adsEnabled = process.env.NEXT_PUBLIC_ADS_ENABLED === 'true';

  useEffect(() => {
    const p = readLocalProgress();
    const g = p.byGame?.[slug];
    if (g) setBest({ score: g.bestScore || 0, streak: g.streak || 0 });

    apiFetch(`/api/leaderboards?game=${encodeURIComponent(slug)}&scope=daily&limit=5`)
      .then((res) => {
        if (Array.isArray(res?.entries)) setTop5(res.entries.slice(0, 5));
      })
      .catch(() => {});
  }, [slug]);

  return (
    <aside className="tp-game-right-col" aria-label="Game Stats and Recommendations">
      {adsEnabled && (
        <div className="tp-ad-slot tp-ad-box" aria-label="Advertisement">
          <span>Sponsored</span>
        </div>
      )}

      {top5.length > 0 && (
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--cyan)', marginBottom: 10 }}>
            Today&apos;s Top 5
          </div>
          <div style={{ display: 'grid', gap: 8 }}>
            {top5.map((row, idx) => (
              <div key={row.user_id || idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                <span style={{ fontWeight: 600 }}>#{idx + 1} {row.display_name || 'Player'}</span>
                <span style={{ color: 'var(--amber)', fontWeight: 700 }}>{row.score}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="panel" style={{ padding: '14px 16px' }}>
        <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--lime)', marginBottom: 10 }}>
          Your Best
        </div>
        {best.score > 0 || best.streak > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div style={{ background: 'var(--bg)', borderRadius: 10, padding: '10px 12px', border: '1px solid var(--border)' }}>
              <div className="muted" style={{ fontSize: '0.7rem' }}>BEST SCORE</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--cyan)' }}>{best.score}</div>
            </div>
            <div style={{ background: 'var(--bg)', borderRadius: 10, padding: '10px 12px', border: '1px solid var(--border)' }}>
              <div className="muted" style={{ fontSize: '0.7rem' }}>STREAK</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--amber)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Icon name="ui-streak" size={20} alt="" />
                <span>{best.streak}</span>
              </div>
            </div>
          </div>
        ) : (
          <p className="muted" style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.5 }}>
            Finish a round to record your personal best score and streak here.
          </p>
        )}
      </div>

      <div className="panel" style={{ padding: '14px 16px' }}>
        <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text)', marginBottom: 10 }}>
          Play Next
        </div>
        <div className="tp-play-next-grid">
          {playNextGames.map((g, i) => (
            <Link
              key={g.slug}
              href={`/games/${g.slug}`}
              className={`tp-next-tile${i === 0 ? ' is-wide' : ''}`}
              style={{ '--accent': g.accent }}
            >
              <img src={getStorageAssetUrl(`artwork/games/${g.slug}.webp`)} alt={g.title} width="160" height="100" loading="lazy" />
              <span className="tp-next-title">{g.title}</span>
            </Link>
          ))}
        </div>
      </div>
    </aside>
  );
}
