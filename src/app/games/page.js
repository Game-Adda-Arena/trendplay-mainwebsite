import GameCatalog from '@/components/GameCatalog';
import { GAMES } from '@/lib/games';

export const metadata = {
  title: 'All 16 Viral & Daily Games',
  description: 'Browse all 16 trending Instagram reel games, word puzzles, logic vaults, Bollywood & Hollywood movie quizzes, and multiplayer duels on TRENDPLAY.',
  alternates: { canonical: '/games' }
};

export default function GamesPage() {
  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'TRENDPLAY — All 16 Games',
    itemListElement: GAMES.map((g, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: g.title,
      url: `https://trendplay.online/games/${g.slug}`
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
          <p className="muted">16 instant-play viral &amp; daily browser games — no download required.</p>
        </div>
        <GameCatalog />
      </div>
    </section>
  );
}
