import { GAME_COUNT } from '@/lib/games';

export const metadata = {
  title: 'About TrendPlay',
  description: `About TrendPlay — ${GAME_COUNT} free daily and party browser games you can play instantly with friends or solo.`,
  alternates: { canonical: '/about' }
};

export default function AboutPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 10 }}>About TrendPlay</h1>
        <p className="muted" style={{ marginBottom: 22 }}>
          THINK FAST. PLAY SMART. OWN THE GAME.
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16, lineHeight: 1.75 }}>
          <p style={{ margin: 0 }}>
            <strong>TrendPlay</strong> is a free browser gaming hub built for quick daily brain teasers, cinema trivia,
            and instant party duels with friends on mobile or desktop — no downloads or sign-ups required.
          </p>
          <p style={{ margin: 0 }}>
            Explore <strong>{GAME_COUNT} bite-sized games</strong> across Trending Games, Word &amp; Language, Logic &amp; Numbers,
            Movies &amp; Entertainment, World &amp; Knowledge, and Quick Play. Shared daily challenges refresh every day at{' '}
            <strong>00:00 IST</strong>, and multiplayer modes let you play Pass &amp; Play on one phone or challenge friends
            online with a room link.
          </p>
          <div style={{ borderTop: '1px solid var(--border-strong)', paddingTop: 14, color: 'var(--muted)', fontSize: '0.92rem', display: 'grid', gap: 4 }}>
            <div><strong>Operator:</strong> TRENDPLAY (Independent Digital Studio, India)</div>
            <div><strong>Website:</strong> https://www.trendplay.online</div>
            <div><strong>Support Email:</strong> <a href="mailto:gamepuzzleadda@gmail.com" style={{ color: 'var(--cyan)' }}>gamepuzzleadda@gmail.com</a> (Response within 24–48 hours)</div>
          </div>
        </div>
      </div>
    </section>
  );
}
