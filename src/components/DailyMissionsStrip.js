'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { readLocalProgress } from '@/lib/storage';
import { getIstDateString } from '@/lib/games';
import { getStorageAssetUrl } from '@/lib/assets';

const MISSIONS = [
  { slug: 'shabd-guess', title: 'SHABD GUESS', subtitle: 'Guess the 5-letter word.', accent: '#FF2EA6', art: getStorageAssetUrl('artwork/games/shabd-guess.webp') },
  { slug: 'lock-code', title: 'LOCK CODE', subtitle: 'Crack the 4-digit code.', accent: '#F5D042', art: getStorageAssetUrl('artwork/games/lock-code.webp') },
  { slug: 'emoji-film', title: 'EMOJI FILM', subtitle: 'Guess the film from emojis.', accent: '#F97316', art: getStorageAssetUrl('artwork/games/emoji-film.webp') }
];

export default function DailyMissionsStrip() {
  const [doneMap, setDoneMap] = useState({});

  useEffect(() => {
    const today = getIstDateString();
    const p = readLocalProgress();
    const map = {};
    for (const m of MISSIONS) {
      const g = p.byGame?.[m.slug];
      if (g?.lastPlayedAt) {
        const playedIst = getIstDateString(new Date(g.lastPlayedAt));
        map[m.slug] = playedIst === today;
      }
    }
    setDoneMap(map);
  }, []);

  const completedCount = MISSIONS.filter((m) => Boolean(doneMap[m.slug])).length;
  const allDone = completedCount === MISSIONS.length;

  return (
    <div id="daily-missions" className="missions-featured-grid">
      <div className="missions-panel">
        <div className="missions-copy">
          <div className="section-eyebrow">DAILY MISSIONS · {completedCount}/{MISSIONS.length}</div>
          <h2 className="display-italic" style={{ fontSize: 'clamp(1.35rem, 2.2vw, 1.85rem)', lineHeight: 1.05, margin: '6px 0 8px' }}>
            TODAY’S<br />CHALLENGES
          </h2>
          {allDone ? (
            <div style={{ display: 'inline-block', padding: '6px 10px', borderRadius: 8, background: 'rgba(197, 243, 106, 0.14)', border: '1px solid var(--lime)', color: 'var(--lime)', fontSize: '0.78rem', fontWeight: 700 }}>
              3/3 DAILY SWEEP COMPLETE! 🔥
            </div>
          ) : (
            <p className="muted" style={{ fontSize: '0.84rem', margin: 0 }}>
              One shared daily puzzle for everyone (IST reset).
            </p>
          )}
        </div>

        <div className="missions-cards">
          {MISSIONS.map((m) => {
            const done = Boolean(doneMap[m.slug]);
            return (
              <Link key={m.slug} href={`/games/${m.slug}`} className="mission-card" style={{ '--accent': m.accent }}>
                <div className="mission-art-wrap">
                  <img src={m.art} alt={`${m.title} daily mission artwork`} width="374" height="246" className="mission-art-img" loading="lazy" />
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.82rem', letterSpacing: '0.03em' }}>{m.title}</div>
                <div style={{ color: done ? 'var(--lime)' : 'var(--text)', fontWeight: 700, fontSize: '1rem', margin: '2px 0' }}>
                  {done ? '1/1' : '0/1'}
                </div>
                <div className="muted" style={{ fontSize: '0.73rem', lineHeight: 1.3 }}>{m.subtitle}</div>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="featured-lock-card">
        <img src={getStorageAssetUrl('artwork/games/lock-code.webp')} alt="Lock Code featured artwork" width="374" height="246" className="featured-bg-img" loading="eager" />
        <div className="featured-bg-scrim" aria-hidden="true" />
        <div style={{ position: 'relative', zIndex: 2 }}>
          <span className="featured-tag">TODAY’S FEATURED GAME</span>
          <h2 className="display-italic" style={{ fontSize: 'clamp(1.8rem, 2.8vw, 2.4rem)', margin: '10px 0 6px', lineHeight: 1 }}>
            LOCK CODE
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text)', opacity: 0.85, maxWidth: 260, margin: '0 0 16px', lineHeight: 1.45 }}>
            Eight chances. One secret code. Every guess gets you closer.
          </p>
          <Link href="/games/lock-code" className="btn btn-primary btn-sm">
            PLAY NOW →
          </Link>
        </div>
      </div>
    </div>
  );
}
