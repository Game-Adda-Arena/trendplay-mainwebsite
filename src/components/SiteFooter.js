import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <strong style={{ color: 'var(--text)', fontFamily: 'var(--font-space-grotesk)' }}>
            GAMEADDA <span style={{ color: 'var(--lime)' }}>ARENA</span>
          </strong>
          <div style={{ marginTop: 4 }}>ENTER THE ARENA. OWN THE GAME. Daily reset at 00:00 IST (Asia/Kolkata).</div>
        </div>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
          <Link href="/games">All 16 Games</Link>
          <Link href="/leaderboards">Leaderboards</Link>
          <Link href="/multiplayer">Multiplayer</Link>
          <Link href="/profile">Player Stats</Link>
        </div>
      </div>
    </footer>
  );
}
