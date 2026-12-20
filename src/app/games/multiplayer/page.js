import Link from 'next/link';
import { GAMES } from '@/lib/games';
import GameCard from '@/components/GameCard';

export const metadata = {
  title: 'Free Online Multiplayer Games — Play with Friends | TRENDPLAY',
  description: 'Play free multiplayer browser games with private room codes, WhatsApp invites, and live matchmaking on TRENDPLAY. No download or signup needed.',
  alternates: { canonical: '/games/multiplayer' }
};

export default function MultiplayerGamesHubPage() {
  const games = GAMES.filter((g) => g.multiplayer || ['ludo', 'jackaroo', 'chess', 'tic-tac-toe', 'dots-and-boxes'].includes(g.slug));
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').replace(/\/$/, '');

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Games', item: `${siteUrl}/games` },
        { '@type': 'ListItem', position: 3, name: 'Multiplayer Games', item: `${siteUrl}/games/multiplayer` }
      ]
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Multiplayer Games on TRENDPLAY',
      itemListElement: games.map((g, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${siteUrl}/games/${g.slug}`,
        name: g.title
      }))
    }
  ];

  return (
    <section className="section">
      <div className="container">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <nav aria-label="Breadcrumb" className="muted" style={{ fontSize: '0.84rem', marginBottom: 10 }}>
          <Link href="/">Home</Link> / <Link href="/games">Games</Link> / <span>Multiplayer</span>
        </nav>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
          <div>
            <h1 className="hero-title" style={{ fontSize: 'clamp(1.7rem, 3.6vw, 2.5rem)', marginBottom: 8 }}>
              Free Online Multiplayer Games ({games.length})
            </h1>
            <p className="muted" style={{ maxWidth: 740, margin: 0, lineHeight: 1.6 }}>
              Create a 6-character private room, share the invite link on WhatsApp, or jump into Live PvP matchmaking. Play Shabd Guess, Lock Code, Flag Guess, Reaction Speed, Ludo, Jackaroo, and Chess directly in your browser.
            </p>
          </div>
          <Link href="/multiplayer" className="btn btn-primary btn-sm">Open Room Lobby →</Link>
        </div>

        <div className="games-grid-6">
          {games.map((g) => (
            <GameCard key={g.slug} game={g} />
          ))}
        </div>
      </div>
    </section>
  );
}
