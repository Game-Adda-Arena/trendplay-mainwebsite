export const metadata = {
  title: 'Terms of Use',
  description: 'Simple community and fair-play guidelines for using TrendPlay.',
  alternates: { canonical: '/terms' }
};

export default function TermsPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 10 }}>Terms of Use</h1>
        <p className="muted" style={{ marginBottom: 22 }}>
          Friendly rules to keep TrendPlay fun and fair for everyone.
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16, lineHeight: 1.75 }}>
          <p style={{ margin: 0 }}>
            <strong>1. Free Browser Fun:</strong> TrendPlay (<strong>https://trendplay.online</strong>) is a free casual
            puzzle and party gaming site. Enjoy solo challenges, Pass &amp; Play with friends, and online rooms anytime.
          </p>
          <p style={{ margin: 0 }}>
            <strong>2. Fair Play:</strong> Please play honestly — do not use bots, scripts, or score tampering on daily
            challenges, multiplayer rooms, or leaderboards. Unfair scores may be removed.
          </p>
          <p style={{ margin: 0 }}>
            <strong>3. Respectful Usernames:</strong> Keep player names and usernames respectful for all ages.
          </p>
          <p style={{ margin: 0 }}>
            <strong>4. Feedback &amp; Help:</strong> Have a suggestion or spotted an issue? Reach out at{' '}
            <a href="mailto:gamepuzzleadda@gmail.com" style={{ color: 'var(--cyan)' }}>gamepuzzleadda@gmail.com</a>.
          </p>
        </div>
      </div>
    </section>
  );
}
