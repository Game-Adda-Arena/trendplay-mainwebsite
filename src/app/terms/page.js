export const metadata = {
  title: 'Terms & Conditions',
  description: 'TrendPlay Terms & Conditions covering casual entertainment use, fair play, content ownership, and service availability.',
  alternates: { canonical: '/terms' }
};

export default function TermsPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 12 }}>Terms &amp; Conditions</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          Effective: December 2026 · TrendPlay (Independently operated individual project, India)
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16, lineHeight: 1.7 }}>
          <p>
            <strong>1. Casual Entertainment Purpose:</strong> TrendPlay (<strong>https://trendplay.online</strong>) provides
            free browser-based puzzle and casual entertainment games. TrendPlay is not a betting, gambling, or real-money gaming
            platform, and in-game scores, streaks, and achievements carry no monetary value.
          </p>
          <p>
            <strong>2. Acceptable Use &amp; Fair Play:</strong> You agree to play fairly and not use automated bots, scripts,
            API abuse, replay attacks, or score manipulation against daily challenges, leaderboards, or multiplayer rooms.
            Suspected manipulation may result in score invalidation or access restriction.
          </p>
          <p>
            <strong>3. Intellectual Property:</strong> TrendPlay branding, custom artwork, game code, and original copy belong
            to the TrendPlay project. You may share personal score cards and results for non-commercial social sharing.
          </p>
          <p>
            <strong>4. Service Availability:</strong> Games and daily puzzles (resetting at 00:00 IST) are provided on an
            &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without guaranteed uptime. Features may be updated, paused,
            or retired at any time.
          </p>
          <p>
            <strong>5. Contact:</strong> For questions regarding these terms, contact{' '}
            <a href="mailto:gamepuzzleadda@gmail.com" style={{ color: 'var(--cyan)' }}>gamepuzzleadda@gmail.com</a>.
          </p>
        </div>
      </div>
    </section>
  );
}
