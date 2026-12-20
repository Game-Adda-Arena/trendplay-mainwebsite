import { Suspense } from 'react';
import GameCatalog from '@/components/GameCatalog';
import { GAME_COUNT, GAMES } from '@/lib/games';

export const metadata = {
  title: `All ${GAME_COUNT} Free Daily & Party Games`,
  description: `Browse all ${GAME_COUNT} free browser games on TRENDPLAY: Shabd Guess, Lock Code, Film Link, Emoji Film, Word Groups, Sudoku Mini, Word Blanks & PvP.`,
  alternates: { canonical: '/games' },
  openGraph: {
    title: `All ${GAME_COUNT} Free Daily & Party Games | TRENDPLAY`,
    description: `Browse all ${GAME_COUNT} free browser games on TRENDPLAY: Shabd Guess, Lock Code, Film Link, Emoji Film, Word Groups, Sudoku Mini, Word Blanks & PvP.`,
    url: 'https://www.trendplay.online/games'
  }
};

export default function GamesPage() {
  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `TRENDPLAY — All ${GAME_COUNT} Games`,
    itemListElement: GAMES.map((g, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: g.title,
      url: `https://www.trendplay.online/games/${g.slug}`
    }))
  };

  return (
    <section className="section">
      <div className="container">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }} />
        <div style={{ marginBottom: 28 }}>
          <span className="eyebrow">Full Catalog</span>
          <h1 className="hero-title" style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginTop: 14 }}>
            Choose Your Arena
          </h1>
          <p className="muted">{GAME_COUNT} instant-play viral &amp; daily browser games — no download required.</p>
        </div>
        <Suspense fallback={<div className="muted">Loading games...</div>}>
          <GameCatalog />
        </Suspense>
      </div>
    </section>
  );
}
