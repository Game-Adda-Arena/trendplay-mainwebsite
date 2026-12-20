'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { GAMES, GAME_COUNT, getIstDateString } from '@/lib/games';
import { getStorageAssetUrl } from '@/lib/assets';
import DailyCountdown from './DailyCountdown';
import DailyMissionsStrip from './DailyMissionsStrip';
import RecentlyPlayedStrip from './RecentlyPlayedStrip';
import GameCard from './GameCard';

const TWO_PLAYER_SLUGS = new Set([
  'shabd-guess',
  'lock-code',
  'tic-tac-toe',
  'dots-and-boxes',
  'chess',
  'ludo',
  'jackaroo',
  'word-blanks'
]);

const NEW_SLUGS = new Set([
  'undercover-imposter',
  'name-place-animal-thing',
  'bollywood-cricket-trivia',
  'jackaroo',
  'ludo'
]);

const UNDER_ONE_MIN_SLUGS = [
  'reaction-speed',
  'memory-match',
  'tic-tac-toe',
  'dont-touch-color',
  'higher-or-lower'
];

const CATEGORY_CARDS = [
  { id: 'word', label: 'Word', icon: '🔤', accent: '#FF2EA6' },
  { id: 'logic', label: 'Logic', icon: '🔢', accent: '#00E5FF' },
  { id: 'movies', label: 'Movies', icon: '🎬', accent: '#FF9F1C' },
  { id: 'world', label: 'World', icon: '🌍', accent: '#22C55E' },
  { id: 'quick', label: 'Quick', icon: '⚡', accent: '#A855F7' },
  { id: 'board', label: 'Board', icon: '♟️', accent: '#F59E0B' },
  { id: 'multiplayer', label: 'Multiplayer', icon: '👥', accent: '#EC4899' },
  { id: '2player', label: '2-Player', icon: '🤝', accent: '#38BDF8' }
];

const TAB_DEFS = [
  { id: 'trending', label: 'New & Trending' },
  { id: 'top', label: 'Top Played' },
  { id: '2player', label: '2-Player' },
  { id: 'daily', label: 'Daily' }
];

function CarouselSection({ title, icon, seeAllHref, games, variant = 'slanted' }) {
  const railRef = useRef(null);

  function scrollByDir(dir) {
    if (!railRef.current) return;
    railRef.current.scrollBy({ left: dir * 340, behavior: 'smooth' });
  }

  return (
    <section className="tp-home-section">
      <div className="tp-section-head">
        <h2 className="tp-section-heading">
          {icon && <span aria-hidden="true">{icon}</span>}
          <span>{title}</span>
        </h2>
        <div className="tp-section-controls">
          {seeAllHref && (
            <Link href={seeAllHref} className="tp-see-all">
              See all →
            </Link>
          )}
          <div className="tp-arrow-pair">
            <button type="button" className="tp-arrow-btn" aria-label={`Scroll ${title} left`} onClick={() => scrollByDir(-1)}>‹</button>
            <button type="button" className="tp-arrow-btn" aria-label={`Scroll ${title} right`} onClick={() => scrollByDir(1)}>›</button>
          </div>
        </div>
      </div>

      <div className="tp-h-carousel" ref={railRef}>
        {games.map((g) => (
          <div key={g.slug} className="tp-carousel-item">
            <GameCard game={g} variant={variant} showNewBadge={NEW_SLUGS.has(g.slug)} />
          </div>
        ))}
      </div>
    </section>
  );
}

export default function HomeHubClient() {
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeTab, setActiveTab] = useState('trending');
  const [showAllMosaic, setShowAllMosaic] = useState(false);
  const touchStartX = useRef(0);

  // Featured game rotates deterministically by IST date
  const istStr = getIstDateString();
  const [y, m, d] = istStr.split('-').map(Number);
  const daySeed = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  const featuredGame = GAMES[Math.abs(daySeed) % GAMES.length];

  const slides = [
    {
      id: 'daily',
      eyebrow: "TODAY'S DAILY CHALLENGE",
      title: 'THINK FAST. OWN TODAY.',
      sub: 'Shared midnight IST puzzles across Shabd Guess, Lock Code, Emoji Film & more.',
      cta: 'Play Daily Challenge',
      href: '/daily',
      image: getStorageAssetUrl('artwork/hero-banner.webp'),
      fallbackImage: getStorageAssetUrl('artwork/hero-banner.webp'),
      tint: 'rgba(255, 46, 166, 0.16)',
      showCountdown: true
    },
    {
      id: 'featured',
      eyebrow: 'FEATURED GAME OF THE DAY',
      title: featuredGame.title.toUpperCase(),
      sub: featuredGame.description,
      cta: `Play ${featuredGame.title}`,
      href: `/games/${featuredGame.slug}`,
      image: `/artwork/banners/${featuredGame.slug}.webp`,
      fallbackImage: getStorageAssetUrl(`artwork/games/${featuredGame.slug}.webp`),
      tint: `${featuredGame.accent}24`,
      showCountdown: false
    },
    {
      id: 'pvp',
      eyebrow: 'FRIENDS & LIVE ARENA',
      title: 'PLAY WITH FRIENDS',
      sub: 'Create a 6-letter room code, share on WhatsApp, or battle live opponents.',
      cta: 'Open Multiplayer',
      href: '/multiplayer',
      image: '/artwork/banners/jackaroo.webp',
      fallbackImage: getStorageAssetUrl('artwork/games/jackaroo.webp'),
      tint: 'rgba(0, 229, 255, 0.16)',
      showCountdown: false
    },
    {
      id: 'quick',
      eyebrow: 'UNDER 1 MINUTE BLITZ',
      title: 'QUICK ARCADE RUSH',
      sub: 'Reaction Speed, Don’t Touch The Color, Memory Match & fast 30-second challenges.',
      cta: 'Play Quick Games',
      href: '/games?category=quick',
      image: '/artwork/banners/dont-touch-color.webp',
      fallbackImage: getStorageAssetUrl('artwork/games/dont-touch-color.webp'),
      tint: 'rgba(255, 159, 28, 0.18)',
      showCountdown: false
    }
  ];

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return undefined;
    const id = setInterval(() => setSlideIdx((s) => (s + 1) % slides.length), 5000);
    return () => clearInterval(id);
  }, [paused, reducedMotion, slides.length]);

  const featuredRow = GAMES.filter((g) => g.trending).slice(0, 8);
  const dailyHotGames = GAMES.filter((g) => g.hasDaily || NEW_SLUGS.has(g.slug)).slice(0, 8);
  const underOneMinGames = UNDER_ONE_MIN_SLUGS.map((s) => GAMES.find((g) => g.slug === s)).filter(Boolean);

  const tabGames = (
    activeTab === 'trending'
      ? GAMES.filter((g) => g.trending)
      : activeTab === 'top'
      ? GAMES.filter((g) => g.featured || g.trending)
      : activeTab === '2player'
      ? GAMES.filter((g) => TWO_PLAYER_SLUGS.has(g.slug))
      : GAMES.filter((g) => g.hasDaily)
  ).slice(0, 6);

  const visibleMosaic = showAllMosaic ? GAMES : GAMES.slice(0, 14);
  const currentSlide = slides[slideIdx];

  return (
    <div className="tp-home-stack">
      {/* 1. HERO SLIDER (4 slides, 5s Ken-Burns autoplay) */}
      <section
        className="tp-hero-slider"
        tabIndex={0}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onTouchStart={(e) => {
          setPaused(true);
          touchStartX.current = e.changedTouches?.[0]?.clientX || 0;
        }}
        onTouchEnd={(e) => {
          const endX = e.changedTouches?.[0]?.clientX || 0;
          const diff = endX - touchStartX.current;
          if (Math.abs(diff) > 45) {
            setSlideIdx((s) => (diff < 0 ? (s + 1) % slides.length : (s - 1 + slides.length) % slides.length));
          }
          setPaused(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setSlideIdx((s) => (s - 1 + slides.length) % slides.length);
          if (e.key === 'ArrowRight') setSlideIdx((s) => (s + 1) % slides.length);
        }}
        aria-label="Featured Highlights"
      >
        {slides.map((sl, idx) => (
          <img
            key={sl.id}
            src={sl.image}
            alt={idx === slideIdx ? sl.title : ''}
            width="1280"
            height="720"
            className={`tp-hero-slide-bg${idx === slideIdx ? ' is-active' : ''}`}
            loading={idx === 0 ? 'eager' : 'lazy'}
            fetchPriority={idx === 0 ? 'high' : 'auto'}
            onError={(e) => {
              if (e.currentTarget.dataset.fb) return;
              e.currentTarget.dataset.fb = '1';
              e.currentTarget.src = sl.fallbackImage;
            }}
          />
        ))}
        <div
          className="tp-hero-slide-scrim"
          style={{ '--slide-tint': currentSlide.tint }}
          aria-hidden="true"
        />

        <div key={currentSlide.id} className="tp-hero-slide-copy">
          <div className="section-eyebrow tp-stagger-1">{currentSlide.eyebrow}</div>
          <h1 className="tp-hero-slide-title tp-stagger-2">{currentSlide.title}</h1>
          <p className="tp-hero-slide-sub tp-stagger-3">{currentSlide.sub}</p>
          <div className="tp-stagger-4" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
            <Link href={currentSlide.href} className="btn btn-primary">
              {currentSlide.cta} →
            </Link>
            {currentSlide.showCountdown && (
              <span className="tp-hero-timer">
                Resets in <DailyCountdown />
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          className="tp-hero-arrow is-prev"
          aria-label="Previous slide"
          onClick={() => setSlideIdx((s) => (s - 1 + slides.length) % slides.length)}
        >
          ‹
        </button>
        <button
          type="button"
          className="tp-hero-arrow is-next"
          aria-label="Next slide"
          onClick={() => setSlideIdx((s) => (s + 1) % slides.length)}
        >
          ›
        </button>

        <div className="tp-hero-dots" role="tablist" aria-label="Hero slides">
          {slides.map((sl, i) => (
            <button
              key={sl.id}
              type="button"
              role="tab"
              aria-selected={i === slideIdx}
              aria-label={sl.eyebrow}
              className={`tp-hero-dot${i === slideIdx ? ' active' : ''}${paused || reducedMotion ? ' is-paused' : ''}`}
              onClick={() => setSlideIdx(i)}
            >
              <span className="tp-hero-dot-fill" key={`${sl.id}-${i === slideIdx ? slideIdx : 'idle'}`} />
            </button>
          ))}
        </div>
      </section>

      <div className="tp-hero-thumbs">
        {slides.map((sl, i) => (
          <button
            key={sl.id}
            type="button"
            className={`tp-hero-thumb-btn${i === slideIdx ? ' active' : ''}`}
            onClick={() => setSlideIdx(i)}
          >
            <img src={sl.fallbackImage} alt="" width="80" height="45" loading="lazy" />
            <span>
              {sl.id === 'daily'
                ? 'Daily'
                : sl.id === 'featured'
                ? featuredGame.title
                : sl.id === 'pvp'
                ? 'Multiplayer'
                : 'Under 1 Min'}
            </span>
          </button>
        ))}
      </div>

      {/* 2. FEATURED & RECOMMENDED (lined heading + slanted cards) */}
      <section className="tp-home-section">
        <div className="tp-lined-heading">
          <span className="tp-line" aria-hidden="true" />
          <h2>Featured &amp; Recommended</h2>
          <span className="tp-line" aria-hidden="true" />
        </div>
        <div className="tp-h-carousel">
          {featuredRow.map((g) => (
            <div key={g.slug} className="tp-carousel-item">
              <GameCard game={g} variant="slanted" showNewBadge={NEW_SLUGS.has(g.slug)} />
            </div>
          ))}
        </div>
      </section>

      {/* 3. DAILY & HOT TODAY + DAILY MISSIONS */}
      <section className="tp-home-section">
        <div className="tp-section-head">
          <h2 className="tp-section-heading">
            <span aria-hidden="true">🔥</span>
            <span>Daily &amp; Hot Today</span>
          </h2>
          <Link href="/daily" className="tp-see-all">All Daily →</Link>
        </div>
        <div style={{ marginBottom: 14 }}>
          <DailyMissionsStrip />
        </div>
        <div className="tp-h-carousel">
          {dailyHotGames.map((g) => (
            <div key={g.slug} className="tp-carousel-item">
              <GameCard game={g} variant="slanted" showNewBadge={NEW_SLUGS.has(g.slug)} />
            </div>
          ))}
        </div>
      </section>

      {/* 4. CATEGORY CARDS ROW (8 cards) */}
      <section className="tp-home-section">
        <div className="tp-cat-grid">
          {CATEGORY_CARDS.map((cat) => (
            <Link key={cat.id} href={`/games?category=${cat.id}`} className="tp-cat-card" style={{ '--accent': cat.accent }}>
              <span className="tp-cat-icon" aria-hidden="true">{cat.icon}</span>
              <span className="tp-cat-label">{cat.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. SLANTED TABBED LIST */}
      <section className="tp-home-section">
        <div className="tp-slanted-tabs" role="tablist" aria-label="Game highlights">
          {TAB_DEFS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`tp-slanted-tab${activeTab === t.id ? ' active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="tp-rows-list">
          {tabGames.map((g) => (
            <GameCard key={g.slug} game={g} variant="row" />
          ))}
        </div>

        <div style={{ textAlign: 'center', marginTop: 14 }}>
          <Link href="/games" className="btn btn-secondary btn-sm">
            Browse All {GAME_COUNT} Games
          </Link>
        </div>
      </section>

      {/* 6. MOSAIC GRID (ALL GAMES) */}
      <section className="tp-home-section">
        <div className="tp-section-head">
          <h2 className="tp-section-heading">All {GAME_COUNT} Games</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowAllMosaic((v) => !v)}
          >
            {showAllMosaic ? 'Show less' : `Show more (${GAMES.length})`}
          </button>
        </div>
        <div className="tp-home-mosaic">
          {visibleMosaic.map((g, idx) => (
            <div key={g.slug} className={idx === 0 || idx === 7 ? 'tp-mosaic-featured' : undefined}>
              <GameCard game={g} variant="tile" showNewBadge={NEW_SLUGS.has(g.slug)} />
            </div>
          ))}
        </div>
      </section>

      {/* 7. CATEGORY CAROUSELS */}
      <CarouselSection title="Word Games" icon="🔤" seeAllHref="/games?category=word" games={GAMES.filter((g) => g.category === 'word')} />
      <CarouselSection title="Board Games" icon="♟️" seeAllHref="/games?category=board" games={GAMES.filter((g) => g.category === 'board')} />
      <CarouselSection title="Movie & Music Games" icon="🎬" seeAllHref="/games?category=movies" games={GAMES.filter((g) => g.category === 'movies')} />
      <CarouselSection title="Quick Games" icon="⚡" seeAllHref="/games?category=quick" games={GAMES.filter((g) => g.category === 'quick')} />

      {/* 8. UNDER 1 MINUTE SHELF */}
      <CarouselSection title="Under 1 Minute" icon="⏱️" seeAllHref="/games?category=quick" games={underOneMinGames} />

      {/* 9. RECENTLY PLAYED */}
      <RecentlyPlayedStrip />
    </div>
  );
}
