'use client';

import { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { getGameBySlug } from '@/lib/games';
import { getStorageAssetUrl } from '@/lib/assets';

const VsComputerArena = dynamic(() => import('./VsComputerArena'), {
  loading: () => <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: 48 }}>Loading Computer AI...</div>
});

const PassAndPlayArena = dynamic(() => import('./PassAndPlayArena'), {
  loading: () => <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: 48 }}>Loading Pass &amp; Play...</div>
});

const PASS_AND_PLAY_SLUGS = new Set(['shabd-guess', 'lock-code', 'word-blanks', 'film-link']);

const VS_COMPUTER_SLUGS = new Set([
  'emoji-film',
  'flag-guess',
  'reaction-speed'
]);

export function getSupportedModes(slug) {
  const game = getGameBySlug(slug);
  if (!game) return ['play'];
  const modes = [];
  modes.push({ id: 'play', label: game.hasDaily ? 'Daily / Practice' : 'Practice' });
  if (PASS_AND_PLAY_SLUGS.has(slug)) {
    modes.push({ id: 'passplay', label: 'Pass & Play (1 Phone)' });
  }
  if (VS_COMPUTER_SLUGS.has(slug)) {
    modes.push({ id: 'computer', label: 'Play vs Computer' });
  }
  if (game.multiplayer) {
    const rounds = slug === 'shabd-guess' ? 5 : 3;
    modes.push({
      id: 'friends',
      label: slug === 'shabd-guess' ? 'Friend PvP (5 Words)' : 'Play with Friend',
      href: `/multiplayer?mode=friends&game=${slug}&rounds=${rounds}`
    });
    modes.push({
      id: 'live',
      label: 'Live Players',
      href: `/multiplayer?mode=live&game=${slug}&rounds=${rounds}`
    });
    modes.push({
      id: 'custom',
      label: 'Custom Room',
      href: `/multiplayer?mode=friends&game=${slug}`
    });
  }
  return modes;
}

export default function ModeRunner({ slug, children }) {
  const modes = getSupportedModes(slug);
  const game = getGameBySlug(slug);
  const [active, setActive] = useState(null);

  if (!active) {
    return (
      <div className="panel game-stage" style={{ maxWidth: 640, margin: '0 auto', padding: '24px 20px' }}>
        {game && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 14 }}>
            <img
              src={getStorageAssetUrl(`artwork/games/${game.slug}.webp`)}
              alt=""
              width="54"
              height="36"
              style={{ width: 54, height: 36, borderRadius: 10, objectFit: 'cover', border: '1px solid rgba(255,255,255,0.18)' }}
            />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 800, fontSize: '0.98rem', lineHeight: 1.2 }}>{game.title}</div>
              <div className="muted" style={{ fontSize: '0.76rem' }}>{game.categoryLabel}</div>
            </div>
          </div>
        )}
        <h2 style={{ margin: '0 0 6px', fontSize: '1.2rem', textAlign: 'center' }}>Choose How to Play</h2>
        <p className="muted" style={{ margin: '0 0 18px', fontSize: '0.86rem', textAlign: 'center' }}>
          Pick a game mode to begin.
        </p>
        <div style={{ display: 'grid', gap: 10 }}>
          {modes.map((m) =>
            m.href ? (
              <Link
                key={m.id}
                href={m.href}
                className="tp-glass"
                style={{
                  padding: '14px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  textDecoration: 'none',
                  color: '#fff',
                  fontWeight: 700
                }}
              >
                <span>{m.label}</span>
                <span style={{ color: 'var(--cyan)' }}>Play →</span>
              </Link>
            ) : (
              <button
                key={m.id}
                type="button"
                className="tp-glass"
                onClick={() => setActive(m.id)}
                style={{
                  padding: '14px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <span>{m.label}</span>
                <span style={{ color: 'var(--magenta)' }}>Play →</span>
              </button>
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActive(null)}>
          ← Change Mode
        </button>
        <span className="pill active" style={{ minHeight: 32, fontSize: '0.78rem' }}>
          {modes.find((m) => m.id === active)?.label || 'Playing'}
        </span>
      </div>

      {active === 'computer' ? (
        <VsComputerArena slug={slug} />
      ) : active === 'passplay' ? (
        <PassAndPlayArena slug={slug} />
      ) : (
        children
      )}
    </div>
  );
}
