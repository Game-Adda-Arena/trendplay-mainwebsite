import GameCatalog from '@/components/GameCatalog';

export const metadata = {
  title: 'All 16 Games',
  description: 'Browse word, logic, cinema, world, and quick-play games inside GAMEADDA ARENA.'
};

export default function GamesPage() {
  return (
    <section className="section">
      <div className="container">
        <div style={{ marginBottom: 28 }}>
          <span className="eyebrow">Full Catalog</span>
          <h1 className="hero-title" style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginTop: 14 }}>
            Choose Your Arena
          </h1>
          <p className="muted">Every module loads on demand so pages stay fast on desktop and mobile.</p>
        </div>
        <GameCatalog />
      </div>
    </section>
  );
}
