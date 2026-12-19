import Link from 'next/link';
import { GAMES } from '@/lib/games';
import DailyCountdown from '@/components/DailyCountdown';
import DailyMissionsStrip from '@/components/DailyMissionsStrip';
import GameCard from '@/components/GameCard';

export const metadata = {
  title: 'Daily Challenges — Today’s Puzzles (IST)',
  description: 'Play today’s shared daily puzzles on TRENDPLAY. New challenges unlock every day at 00:00 IST.',
  alternates: { canonical: '/daily' }
};

export default function DailyPage() {
  const dailyGames = GAMES.filter((g) => g.hasDaily);

  return (
    <section className="section">
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14, marginBottom: 22 }}>
          <div>
            <span className="eyebrow">00:00 IST Reset</span>
            <h1 className="hero-title" style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.8rem)', marginTop: 10, marginBottom: 6 }}>
              Daily Challenges
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              Shared daily puzzles for every player · Next reset in <strong style={{ color: 'var(--magenta)' }}><DailyCountdown /></strong>
            </p>
          </div>
          <Link href="/leaderboards" className="btn btn-secondary btn-sm">
            Daily Rankings →
          </Link>
        </div>

        <div style={{ marginBottom: 28 }}>
          <DailyMissionsStrip />
        </div>

        <h2 className="display-italic" style={{ fontSize: '1.3rem', marginBottom: 14 }}>
          ALL DAILY PUZZLE GAMES ({dailyGames.length})
        </h2>
        <div className="games-grid-6">
          {dailyGames.map((game) => (
            <GameCard key={game.slug} game={game} />
          ))}
        </div>
      </div>
    </section>
  );
}
