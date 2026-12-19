'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { readLocalProgress } from '@/lib/storage';
import { getGameBySlug } from '@/lib/games';
import { getStorageAssetUrl } from '@/lib/assets';

export default function RecentlyPlayedStrip() {
  const [recentSlugs, setRecentSlugs] = useState([]);

  useEffect(() => {
    const sync = () => {
      const p = readLocalProgress();
      const seen = [];
      for (const h of p.history || []) {
        if (h.slug && !seen.includes(h.slug)) seen.push(h.slug);
        if (seen.length >= 6) break;
      }
      setRecentSlugs(seen);
    };
    sync();
    window.addEventListener('trendplay:profile-updated', sync);
    return () => window.removeEventListener('trendplay:profile-updated', sync);
  }, []);

  if (recentSlugs.length === 0) return null;

  return (
    <div style={{ marginBottom: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <h2 style={{ fontSize: '1.1rem', margin: 0, letterSpacing: '0.02em' }}>Recently Played</h2>
        <Link href="/profile" className="muted" style={{ fontSize: '0.82rem' }}>View Activity →</Link>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
        {recentSlugs.map((slug) => {
          const g = getGameBySlug(slug);
          if (!g) return null;
          return (
            <Link key={slug} href={`/games/${slug}`} className="game-card-v2" style={{ '--accent': g.accent }}>
              <div className="game-card-art-slot" style={{ height: 92 }}>
                <img src={getStorageAssetUrl(`artwork/games/${slug}.webp`)} alt={`${g.title} artwork`} width="374" height="246" className="game-card-img" loading="lazy" />
              </div>
              <div className="game-card-body" style={{ padding: '8px 10px' }}>
                <h3 style={{ fontSize: '0.84rem', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{g.title}</h3>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
