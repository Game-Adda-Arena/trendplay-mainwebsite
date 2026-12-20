'use client';

import { useState, useEffect } from 'react';
import { CATEGORIES, GAMES } from '@/lib/games';
import GameCard from './GameCard';
import Icon from './Icon';

const CAT_ICONS = {
  all: 'cat-all',
  trending: 'cat-trending',
  word: 'cat-word',
  logic: 'cat-logic',
  movies: 'cat-movies',
  world: 'cat-world',
  quick: 'cat-quick',
  board: 'cat-board'
};

const TWO_PLAYER_SLUGS = new Set(['shabd-guess', 'lock-code', 'tic-tac-toe', 'dots-and-boxes', 'chess', 'ludo', 'jackaroo', 'word-blanks']);

export default function GameCatalog({ initialCategory = 'all', showHeader = false, compactGrid = false }) {
  const [active, setActive] = useState(initialCategory);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cat = new URLSearchParams(window.location.search).get('category');
    if (cat) setActive(cat);
  }, []);
  const filtered =
    active === 'all'
      ? GAMES
      : active === 'trending'
      ? GAMES.filter((g) => g.trending)
      : active === 'multiplayer'
      ? GAMES.filter((g) => g.multiplayer)
      : active === '2player'
      ? GAMES.filter((g) => TWO_PLAYER_SLUGS.has(g.slug))
      : GAMES.filter((g) => g.category === active);

  return (
    <div className="universe-panel">
      <div className="universe-bar">
        {showHeader && (
          <h2 className="display-italic" style={{ fontSize: 'clamp(1.15rem, 2.2vw, 1.65rem)', margin: 0 }}>
            EXPLORE THE GAME UNIVERSE
          </h2>
        )}
        <div className="pills" role="tablist" aria-label="Game categories" style={{ marginBottom: 0 }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active === cat.id}
              className={`pill pill-compact${active === cat.id ? ' active' : ''}`}
              style={{ gap: 6 }}
              onClick={() => setActive(cat.id)}
            >
              {CAT_ICONS[cat.id] && <Icon name={CAT_ICONS[cat.id]} size={16} alt="" />}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={compactGrid ? 'games-grid-6' : 'games-grid'}>
        {filtered.map((game, idx) => (
          <GameCard key={game.slug} game={game} priority={idx < 6} />
        ))}
      </div>
    </div>
  );
}
