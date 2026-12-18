import Link from 'next/link';

export default function GameCard({ game }) {
  return (
    <Link
      href={`/games/${game.slug}`}
      className="game-card"
      style={{ '--accent': game.accent }}
    >
      <div className="game-card-stripe" />
      <div>
        <div className="game-badges">
          <span className="badge">{game.categoryLabel}</span>
          {game.hasDaily && <span className="badge badge-lime">Daily</span>}
          {game.multiplayer && <span className="badge">MP</span>}
        </div>
        <h3>{game.title}</h3>
        <p>{game.tagline}</p>
      </div>
      <div className="game-card-footer">
        <span>Play Now</span>
        <span aria-hidden="true">→</span>
      </div>
    </Link>
  );
}
