import Link from 'next/link';
import { GAME_COUNT, GAMES } from '@/lib/games';
import GameCard from './GameCard';

export default function TrendingGamesStrip() {
  const trending = GAMES.filter((g) => g.trending);

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: '1.15rem' }} aria-hidden="true">🔥</span>
          <h2 className="display-italic" style={{ fontSize: 'clamp(1.1rem, 2vw, 1.4rem)', margin: 0 }}>
            TRENDING GAMES
          </h2>
        </div>
        <Link href="/games" className="muted" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
          All {GAME_COUNT} Games →
        </Link>
      </div>
      <div className="trending-rail">
        {trending.map((game) => (
          <GameCard key={game.slug} game={game} />
        ))}
      </div>
    </div>
  );
}
