import Link from 'next/link';
import { getStorageAssetUrl } from '@/lib/assets';

// All 16 games now have dedicated WebP artwork
const MATCHING_ARTWORK = new Set([
  'shabd-guess',
  'connections',
  'word-ladder',
  'lock-code',
  'sudoku-mini',
  'number-wordle',
  'emoji-film',
  'film-link',
  'dialogue-guess',
  'song-guess',
  'flag-guess',
  'country-guess',
  'higher-or-lower',
  'memory-match',
  'reaction-speed',
  'would-you-rather'
]);

const VS_COMPUTER_SLUGS = new Set(['shabd-guess', 'lock-code', 'emoji-film', 'flag-guess', 'reaction-speed']);

export default function GameCard({ game }) {
  const hasArt = MATCHING_ARTWORK.has(game.slug);

  return (
    <Link
      href={`/games/${game.slug}`}
      className="game-card-v2"
      style={{ '--accent': game.accent }}
    >
      <div className="game-card-art-slot">
        {hasArt ? (
          <img
            src={getStorageAssetUrl(`artwork/games/${game.slug}.webp`)}
            alt=""
            width="374"
            height="246"
            className="game-card-img"
            loading="lazy"
          />
        ) : (
          <span className="art-slot-label">Artwork pending</span>
        )}
        <div className="game-card-badges">
          {game.hasDaily && <span className="badge badge-lime">Daily</span>}
          {VS_COMPUTER_SLUGS.has(game.slug) && <span className="badge">vs Bot</span>}
          {game.multiplayer && <span className="badge">PvP</span>}
        </div>
      </div>
      <div className="game-card-body">
        <div style={{ minWidth: 0 }}>
          <h3>{game.title}</h3>
          <p>{game.tagline}</p>
        </div>
        <span className="card-arrow" aria-hidden="true">→</span>
      </div>
    </Link>
  );
}
