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
    <section className="section tp-daily-section">
      <div className="container">
        <div className="tp-daily-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
          <div>
            <span className="eyebrow">00:00 IST Reset</span>
            <h1 className="hero-title" style={{ fontSize: 'clamp(1.6rem, 3.6vw, 2.6rem)', marginTop: 8, marginBottom: 4 }}>
              Daily Challenges
            </h1>
            <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
              Shared daily puzzles · Resets in <strong style={{ color: 'var(--magenta)' }}><DailyCountdown /></strong>
            </p>
          </div>
          <Link href="/leaderboards" className="btn btn-secondary btn-sm">
            Daily Rankings →
          </Link>
        </div>

        <div style={{ marginBottom: 22 }}>
          <DailyMissionsStrip />
        </div>

        <h2 className="display-italic" style={{ fontSize: '1.25rem', marginBottom: 12 }}>
          ALL DAILY PUZZLE GAMES ({dailyGames.length})
        </h2>
        <div className="games-grid-6 tp-daily-grid-desktop">
          {dailyGames.map((game) => (
            <GameCard key={game.slug} game={game} />
          ))}
        </div>
        <div className="tp-daily-rows-mobile">
          {dailyGames.map((game) => (
            <GameCard key={game.slug} game={game} variant="row" />
          ))}
        </div>
      </div>
    </section>
  );
}
