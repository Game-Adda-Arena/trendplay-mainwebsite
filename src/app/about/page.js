export const metadata = {
  title: 'About TrendPlay',
  description: 'Learn about TrendPlay — an independently operated browser gaming platform with 16 daily and quick-play mini-games.',
  alternates: { canonical: '/about' }
};

export default function AboutPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 12 }}>About TrendPlay</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          THINK FAST. PLAY SMART. OWN THE GAME.
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16, lineHeight: 1.7 }}>
          <p>
            <strong>TrendPlay</strong> is an independently operated casual entertainment and browser-based gaming platform
            built for quick daily challenges and instant play across desktop and mobile devices.
          </p>
          <p>
            The platform brings together 16 bite-sized mini-games spanning Word &amp; Language, Logic &amp; Numbers,
            Movies &amp; Entertainment, World &amp; Knowledge, and Quick Play. Daily challenges reset at{' '}
            <strong>00:00 IST (Asia/Kolkata)</strong> so players share the same daily puzzle. Single-player games work
            immediately in guest-first mode without mandatory sign-up.
          </p>
          <p>
            <strong>Entertainment Only:</strong> TrendPlay is strictly a casual entertainment and skill-based puzzle platform.
            It is not a betting, gambling, wagering, or real-money gaming service, and no real-money prizes or cashouts are offered.
          </p>
          <div style={{ borderTop: '1px solid var(--border-strong)', paddingTop: 14, color: 'var(--muted)', fontSize: '0.92rem' }}>
            <div><strong>Operator:</strong> Independently operated individual project (India)</div>
            <div><strong>Website:</strong> https://trendplay.online</div>
            <div><strong>Contact:</strong> <a href="mailto:gamepuzzleadda@gmail.com" style={{ color: 'var(--cyan)' }}>gamepuzzleadda@gmail.com</a></div>
          </div>
        </div>
      </div>
    </section>
  );
}
