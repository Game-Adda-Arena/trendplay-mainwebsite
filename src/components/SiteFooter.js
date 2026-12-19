import Link from 'next/link';
import BrandMark from './BrandMark';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 28,
            paddingBottom: 28,
            borderBottom: '1px solid var(--border)'
          }}
        >
          <div>
            <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <BrandMark size={38} showWordmark />
            </Link>
            <p className="muted" style={{ fontSize: '0.85rem', lineHeight: 1.6, margin: '6px 0 0' }}>
              THINK FAST. PLAY SMART. OWN THE GAME. 16 free browser mini-games &amp; daily challenges resetting at 00:00 IST.
            </p>
          </div>

          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--cyan)', marginBottom: 10 }}>
              Trending Games
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.88rem' }}>
              <Link href="/games/shabd-guess">Shabd Guess</Link>
              <Link href="/games/lock-code">Lock Code</Link>
              <Link href="/games/film-link">Film Link</Link>
              <Link href="/games/emoji-film">Emoji Film</Link>
              <Link href="/games/higher-or-lower">Higher or Lower</Link>
              <Link href="/games/sudoku-mini">Sudoku Mini</Link>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--lime)', marginBottom: 10 }}>
              Arena &amp; Modes
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.88rem' }}>
              <Link href="/games">All 16 Games</Link>
              <Link href="/#daily-missions">Daily Challenges</Link>
              <Link href="/multiplayer">Play with Friends &amp; Live PvP</Link>
              <Link href="/leaderboards">Global Leaderboards</Link>
              <Link href="/how-to-play">How to Play &amp; Points</Link>
              <Link href="/profile">Player Profile</Link>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--amber)', marginBottom: 10 }}>
              Platform &amp; Legal
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.88rem' }}>
              <Link href="/about">About TRENDPLAY</Link>
              <Link href="/contact">Contact Support</Link>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms &amp; Conditions</Link>
              <a href="/sitemap.xml">Sitemap</a>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, paddingTop: 18, fontSize: '0.8rem' }} className="muted">
          <span>© {new Date().getFullYear()} TRENDPLAY. Free casual browser &amp; daily puzzle gaming.</span>
          <span>No download · Guest-first · Play on Mobile &amp; Desktop</span>
        </div>
      </div>
    </footer>
  );
}
