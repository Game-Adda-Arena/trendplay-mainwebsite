import Link from 'next/link';
import { GAMES } from '@/lib/games';
import GameCard from '@/components/GameCard';

const TWO_PLAYER_SLUGS = new Set([
  'shabd-guess',
  'lock-code',
  'tic-tac-toe',
  'dots-and-boxes',
  'chess',
  'ludo',
  'jackaroo',
  'word-blanks',
  'undercover-imposter'
]);

export const metadata = {
  title: 'Free 2-Player & Pass-and-Play Games | TRENDPLAY',
  description: 'Play 2-player browser games on one phone (Pass & Play) or online with a friend. Includes Chess, Ludo, Jackaroo, Tic-Tac-Toe, and Shabd Guess.',
  alternates: { canonical: '/games/2-player' }
};

export default function TwoPlayerGamesPage() {
  const games = GAMES.filter((g) => TWO_PLAYER_SLUGS.has(g.slug));
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').replace(/\/$/, '');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: '2-Player Games on TRENDPLAY',
    itemListElement: games.map((g, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${siteUrl}/games/${g.slug}`,
      name: g.title
    }))
  };

  return (
    <section className="section">
      <div className="container">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <nav aria-label="Breadcrumb" className="muted" style={{ fontSize: '0.84rem', marginBottom: 10 }}>
          <Link href="/">Home</Link> / <Link href="/games">Games</Link> / <span>2-Player</span>
        </nav>
        <h1 className="hero-title" style={{ fontSize: 'clamp(1.7rem, 3.6vw, 2.5rem)', marginBottom: 8 }}>
          2-Player &amp; Pass-and-Play Games ({games.length})
        </h1>
        <p className="muted" style={{ maxWidth: 740, marginBottom: 22, lineHeight: 1.6 }}>
          Challenge a friend on the same phone with Pass &amp; Play or duel online. Set secret words in Shabd Guess and Word Blanks, crack 4-digit pins in Lock Code, or battle in Chess, Ludo, Jackaroo, and Dots &amp; Boxes.
        </p>
        <div className="games-grid-6">
          {games.map((g) => (
            <GameCard key={g.slug} game={g} />
          ))}
        </div>
      </div>
    </section>
  );
}
