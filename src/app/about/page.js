export const metadata = {
  title: 'About TRENDPLAY',
  description: 'Learn about TRENDPLAY, our 16 daily and multiplayer mini-games, and our guest-first gaming philosophy.',
  alternates: { canonical: '/about' }
};

export default function AboutPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 12 }}>About TRENDPLAY</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          THINK FAST. PLAY SMART. OWN THE GAME.
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16, lineHeight: 1.7 }}>
          <p>
            <strong>TRENDPLAY</strong> is a browser-first daily and quick-play gaming platform built around 16 bite-sized
            challenges across Word &amp; Language, Logic &amp; Numbers, Movies &amp; Entertainment, World &amp; Knowledge, and Quick Play.
          </p>
          <p>
            Every daily challenge resets at <strong>00:00 IST (Asia/Kolkata)</strong> so players everywhere compete on the same
            daily puzzle. Single-player games work immediately in guest-first mode without mandatory sign-up, while optional
            accounts and multiplayer rooms support server-verified leaderboards and Play with Friends matches.
          </p>
          <div style={{ borderTop: '1px solid var(--border-strong)', paddingTop: 14, color: 'var(--muted)', fontSize: '0.92rem' }}>
            <strong>Operator Information (Placeholder):</strong> [INSERT LEGAL ENTITY / STUDIO NAME], [INSERT CITY, COUNTRY].
            Replace this placeholder block with verified operator details prior to public launch.
          </div>
        </div>
      </div>
    </section>
  );
}
