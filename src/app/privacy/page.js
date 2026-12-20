export const metadata = {
  title: 'Privacy Policy',
  description: 'How TrendPlay handles local browser progress and optional Google or email account sync.',
  alternates: { canonical: '/privacy' }
};

export default function PrivacyPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 10 }}>Privacy Policy</h1>
        <p className="muted" style={{ marginBottom: 22 }}>
          Simple, transparent privacy for TrendPlay players.
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16, lineHeight: 1.75 }}>
          <p style={{ margin: 0 }}>
            <strong>1. Play as a Guest:</strong> You can play TrendPlay without creating an account. Your display name,
            avatar, streaks, and recent scores are saved right in your browser&apos;s <code>localStorage</code>. Clearing
            your browser data removes this local history.
          </p>
          <p style={{ margin: 0 }}>
            <strong>2. Optional Cloud Sync &amp; Leaderboards:</strong> If you sign in with Google or link an email, we store
            your profile details (name, username, avatar, and game scores) so your progress syncs across devices and appears
            on global leaderboards.
          </p>
          <p style={{ margin: 0 }}>
            <strong>3. Cookies &amp; Advertising (Google AdSense):</strong> We may use Google AdSense and third-party
            advertising partners that use cookies to serve relevant ads and measure performance. You can manage or disable
            cookies anytime in your browser settings or via Google Ads Settings.
          </p>
          <p style={{ margin: 0 }}>
            <strong>4. Questions or Data Removal:</strong> Want your account or cloud data deleted? Email us anytime at{' '}
            <a href="mailto:gamepuzzleadda@gmail.com" style={{ color: 'var(--cyan)' }}>gamepuzzleadda@gmail.com</a>.
          </p>
        </div>
      </div>
    </section>
  );
}
