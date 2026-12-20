import Link from 'next/link';
import { GAMES } from '@/lib/games';
import { formatIstBackBy } from '@/lib/gameStatus';
import GameCard from '@/components/GameCard';

export default function GameMaintenancePanel({ game, statusInfo, statusMap = {} }) {
  const backBy = formatIstBackBy(statusInfo?.until);
  const liveOthers = GAMES.filter(
    (g) => g.slug !== game.slug && (!statusMap[g.slug] || statusMap[g.slug].status === 'live')
  );
  const sameCat = liveOthers.filter((g) => g.category === game.category);
  const otherCat = liveOthers.filter((g) => g.category !== game.category);
  const suggestions = [...sameCat, ...otherCat].slice(0, 6);

  return (
    <div className="glass-card" style={{ padding: '28px 22px', textAlign: 'center' }}>
      <div style={{ margin: '0 auto 14px', width: 64, height: 64, borderRadius: 18, background: 'rgba(245, 158, 11, 0.14)', border: '1px solid rgba(245, 158, 11, 0.45)', display: 'grid', placeItems: 'center' }}>
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      </div>

      <span className="pill" style={{ borderColor: '#F59E0B', color: '#FDE047', marginBottom: 10, display: 'inline-block' }}>
        UNDER MAINTENANCE
      </span>
      <h1 style={{ margin: '6px 0 8px', fontSize: 'clamp(1.4rem, 3vw, 2rem)' }}>
        {game.title} is under maintenance
      </h1>
      <p className="muted" style={{ maxWidth: 520, margin: '0 auto 12px', fontSize: '0.95rem' }}>
        {statusInfo?.message || "We're improving this game. Please check back soon."}
      </p>
      {backBy && (
        <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#00E5FF', marginBottom: 16 }}>
          Expected back by: {backBy}
        </div>
      )}

      <div style={{ marginTop: 22, textAlign: 'left' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Play something else meanwhile</h2>
          <Link href="/games" className="tp-see-all">All Games →</Link>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 12 }}>
          {suggestions.map((g) => (
            <GameCard key={g.slug} game={g} variant="tile" />
          ))}
        </div>
      </div>
    </div>
  );
}
