'use client';

import { useState } from 'react';
import Link from 'next/link';
import { getStorageAssetUrl } from '@/lib/assets';
import { useGameStatus } from '@/components/GameStatusProvider';
import Icon from '@/components/Icon';

const MATCHING_ARTWORK = new Set([
  'shabd-guess',
  'word-groups',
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
  'would-you-rather',
  'word-blanks',
  'dont-touch-color',
  'tic-tac-toe',
  'dots-and-boxes',
  'chess',
  'ludo',
  'jackaroo',
  'undercover-imposter',
  'name-place-animal-thing',
  'bollywood-cricket-trivia'
]);

const CATEGORY_ICON = {
  word: 'cat-word',
  logic: 'cat-logic',
  movies: 'cat-movies',
  world: 'cat-world',
  quick: 'cat-quick',
  board: 'cat-board'
};

export function GameFallbackArt({ game }) {
  const iconName = CATEGORY_ICON[game.category] || 'cat-all';
  return (
    <div
      className="tp-art-fallback"
      style={{ background: `linear-gradient(135deg, ${game.accent || '#FF2EA6'}55 0%, #110F1A 85%)` }}
    >
      <Icon name={iconName} size={40} alt="" className="tp-art-fallback-icon" />
      <span className="tp-art-fallback-title">{game.title}</span>
    </div>
  );
}

export default function GameCard({ game, variant = 'tile', showNewBadge = false, priority = false }) {
  const [imgFailed, setImgFailed] = useState(false);
  const statusInfo = useGameStatus(game.slug);
  if (statusInfo.status === 'hidden') return null;

  const isMaint = statusInfo.status === 'maintenance';
  const maintStyle = isMaint ? { opacity: 0.6, filter: 'grayscale(50%)' } : undefined;
  const hasArt = MATCHING_ARTWORK.has(game.slug) && !imgFailed;
  const imgSrc = getStorageAssetUrl(`artwork/games/${game.slug}.webp`);
  const slantedSrc = imgSrc;

  const badges = (
    <div className="tp-card-badges-row">
      <div className="tp-card-badges-left">
        {isMaint ? (
          <span className="tp-card-chip is-maint">Under Maintenance</span>
        ) : (
          <>
            {game.hasDaily && (
              <span className="tp-card-chip is-daily" title="Daily Challenge">
                <Icon name="nav-daily" size={14} alt="" />
                <span className="tp-chip-label">Daily</span>
              </span>
            )}
            {game.multiplayer && (
              <span className="tp-card-chip is-multi" title="Multiplayer">
                <Icon name="nav-multiplayer" size={14} alt="" />
                <span className="tp-chip-label">PvP</span>
              </span>
            )}
          </>
        )}
      </div>
      {!isMaint && showNewBadge && (
        <span className="tp-card-chip is-new">NEW</span>
      )}
    </div>
  );

  if (variant === 'slanted') {
    return (
      <Link href={`/games/${game.slug}`} className="tp-slanted-card" style={{ '--accent': game.accent, ...maintStyle }}>
        <div className="tp-slanted-bg">
          {hasArt ? (
            <img
              src={slantedSrc}
              alt={`${game.title} game artwork`}
              width="320"
              height="220"
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : undefined}
              onError={() => setImgFailed(true)}
            />
          ) : (
            <GameFallbackArt game={game} />
          )}
          <div className="tp-slanted-scrim" />
        </div>
        {badges}
        <div className="tp-slanted-content">
          <div className="tp-slanted-title">{game.title}</div>
          <span className="tp-slanted-play">{isMaint ? 'Back soon' : 'Play'}</span>
        </div>
      </Link>
    );
  }

  if (variant === 'row') {
    return (
      <Link href={`/games/${game.slug}`} className="tp-row-card" style={{ '--accent': game.accent, ...maintStyle }}>
        <div className="tp-row-thumb">
          {hasArt ? (
            <img src={imgSrc} alt={`${game.title} game artwork`} width="120" height="80" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} onError={() => setImgFailed(true)} />
          ) : (
            <GameFallbackArt game={game} />
          )}
        </div>
        <div className="tp-row-meta">
          <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{game.title}</div>
          <p className="muted tp-row-desc">{game.description || game.tagline}</p>
          <div className="tp-row-tags">
            <span className="badge">{game.categoryLabel}</span>
            {isMaint && <span className="badge" style={{ borderColor: '#F59E0B', color: '#FDE047' }}>Under Maintenance</span>}
            {!isMaint && game.hasDaily && <span className="badge badge-lime">Daily</span>}
            {!isMaint && game.multiplayer && <span className="badge">PvP</span>}
          </div>
        </div>
        <span className="btn btn-primary btn-sm tp-row-play">{isMaint ? 'Back soon' : 'Play'}</span>
      </Link>
    );
  }

  return (
    <Link href={`/games/${game.slug}`} className="game-card-v2" style={{ '--accent': game.accent, ...maintStyle }} aria-label={`${game.title} — ${game.categoryLabel}`}>
      <div className="game-card-art-slot">
        {hasArt ? (
          <img
            src={imgSrc}
            alt={`${game.title} game artwork`}
            width="374"
            height="246"
            className="game-card-img"
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            onError={() => setImgFailed(true)}
          />
        ) : (
          <GameFallbackArt game={game} />
        )}
        {badges}
      </div>
      <div className="game-card-title-bar">
        <div className="tp-card-meta">
          <span className="game-card-name">{game.title}</span>
          <span className="tp-card-cat">{game.categoryLabel}</span>
        </div>
        <span className="tp-card-play-pill">{isMaint ? 'Soon' : 'Play'}</span>
      </div>
    </Link>
  );
}
