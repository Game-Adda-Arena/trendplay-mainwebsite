'use client';

import { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { getGameBySlug } from '@/lib/games';

const VsComputerArena = dynamic(() => import('./VsComputerArena'), {
  loading: () => <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: 48 }}>Loading Computer AI...</div>
});

const PassAndPlayArena = dynamic(() => import('./PassAndPlayArena'), {
  loading: () => <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: 48 }}>Loading Pass &amp; Play...</div>
});

const PASS_AND_PLAY_SLUGS = new Set(['shabd-guess', 'lock-code', 'word-blanks']);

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
  const [active, setActive] = useState('play');

  // Games with only single-player / daily mode render directly with zero extra tab chrome
  if (modes.length <= 1) return children;

  return (
    <div>
      <div className="pills" style={{ justifyContent: 'center', marginBottom: 20 }} role="tablist" aria-label="Game modes">
        {modes.map((m) =>
          m.href ? (
            <Link key={m.id} href={m.href} className="pill" style={{ display: 'inline-flex', alignItems: 'center' }}>
              {m.label}
            </Link>
          ) : (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active === m.id}
              className={`pill${active === m.id ? ' active' : ''}`}
              onClick={() => setActive(m.id)}
            >
              {m.label}
            </button>
          )
        )}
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
