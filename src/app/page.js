import Link from 'next/link';
import { GAMES, getIstDateString } from '@/lib/games';
import DailyCountdown from '@/components/DailyCountdown';
import GameCatalog from '@/components/GameCatalog';
import GameCard from '@/components/GameCard';

export default function HomePage() {
  const featured = GAMES.find((g) => g.featured) || GAMES[0];
  const dailySpotlight = GAMES.filter((g) => g.hasDaily).slice(0, 4);
  const istDate = getIstDateString();

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">● Daily Reset · {istDate}</span>
            <h1 className="hero-title">
              ENTER THE <span className="hero-accent">ARENA.</span>
              <br />
              OWN THE GAME.
            </h1>
            <p className="hero-subtitle">
              16 razor-sharp daily, logic, cinema, world, and reflex games built for instant play.
              Start immediately as a guest—link your account only when you want global streaks and multiplayer rooms.
            </p>
            <div className="hero-actions">
              <Link href={`/games/${featured.slug}`} className="btn btn-primary">
                Play Daily Featured →
              </Link>
              <Link href="/multiplayer" className="btn btn-secondary">
                Create Room
              </Link>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 22, marginTop: 28, fontSize: '0.88rem' }}>
              <div><span className="muted">Next IST Reset</span><div><DailyCountdown /></div></div>
              <div><span className="muted">Catalog</span><div><strong>{GAMES.length} Live Mini-Games</strong></div></div>
              <div><span className="muted">Access</span><div><strong>Guest-First · Free</strong></div></div>
            </div>
          </div>

          <div className="featured-card">
            <div className="featured-glow" />
            <div className="game-badges">
              <span className="badge badge-lime">Featured Daily</span>
              <span className="badge">Multiplayer Ready</span>
            </div>
            <h2 style={{ fontSize: '2rem', marginBottom: 10 }}>{featured.title}</h2>
            <p className="muted" style={{ lineHeight: 1.55, marginBottom: 24 }}>{featured.description}</p>
            <div className="tile-row" style={{ justifyContent: 'flex-start', marginBottom: 24 }}>
              <div className="tile tile-correct">A</div>
              <div className="tile tile-present">R</div>
              <div className="tile tile-absent">E</div>
              <div className="tile tile-correct">N</div>
              <div className="tile tile-correct">A</div>
            </div>
            <Link href={`/games/${featured.slug}`} className="btn btn-primary" style={{ width: '100%' }}>
              Launch {featured.title}
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Today’s Daily Challenges</h2>
              <p className="muted" style={{ margin: '6px 0 0' }}>
                Synchronized worldwide to midnight IST (Asia/Kolkata).
              </p>
            </div>
            <Link href="/leaderboards" className="btn btn-secondary btn-sm">View Leaderboards</Link>
          </div>
          <div className="games-grid">
            {dailySpotlight.map((game) => (
              <GameCard key={game.slug} game={game} />
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <GameCatalog showHeader />
        </div>
      </section>
    </>
  );
}
