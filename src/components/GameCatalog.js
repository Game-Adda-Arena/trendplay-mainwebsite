'use client';

import { useState } from 'react';
import { CATEGORIES, GAMES } from '@/lib/games';
import GameCard from './GameCard';

export default function GameCatalog({ initialCategory = 'all', showHeader = false }) {
  const [active, setActive] = useState(initialCategory);
  const filtered = active === 'all' ? GAMES : GAMES.filter((g) => g.category === active);

  return (
    <div>
      {showHeader && (
        <div className="section-header">
          <div>
            <h2 className="section-title">Discover the Arena</h2>
            <p className="muted" style={{ margin: '6px 0 0' }}>
              16 hand-crafted mini-games across 5 categories. Zero signup walls.
            </p>
          </div>
          <span className="muted" style={{ fontSize: '0.9rem' }}>
            Showing {filtered.length} of {GAMES.length}
          </span>
        </div>
      )}

      <div className="pills" role="tablist" aria-label="Game categories">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={active === cat.id}
            className={`pill${active === cat.id ? ' active' : ''}`}
            onClick={() => setActive(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="games-grid">
        {filtered.map((game) => (
          <GameCard key={game.slug} game={game} />
        ))}
      </div>
    </div>
  );
}
